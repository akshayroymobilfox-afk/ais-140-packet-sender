import React from 'react';
import {
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Search,
  Trash2,
  Download,
  SlidersHorizontal,
  Send,
  Terminal,
} from 'lucide-react';
import { PacketKind, PacketLogEntry } from '../lib/ais140';

interface RawLogPanelProps {
  logs: PacketLogEntry[];
  draftRawPacket: string;
  onDraftChange: (val: string) => void;
  onSendDraft: (useEmergencyServer: boolean) => void;
  onInspectPacket: (payload: string) => void;
  onClearLogs: () => void;
  onSendQuickSample: (kind: PacketKind) => void;
}

const KIND_LABELS: Record<PacketKind, { text: string; color: string }> = {
  LOGIN: { text: 'LOGIN', color: 'text-blue-400' },
  PVT: { text: 'PVT', color: 'text-amber-400' },
  HEALTH: { text: 'HEALTH', color: 'text-emerald-400' },
  EPB_ON: { text: 'EPB · EMR', color: 'text-red-400' },
  EPB_OFF: { text: 'EPB · SEM', color: 'text-slate-300' },
};

export const RawLogPanel: React.FC<RawLogPanelProps> = ({
  logs,
  draftRawPacket,
  onDraftChange,
  onSendDraft,
  onInspectPacket,
  onClearLogs,
  onSendQuickSample,
}) => {
  const [filterKind, setFilterKind] = React.useState<'ALL' | PacketKind>('ALL');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const filteredLogs = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((entry) => {
      if (filterKind !== 'ALL' && entry.kind !== filterKind) return false;
      if (!q) return true;
      return (
        entry.payload.toLowerCase().includes(q) ||
        entry.deviceImei.toLowerCase().includes(q) ||
        entry.target.toLowerCase().includes(q)
      );
    });
  }, [logs, filterKind, searchQuery]);

  const handleCopy = (id: string, payload: string) => {
    navigator.clipboard?.writeText(payload);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  const handleExport = () => {
    if (logs.length === 0) return;
    const content = logs
      .map(
        (l) =>
          `[${l.timestamp}] [${l.kind}] [${l.status}] [${l.target}] ${l.payload}${
            l.error ? ` | ERROR: ${l.error}` : ''
          }`
      )
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ais140-packet-log-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isEmergencyDraft =
    draftRawPacket.trim().startsWith('$EPB') || draftRawPacket.trim().startsWith('EPB');

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Live Raw Packet Composer Bar */}
      <div className="border-b border-[#1E2633] bg-[#0D1118] px-4 py-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-medium text-slate-300">Direct Raw Frame Transmitter</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-500 mr-1">Quick send:</span>
            {(
              [
                ['LOGIN', '$LGN'],
                ['PVT', '$PVT'],
                ['HEALTH', '$HEL'],
                ['EPB_ON', '$EPB,EMR'],
                ['EPB_OFF', '$EPB,SEM'],
              ] as Array<[PacketKind, string]>
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => onSendQuickSample(k)}
                className="px-2 py-1 rounded bg-[#141A24] hover:bg-[#1C2533] border border-[#232D3B] text-[11px] font-mono text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={draftRawPacket}
            onChange={(e) => onDraftChange(e.target.value)}
            placeholder="Paste or edit raw AIS-140 packet ($LGN / $PVT / $HEL / $EPB)..."
            className="flex-1 bg-[#080B10] border border-[#232D3B] rounded-md px-3 py-2 text-xs font-mono text-emerald-300 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60"
          />
          <button
            type="button"
            onClick={() => onSendDraft(isEmergencyDraft)}
            disabled={!draftRawPacket.trim()}
            className={`px-4 py-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 ${
              isEmergencyDraft
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isEmergencyDraft ? 'Send Emergency' : 'Send Packet'}</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="border-b border-[#1E2633] bg-[#0B0E14] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-[#121721] p-1 rounded-md border border-[#1E2633]">
          {(
            [
              ['ALL', 'All'],
              ['LOGIN', 'LGN'],
              ['PVT', 'PVT'],
              ['HEALTH', 'HEL'],
              ['EPB_ON', 'EPB ON'],
              ['EPB_OFF', 'EPB OFF'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilterKind(val)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filterKind === val
                  ? 'bg-[#1D2635] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter payload or IMEI..."
              className="w-full bg-[#121721] border border-[#1E2633] rounded-md pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60"
            />
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={logs.length === 0}
            title="Export log as .txt"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#121721] hover:bg-[#192130] border border-[#1E2633] text-xs text-slate-300 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Export</span>
          </button>

          <button
            type="button"
            onClick={onClearLogs}
            disabled={logs.length === 0}
            title="Clear packet log"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#121721] hover:bg-red-950/50 border border-[#1E2633] hover:border-red-900/50 text-xs text-slate-300 hover:text-red-300 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Clear</span>
          </button>
        </div>
      </div>

      {/* Log Stream Viewport */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#090C11]">
        {filteredLogs.length === 0 ? (
          <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center px-6 py-12">
            <div className="w-11 h-11 rounded-lg bg-[#121721] border border-[#1E2633] flex items-center justify-center mb-3">
              <Terminal className="w-5 h-5 text-slate-400" />
            </div>
            <h3 className="text-sm font-semibold text-slate-200">
              {logs.length === 0 ? 'No packets transmitted yet' : 'No matching log entries'}
            </h3>
            <p className="text-xs text-slate-400 max-w-md mt-1.5 leading-relaxed">
              {logs.length === 0
                ? 'Start a session to stream periodic LOGIN, PVT, and HEALTH packets, or dispatch an individual AIS-140 packet from the left control panel.'
                : 'Adjust your packet type filter or search query to view recorded frames.'}
            </p>
            {logs.length === 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => onSendQuickSample('LOGIN')}
                  className="px-3 py-1.5 rounded-md bg-[#141A24] hover:bg-[#1C2533] border border-[#232D3B] text-xs font-mono text-blue-300 cursor-pointer"
                >
                  Send Sample $LGN
                </button>
                <button
                  type="button"
                  onClick={() => onSendQuickSample('PVT')}
                  className="px-3 py-1.5 rounded-md bg-[#141A24] hover:bg-[#1C2533] border border-[#232D3B] text-xs font-mono text-amber-300 cursor-pointer"
                >
                  Send Sample $PVT
                </button>
                <button
                  type="button"
                  onClick={() => onSendQuickSample('EPB_ON')}
                  className="px-3 py-1.5 rounded-md bg-red-950/50 hover:bg-red-900/60 border border-red-800/60 text-xs font-mono text-red-200 cursor-pointer"
                >
                  Send Emergency ON
                </button>
              </div>
            )}
          </div>
        ) : (
          filteredLogs.map((entry) => {
            const kindMeta = KIND_LABELS[entry.kind];
            return (
              <div
                key={entry.id}
                className="rounded-md border border-[#1B222E] bg-[#0E131B] px-3.5 py-2.5 hover:border-[#283344] transition-colors"
              >
                {/* Row metadata line — unboxed clean typography with separators */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-slate-400 tabular-nums">
                      {entry.timestamp}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className={`font-mono font-semibold ${kindMeta.color}`}>
                      {kindMeta.text}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-slate-400">{entry.target}</span>
                    {typeof entry.bytesWritten === 'number' && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-slate-500 tabular-nums">
                          {entry.bytesWritten} B
                          {typeof entry.latencyMs === 'number' ? ` · ${entry.latencyMs} ms` : ''}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-mono font-semibold ${
                        entry.status === 'WRITTEN'
                          ? 'text-emerald-400'
                          : entry.status === 'SIMULATED'
                          ? 'text-sky-400'
                          : 'text-red-400'
                      }`}
                    >
                      {entry.status === 'FAILED' ? (
                        <XCircle className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>{entry.status}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => onInspectPacket(entry.payload)}
                      title="Inspect packet fields"
                      className="text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(entry.id, entry.payload)}
                      title="Copy raw packet"
                      className="text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      {copiedId === entry.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Raw packet string */}
                <p className="font-mono text-xs text-slate-100 break-all leading-relaxed select-all">
                  {entry.payload}
                </p>

                {entry.serverResponse && (
                  <p className="mt-1.5 text-[11px] font-mono text-emerald-300/90">
                    Server ACK: {entry.serverResponse}
                  </p>
                )}

                {entry.error && (
                  <p className="mt-1.5 text-[11px] font-mono text-red-400">
                    TCP Error: {entry.error}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
