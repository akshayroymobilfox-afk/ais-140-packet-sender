import express from 'express';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MAX_SESSIONS = 50;
const SOCKET_CONNECT_TIMEOUT_MS = 5000;
const IDLE_TTL_MS = 15 * 60 * 1000;

interface ManagedSocket {
  id: string;
  host: string;
  port: number;
  socket: net.Socket;
  connected: boolean;
  connectedAt: number;
  lastActivityAt: number;
  bytesSent: number;
  lastError: string | null;
  recentResponses: Array<{ timestamp: number; data: string }>;
}

const sessions = new Map<string, ManagedSocket>();
const sessionLocks = new Map<string, Promise<void>>();

function withSessionLock<T>(sessionId: string, fn: () => Promise<T>): Promise<T> {
  const prev = sessionLocks.get(sessionId) || Promise.resolve();
  const next = prev.catch(() => undefined).then(fn);
  const cleanup = next.then(
    () => {
      if (sessionLocks.get(sessionId) === cleanup) {
        sessionLocks.delete(sessionId);
      }
    },
    () => {
      if (sessionLocks.get(sessionId) === cleanup) {
        sessionLocks.delete(sessionId);
      }
    }
  );
  sessionLocks.set(sessionId, cleanup);
  return next;
}

const BLOCKED_HOSTS = new Set([
  '169.254.169.254',
  'metadata.google.internal',
  'metadata.goog',
  '100.100.100.200',
]);

function validateHostAndPort(rawHost: unknown, rawPort: unknown): { host: string; port: number } {
  if (typeof rawHost !== 'string') {
    throw new Error('Host must be a string.');
  }
  const host = rawHost.trim();
  if (!host || host.length > 253) {
    throw new Error('Invalid host length.');
  }
  if (/[\s/\\:@?#]/.test(host) && !net.isIPv6(host)) {
    throw new Error('Host must be a valid hostname or IP address without protocol or path.');
  }
  if (BLOCKED_HOSTS.has(host.toLowerCase()) || host.startsWith('169.254.')) {
    throw new Error('Target host is restricted.');
  }
  const isIp = net.isIP(host) !== 0;
  const isDomain = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/.test(host);
  if (!isIp && !isDomain) {
    throw new Error('Invalid hostname or IP address format.');
  }

  const port = typeof rawPort === 'number' ? rawPort : Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Port must be an integer between 1 and 65535.');
  }

  return { host, port };
}

function validatePacket(rawPacket: unknown): string {
  if (typeof rawPacket !== 'string') {
    throw new Error('Packet payload must be a string.');
  }
  const packet = rawPacket.trim();
  if (!packet || packet.length > 4096) {
    throw new Error('Packet payload must be between 1 and 4096 characters.');
  }
  if (!/^[\x20-\x7E]+$/.test(packet)) {
    throw new Error('Packet payload must contain printable ASCII characters only.');
  }
  return packet;
}

function openTcpConnection(host: string, port: number): Promise<net.Socket> {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        socket.destroy();
        const err = new Error(`TCP connection timed out after ${SOCKET_CONNECT_TIMEOUT_MS}ms (${host}:${port})`);
        (err as NodeJS.ErrnoException).code = 'ETIMEDOUT';
        reject(err);
      }
    }, SOCKET_CONNECT_TIMEOUT_MS);

    socket.once('connect', () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        socket.setNoDelay(true);
        socket.setKeepAlive(true, 15000);
        resolve(socket);
      }
    });

    socket.once('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        socket.destroy();
        reject(err);
      }
    });

    socket.connect(port, host);
  });
}

function writeToSocket(socket: net.Socket, payload: string, waitResponseMs = 25): Promise<{ bytesWritten: number; response: string | null }> {
  return new Promise((resolve, reject) => {
    if (socket.destroyed || !socket.writable) {
      reject(new Error('TCP socket is not writable.'));
      return;
    }

    let settled = false;
    let responseChunks = '';
    let timer: ReturnType<typeof setTimeout> | null = null;

    const finish = () => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      socket.off('data', onData);
      resolve({
        bytesWritten: buf.byteLength,
        response: responseChunks.trim() || null,
      });
    };

    const onData = (chunk: Buffer) => {
      responseChunks += chunk.toString('utf8');
      // Resolve as soon as ACK arrives instead of waiting full timeout
      setTimeout(finish, 4);
    };
    socket.on('data', onData);

    const buf = Buffer.from(payload, 'utf8');
    socket.write(buf, (err) => {
      if (err) {
        if (timer) clearTimeout(timer);
        socket.off('data', onData);
        if (!settled) {
          settled = true;
          reject(err);
        }
        return;
      }
      if (waitResponseMs <= 0) {
        finish();
      } else {
        timer = setTimeout(finish, waitResponseMs);
      }
    });
  });
}

// Cleanup stale idle TCP sessions
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (now - session.lastActivityAt > IDLE_TTL_MS || session.socket.destroyed) {
      session.socket.destroy();
      sessions.delete(id);
    }
  }
}, 60_000).unref();

