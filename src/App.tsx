import React from 'react';
import {
  DEFAULT_DEVICE_CONFIG,
  DeviceConfig,
  PacketKind,
  PacketLogEntry,
  SERVER_PRESETS,
  buildPacketByKind,
} from './lib/ais140';
import { SidebarControls } from './components/SidebarControls';
import { RawLogPanel } from './components/RawLogPanel';
import { PacketInspector } from './components/PacketInspector';
import { BulkSenderPanel } from './components/BulkSenderPanel';

type WorkspaceTab = 'SINGLE' | 'BULK' | 'INSPECTOR';

const EXACT_USER_SAMPLES: Record<PacketKind, string> = {
  LOGIN: '$LGN,HR55AM0936,861329081528920,1.1.11,AIS140,28.459500,077.02660*',
  PVT: '$PVT,EGAS,1.1.11,NR,1,L,868329087648980,NA00000000,1,17112026,060740,28.4532,N,77.0322,E,000.1,000.00,33,211,0.8,0.4,AIRTEL,1,1,12.4,3.8,0,C,20,404,10,26C,19B5,19B7,26C,19,X,X,0,X,X,0,X,X,0,0001,00,000122,0104*',
  HEALTH: '$HEL,EGAS,1.1.11,861329081528920,99,35,0,10,30,0000,00*',
  EPB_ON: '$EPB,EMR,868329086961368,NM,02122026052931,V,28.408900,N,77.317800,E,0,0,152.52,N,UN,0*A5A541',
  EPB_OFF: '$EPB,SEM,868329086961368,NM,02122026052926,V,28.408900,N,77.317800,E,0,0,152.52,N,UN,0*A5A53A',
};

function formatNowTimestamp(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

function detectKindFromRaw(raw: string): PacketKind {
  const clean = raw.trim().replace(/^\$/, '');
  if (clean.startsWith('LGN')) return 'LOGIN';
  if (clean.startsWith('HEL')) return 'HEALTH';
  if (clean.startsWith('EPB,SEM')) return 'EPB_OFF';
  if (clean.startsWith('EPB')) return 'EPB_ON';
  return 'PVT';
}

export default function App() {
  const [activeTab, setActiveTab] = React.useState<WorkspaceTab>('SINGLE');
  const [dryRun, setDryRun] = React.useState(false);

  const [selectedPresetId, setSelectedPresetId] = React.useState<string>(SERVER_PRESETS[0].id);
  const [host, setHost] = React.useState<string>(SERVER_PRESETS[0].host);
  const [port, setPort] = React.useState<number>(SERVER_PRESETS[0].port);
  const [emergencyHost, setEmergencyHost] = React.useState<string>(SERVER_PRESETS[0].emergencyHost);
  const [emergencyPort, setEmergencyPort] = React.useState<number>(SERVER_PRESETS[0].emergencyPort);

  const [config, setConfig] = React.useState<DeviceConfig>(DEFAULT_DEVICE_CONFIG);
  const [draftRawPacket, setDraftRawPacket] = React.useState<string>(() =>
    buildPacketByKind('LOGIN', DEFAULT_DEVICE_CONFIG, 122)
  );
  const [logs, setLogs] = React.useState<PacketLogEntry[]>([]);

  const [sessionRunning, setSessionRunning] = React.useState(false);
  const [isConnecting, setIsConnecting] = React.useState(false);
  const [tcpConnected, setTcpConnected] = React.useState(false);
  const [sendingKind, setSendingKind] = React.useState<PacketKind | null>(null);

  const sessionIdRef = React.useRef<string>(`ais140-${Math.random().toString(36).slice(2, 10)}`);
  const frameCounterRef = React.useRef<number>(122);
  const configRef = React.useRef<DeviceConfig>(config);
  configRef.current = config;

  const prevFormatRef = React.useRef(config.format);
  React.useEffect(() => {
    if (prevFormatRef.current !== config.format) {
      prevFormatRef.current = config.format;
      setDraftRawPacket(buildPacketByKind('PVT', configRef.current, frameCounterRef.current));
    }
  }, [config.format]);

  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    const preset = SERVER_PRESETS.find((p) => p.id === presetId);
    if (preset && preset.id !== 'CUSTOM') {
      setHost(preset.host);
      setPort(preset.port);
      setEmergencyHost(preset.emergencyHost);
      setEmergencyPort(preset.emergencyPort);
      setTcpConnected(false);
    }
  };

  const appendLog = React.useCallback((entry: PacketLogEntry) => {
    setLogs((prev) => [entry, ...prev].slice(0, 200));
  }, []);

  const transmitRawPacket = React.useCallback(
    async (
      kind: PacketKind,
      rawPayload: string,
      deviceImei: string,
      useEmergencyServer: boolean,
      customSessionId?: string
    ): Promise<boolean> => {
      const targetHost = useEmergencyServer ? emergencyHost : host;
      const targetPort = useEmergencyServer ? emergencyPort : port;
      const targetLabel = `${targetHost}:${targetPort}`;

      if (dryRun) {
        appendLog({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          timestamp: formatNowTimestamp(),
          kind,
          payload: rawPayload,
          status: 'SIMULATED',
          target: targetLabel,
          bytesWritten: rawPayload.length,
          latencyMs: 0,
          deviceImei,
        });
        return true;
      }

      try {
        const res = await fetch('/api/tcp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: useEmergencyServer ? undefined : customSessionId || sessionIdRef.current,
            host: targetHost,
            port: targetPort,
            packet: rawPayload,
            appendCrlf: configRef.current.appendCrlf,
            forceOneShot: useEmergencyServer,
          }),
        });
        const data = await res.json();

        if (res.ok && data.ok) {
          if (!useEmergencyServer && !customSessionId) {
            setTcpConnected(Boolean(data.persistentConnected));
          }
          appendLog({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            timestamp: formatNowTimestamp(),
            kind,
            payload: rawPayload,
            status: 'WRITTEN',
            target: targetLabel,
            bytesWritten: data.bytesWritten,
            latencyMs: data.latencyMs,
            serverResponse: data.response,
            deviceImei,
          });
          return true;
        } else {
          if (!useEmergencyServer && !customSessionId) {
            setTcpConnected(false);
          }
          appendLog({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            timestamp: formatNowTimestamp(),
            kind,
            payload: rawPayload,
            status: 'FAILED',
            target: targetLabel,
            latencyMs: data.latencyMs,
            error: data.error || 'TCP write failed',
            deviceImei,
          });
          return false;
        }
      } catch (err) {
        if (!useEmergencyServer && !customSessionId) {
          setTcpConnected(false);
        }
        appendLog({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          timestamp: formatNowTimestamp(),
          kind,
          payload: rawPayload,
          status: 'FAILED',
          target: targetLabel,
          error: err instanceof Error ? err.message : 'Network error',
          deviceImei,
        });
        return false;
      }
    },
    [appendLog, dryRun, emergencyHost, emergencyPort, host, port]
  );

  const sendGeneratedKind = React.useCallback(
    async (kind: PacketKind) => {
      setSendingKind(kind);
      try {
        let currentCfg = configRef.current;
        if (kind === 'PVT') {
          frameCounterRef.current += 1;
          if (currentCfg.simulateMovement) {
            const nextLat = (
              Number.parseFloat(currentCfg.latitude) +
              (Math.random() - 0.45) * 0.0004
            ).toFixed(6);
            const nextLon = (
              Number.parseFloat(currentCfg.longitude) +
              (Math.random() - 0.45) * 0.0004
            ).toFixed(6);
            currentCfg = { ...currentCfg, latitude: nextLat, longitude: nextLon };
            setConfig((prev) => ({ ...prev, latitude: nextLat, longitude: nextLon }));
          }
        }
        const payload = buildPacketByKind(kind, currentCfg, frameCounterRef.current);
        setDraftRawPacket(payload);
        const isEmergency = kind === 'EPB_ON' || kind === 'EPB_OFF';
        await transmitRawPacket(kind, payload, currentCfg.imei, isEmergency);
      } finally {
        setSendingKind(null);
      }
    },
    [transmitRawPacket]
  );

  const handleToggleSession = async () => {
    if (sessionRunning) {
      setSessionRunning(false);
      setTcpConnected(false);
      if (!dryRun) {
        await fetch('/api/tcp/disconnect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: sessionIdRef.current }),
        }).catch(() => {});
      }
      return;
    }

    setIsConnecting(true);
    try {
      const cfg = configRef.current;
      frameCounterRef.current += 1;
      const lgn = buildPacketByKind('LOGIN', cfg, frameCounterRef.current);
      const hel = buildPacketByKind('HEALTH', cfg, frameCounterRef.current);
      const pvt = buildPacketByKind('PVT', cfg, frameCounterRef.current);
      setDraftRawPacket(pvt);

      if (dryRun) {
        setSessionRunning(true);
        const nowTs = formatNowTimestamp();
        const targetLabel = `${host}:${port}`;
        setLogs((prev) =>
          [
            {
              id: `${Date.now()}-pvt`,
              timestamp: nowTs,
              kind: 'PVT' as PacketKind,
              payload: pvt,
              status: 'SIMULATED' as const,
              target: targetLabel,
              bytesWritten: pvt.length,
              latencyMs: 0,
              deviceImei: cfg.imei,
            },
            {
              id: `${Date.now()}-hel`,
              timestamp: nowTs,
              kind: 'HEALTH' as PacketKind,
              payload: hel,
              status: 'SIMULATED' as const,
              target: targetLabel,
              bytesWritten: hel.length,
              latencyMs: 0,
              deviceImei: cfg.imei,
            },
            {
              id: `${Date.now()}-lgn`,
              timestamp: nowTs,
              kind: 'LOGIN' as PacketKind,
              payload: lgn,
              status: 'SIMULATED' as const,
              target: targetLabel,
              bytesWritten: lgn.length,
              latencyMs: 0,
              deviceImei: cfg.imei,
            },
            ...prev,
          ].slice(0, 200)
        );
        return;
      }

      const res = await fetch('/api/tcp/send-burst', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: sessionIdRef.current,
          host,
          port,
          packets: [lgn, hel, pvt],
          appendCrlf: cfg.appendCrlf,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        appendLog({
          id: `${Date.now()}-conn-err`,
          timestamp: formatNowTimestamp(),
          kind: 'LOGIN',
          payload: lgn,
          status: 'FAILED',
          target: `${host}:${port}`,
          latencyMs: data.latencyMs,
          error: data.error || 'Could not open TCP socket',
          deviceImei: cfg.imei,
        });
        setTcpConnected(false);
        setSessionRunning(false);
        return;
      }

      setTcpConnected(Boolean(data.persistentConnected));
      setSessionRunning(true);
      const kinds: PacketKind[] = ['LOGIN', 'HEALTH', 'PVT'];
      const nowTs = formatNowTimestamp();
      const targetLabel = `${host}:${port}`;
      const entries: PacketLogEntry[] = (data.results || [])
        .map((r: { packet: string; bytesWritten: number; latencyMs: number; response: string | null }, idx: number) => ({
          id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowTs,
          kind: kinds[idx] || 'PVT',
          payload: r.packet,
          status: 'WRITTEN' as const,
          target: targetLabel,
          bytesWritten: r.bytesWritten,
          latencyMs: r.latencyMs,
          serverResponse: r.response,
          deviceImei: cfg.imei,
        }))
        .reverse();
      setLogs((prev) => [...entries, ...prev].slice(0, 200));
    } finally {
      setIsConnecting(false);
    }
  };

  // Periodic PVT & HEALTH timers while session is running
  React.useEffect(() => {
    if (!sessionRunning) return;

    const pvtMs = Math.max(1, config.pvtIntervalSec) * 1000;
    const healthMs = Math.max(5, config.healthIntervalSec) * 1000;

    const pvtTimer = setInterval(() => {
      void sendGeneratedKind('PVT');
    }, pvtMs);

    const healthTimer = setInterval(() => {
      void sendGeneratedKind('HEALTH');
    }, healthMs);

    return () => {
      clearInterval(pvtTimer);
      clearInterval(healthTimer);
    };
  }, [sessionRunning, config.pvtIntervalSec, config.healthIntervalSec, sendGeneratedKind]);

  // Clean up socket on unmount
  React.useEffect(() => {
    const id = sessionIdRef.current;
    return () => {
      void fetch('/api/tcp/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: id }),
      }).catch(() => {});
    };
  }, []);

  const handleLoadSample = (sampleKey: PacketKind) => {
    const sample = EXACT_USER_SAMPLES[sampleKey];
    setDraftRawPacket(sample);
  };

  const handleSendQuickSample = async (sampleKey: PacketKind) => {
    await sendGeneratedKind(sampleKey);
  };

  const handleSendDraft = async (useEmergencyServer: boolean) => {
    const trimmed = draftRawPacket.trim();
    if (!trimmed) return;
    const normalized = trimmed.startsWith('$') ? trimmed : `$${trimmed}`;
    const kind = detectKindFromRaw(normalized);
    await transmitRawPacket(kind, normalized, configRef.current.imei, useEmergencyServer);
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      {/* Three-Zone Top Bar */}
      <header className="h-[57px] border-b border-[#1E2633] bg-[#0D1118] px-4 sm:px-6 flex items-center justify-between gap-8 shrink-0">
        <span className="font-display text-base font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
          AIS 140 Packet Sender
        </span>

        <nav className="flex items-center gap-6 text-sm font-medium">
          {(
            [
              ['SINGLE', 'Single Device'],
              ['BULK', 'Bulk Upload'],
              ['INSPECTOR', 'Field Inspector'],
            ] as const
          ).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`py-1 text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === tab
                  ? 'border-emerald-400 text-slate-100'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:flex items-center gap-2 text-xs font-mono text-slate-400">
            <span>
              {host}:{port}
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={
                dryRun
                  ? 'text-sky-400'
                  : tcpConnected
                  ? 'text-emerald-400'
                  : 'text-slate-500'
              }
            >
              {dryRun ? 'Dry Run' : tcpConnected ? 'TCP Connected' : 'Idle'}
            </span>
          </div>

          <div className="flex items-center p-0.5 rounded-md bg-[#131924] border border-[#222B3A]">
            <button
              type="button"
              onClick={() => setDryRun(false)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                !dryRun ? 'bg-emerald-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Live TCP
            </button>
            <button
              type="button"
              onClick={() => setDryRun(true)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                dryRun ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Dry Run
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <SidebarControls
          config={config}
          onChange={setConfig}
          selectedPresetId={selectedPresetId}
          onSelectPreset={handleSelectPreset}
          host={host}
          port={port}
          emergencyHost={emergencyHost}
          emergencyPort={emergencyPort}
          onHostChange={(v) => {
            setHost(v);
            setSelectedPresetId('CUSTOM');
          }}
          onPortChange={(v) => {
            setPort(v);
            setSelectedPresetId('CUSTOM');
          }}
          onEmergencyHostChange={setEmergencyHost}
          onEmergencyPortChange={setEmergencyPort}
          sessionRunning={sessionRunning}
          isConnecting={isConnecting}
          sendingKind={sendingKind}
          onToggleSession={() => void handleToggleSession()}
          onSendSingle={(kind) => void sendGeneratedKind(kind)}
        />

        <main className="flex-1 min-w-0 flex flex-col lg:h-[calc(100vh-57px)]">
          {activeTab === 'SINGLE' && (
            <RawLogPanel
              logs={logs}
              draftRawPacket={draftRawPacket}
              onDraftChange={setDraftRawPacket}
              onSendDraft={(useEmergency) => void handleSendDraft(useEmergency)}
              onInspectPacket={(payload) => {
                setDraftRawPacket(payload);
                setActiveTab('INSPECTOR');
              }}
              onClearLogs={() => setLogs([])}
              onSendQuickSample={(kind) => void handleSendQuickSample(kind)}
            />
          )}

          {activeTab === 'INSPECTOR' && (
            <PacketInspector
              packet={draftRawPacket}
              onPacketChange={setDraftRawPacket}
              onSendRaw={(raw, useEmergency) => {
                const normalized = raw.trim().startsWith('$') ? raw.trim() : `$${raw.trim()}`;
                void transmitRawPacket(
                  detectKindFromRaw(normalized),
                  normalized,
                  config.imei,
                  useEmergency
                );
                setActiveTab('SINGLE');
              }}
              onLoadSample={handleLoadSample}
            />
          )}

          {activeTab === 'BULK' && (
            <BulkSenderPanel
              baseConfig={config}
              host={host}
              port={port}
              dryRun={dryRun}
              onDispatchRawPacket={(kind, payload, imei, isEmg) =>
                transmitRawPacket(kind, payload, imei, isEmg, `bulk-${imei}`)
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}