async function createManagedSession(requestedId: string, host: string, port: number): Promise<{ managed: ManagedSocket; latencyMs: number }> {
  const existing = sessions.get(requestedId);
  if (existing) {
    existing.socket.destroy();
    sessions.delete(requestedId);
  }

  if (sessions.size >= MAX_SESSIONS) {
    let oldestId: string | null = null;
    let oldestTime = Infinity;
    for (const [id, s] of sessions.entries()) {
      if (s.lastActivityAt < oldestTime) {
        oldestTime = s.lastActivityAt;
        oldestId = id;
      }
    }
    if (oldestId) {
      sessions.get(oldestId)?.socket.destroy();
      sessions.delete(oldestId);
    }
  }

  const start = Date.now();
  const socket = await openTcpConnection(host, port);
  const latencyMs = Date.now() - start;

  const managed: ManagedSocket = {
    id: requestedId,
    host,
    port,
    socket,
    connected: true,
    connectedAt: Date.now(),
    lastActivityAt: Date.now(),
    bytesSent: 0,
    lastError: null,
    recentResponses: [],
  };

  socket.on('data', (chunk) => {
    const text = chunk.toString('utf8').trim();
    if (text) {
      managed.recentResponses.unshift({ timestamp: Date.now(), data: text });
      if (managed.recentResponses.length > 20) {
        managed.recentResponses.length = 20;
      }
    }
  });

  socket.on('error', (err) => {
    managed.connected = false;
    managed.lastError = err.message;
  });

  socket.on('close', () => {
    managed.connected = false;
  });

  sessions.set(requestedId, managed);
  return { managed, latencyMs };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeSessions: sessions.size });
  });

  app.post('/api/tcp/connect', async (req, res) => {
    try {
      const { host, port } = validateHostAndPort(req.body?.host, req.body?.port);
      const requestedId = typeof req.body?.sessionId === 'string' && req.body.sessionId.trim()
        ? req.body.sessionId.trim()
        : crypto.randomUUID();

      const { managed, latencyMs } = await createManagedSession(requestedId, host, port);

      res.json({
        ok: true,
        sessionId: requestedId,
        host,
        port,
        remoteAddress: managed.socket.remoteAddress || host,
        remotePort: managed.socket.remotePort || port,
        latencyMs,
      });
    } catch (err) {
      const error = err as NodeJS.ErrnoException;
      const isNetworkFailure = Boolean(error.code && ['ETIMEDOUT', 'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EHOSTUNREACH', 'EAI_AGAIN'].includes(error.code));
      res.status(isNetworkFailure ? 200 : 400).json({
        ok: false,
        error: error.message || 'Failed to establish TCP connection.',
        code: error.code || 'TCP_CONNECT_ERROR',
      });
    }
  });

  app.post('/api/tcp/send', async (req, res) => {
    const start = Date.now();
    try {
      const packet = validatePacket(req.body?.packet);
      const { host, port } = validateHostAndPort(req.body?.host, req.body?.port);
      const appendCrlf = req.body?.appendCrlf === true;
      const wirePayload = appendCrlf ? `${packet}\r\n` : packet;
      const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : '';
      const forceOneShot = req.body?.forceOneShot === true;

      if (sessionId && !forceOneShot) {
        const lockKey = `${sessionId}:${host}:${port}`;
        const result = await withSessionLock(lockKey, async () => {
          let existing = sessions.get(sessionId);

          if (
            existing &&
            existing.connected &&
            !existing.socket.destroyed &&
            existing.host === host &&
            existing.port === port
          ) {
            try {
              const { bytesWritten, response } = await writeToSocket(existing.socket, wirePayload, 0);
              existing.lastActivityAt = Date.now();
              existing.bytesSent += bytesWritten;
              const bufferedAck = response || existing.recentResponses[0]?.data || null;
              return {
                ok: true,
                status: 'WRITTEN',
                mode: 'PERSISTENT_SOCKET',
                persistentConnected: existing.connected && !existing.socket.destroyed,
                sessionId: existing.id,
                host: existing.host,
                port: existing.port,
                bytesWritten,
                latencyMs: Date.now() - start,
                response: bufferedAck,
              };
            } catch {
              existing.socket.destroy();
              sessions.delete(sessionId);
              existing = undefined;
            }
          }

          const { managed } = await createManagedSession(sessionId, host, port);
          const { bytesWritten, response } = await writeToSocket(managed.socket, wirePayload, 8);
          managed.lastActivityAt = Date.now();
          managed.bytesSent += bytesWritten;
          return {
            ok: true,
            status: 'WRITTEN',
            mode: 'PERSISTENT_SOCKET',
            persistentConnected: managed.connected && !managed.socket.destroyed,
            sessionId: managed.id,
            host: managed.host,
            port: managed.port,
            bytesWritten,
            latencyMs: Date.now() - start,
            response,
          };
        });
        res.json(result);
        return;
      }

      // One-shot TCP connection (Emergency server 9032 or explicit one-shot)
      const socket = await openTcpConnection(host, port);
      try {
        const { bytesWritten, response } = await writeToSocket(socket, wirePayload, 15);
        res.json({
          ok: true,
          status: 'WRITTEN',
          mode: 'ONESHOT_SOCKET',
          persistentConnected: false,
          host,
          port,
          bytesWritten,
          latencyMs: Date.now() - start,
          response,
        });
      } finally {
        socket.end();
        setTimeout(() => socket.destroy(), 150);
      }
    } catch (err) {
      const error = err as NodeJS.ErrnoException;
      const isNetworkFailure = Boolean(error.code && ['ETIMEDOUT', 'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EHOSTUNREACH', 'EAI_AGAIN'].includes(error.code));
      res.status(isNetworkFailure ? 200 : 400).json({
        ok: false,
        status: 'FAILED',
        error: error.message || 'Failed to transmit TCP packet.',
        code: error.code || 'TCP_SEND_ERROR',
        latencyMs: Date.now() - start,
      });
    }
  });

  app.post('/api/tcp/send-burst', async (req, res) => {
    const start = Date.now();
    try {
      const { host, port } = validateHostAndPort(req.body?.host, req.body?.port);
      const rawPackets = Array.isArray(req.body?.packets) ? req.body.packets : [];
      if (rawPackets.length === 0 || rawPackets.length > 20) {
        throw new Error('Packets array must contain between 1 and 20 frames.');
      }
      const packets = rawPackets.map((p: unknown) => validatePacket(p));
      const appendCrlf = req.body?.appendCrlf === true;
      const sessionId =
        typeof req.body?.sessionId === 'string' && req.body.sessionId.trim()
          ? req.body.sessionId.trim()
          : crypto.randomUUID();

      const lockKey = `${sessionId}:${host}:${port}`;
      const results = await withSessionLock(lockKey, async () => {
        let existing = sessions.get(sessionId);
        if (
          !existing ||
          !existing.connected ||
          existing.socket.destroyed ||
          existing.host !== host ||
          existing.port !== port
        ) {
          const created = await createManagedSession(sessionId, host, port);
          existing = created.managed;
        }

        const out: Array<{ packet: string; bytesWritten: number; latencyMs: number; response: string | null }> = [];
        for (let i = 0; i < packets.length; i++) {
          const pkt = packets[i];
          const wire = appendCrlf ? `${pkt}\r\n` : pkt;
          const t0 = Date.now();
          const { bytesWritten, response } = await writeToSocket(
            existing.socket,
            wire,
            i === packets.length - 1 ? 8 : 0
          );
          existing.lastActivityAt = Date.now();
          existing.bytesSent += bytesWritten;
          out.push({
            packet: pkt,
            bytesWritten,
            latencyMs: Date.now() - t0,
            response: response || existing.recentResponses[0]?.data || null,
          });
          if (i < packets.length - 1) {
            await new Promise((r) => setTimeout(r, 4));
          }
        }
        return {
          persistentConnected: existing.connected && !existing.socket.destroyed,
          results: out,
        };
      });

      res.json({
        ok: true,
        status: 'WRITTEN',
        sessionId,
        host,
        port,
        persistentConnected: results.persistentConnected,
        results: results.results,
        latencyMs: Date.now() - start,
      });
    } catch (err) {
      const error = err as NodeJS.ErrnoException;
      const isNetworkFailure = Boolean(error.code && ['ETIMEDOUT', 'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EHOSTUNREACH', 'EAI_AGAIN'].includes(error.code));
      res.status(isNetworkFailure ? 200 : 400).json({
        ok: false,
        status: 'FAILED',
        error: error.message || 'Failed to send burst packets.',
        code: error.code || 'TCP_BURST_ERROR',
        latencyMs: Date.now() - start,
      });
    }
  });

  app.post('/api/tcp/disconnect', (req, res) => {
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : '';
    if (!sessionId) {
      res.json({ ok: true, disconnected: false });
      return;
    }
    const existing = sessions.get(sessionId);
    if (existing) {
      existing.socket.destroy();
      sessions.delete(sessionId);
      res.json({ ok: true, disconnected: true });
      return;
    }
    res.json({ ok: true, disconnected: false });
  });

  app.get('/api/tcp/status/:sessionId', (req, res) => {
    const session = sessions.get(req.params.sessionId);
    if (!session) {
      res.json({
        connected: false,
        bytesSent: 0,
        lastError: null,
        recentResponses: [],
      });
      return;
    }
    res.json({
      connected: session.connected && !session.socket.destroyed,
      host: session.host,
      port: session.port,
      connectedAt: session.connectedAt,
      bytesSent: session.bytesSent,
      lastError: session.lastError,
      recentResponses: session.recentResponses,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AIS 140 Packet Sender server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
