import React from 'react';
import { Copy, Check, Send } from 'lucide-react';
import { inspectPacketFields } from '../lib/ais140';

interface PacketInspectorProps {
  packet: string;
  onPacketChange: (next: string) => void;
  onSendRaw: (raw: string, useEmergencyServer: boolean) => void;
  onLoadSample: (sampleKey: 'LOGIN' | 'PVT' | 'HEALTH' | 'EPB_ON' | 'EPB_OFF') => void;
}

export const PacketInspector: React.FC<PacketInspectorProps> = ({
  packet,
  onPacketChange,
  onSendRaw,
  onLoadSample,
}) => {
  const [copied, setCopied] = React.useState(false);
  const { fields, checksum } = React.useMemo(() => inspectPacketFields(packet), [packet]);
  const isEmergency = packet.trim().startsWith('$EPB') || packet.trim().startsWith('EPB');

  const handleCopy = () => {
    navigator.clipboard?.writeText(packet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            AIS-140 Frame Field Inspector
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Inspect or edit any raw comma-delimited AIS-140 packet before TCP transmission.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['LOGIN', 'Sample $LGN'],
              ['PVT', 'Sample $PVT'],
              ['HEALTH', 'Sample $HEL'],
              ['EPB_ON', 'Sample $EPB ON'],
              ['EPB_OFF', 'Sample $EPB OFF'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onLoadSample(key)}
              className="px-2.5 py-1.5 rounded bg-[#141A24] hover:bg-[#1C2432] border border-[#242E3E] text-[11px] font-mono text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Editable Raw Frame */}
      <div className="rounded-lg border border-[#232D3B] bg-[#0E131B] p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-400">
            Raw Frame Payload ({packet.length} bytes)
            {checksum ? ` · Trailer *${checksum}` : ''}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#161D28] hover:bg-[#1E2736] border border-[#263142] text-xs text-slate-300 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={() => onSendRaw(packet, isEmergency)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                isEmergency
                  ? 'bg-red-600 hover:bg-red-500 text-white'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isEmergency ? 'Send to Emergency Port' : 'Send Raw Frame'}</span>
            </button>
          </div>
        </div>
        <textarea
          rows={3}
          value={packet}
          onChange={(e) => onPacketChange(e.target.value)}
          className="w-full bg-[#090C11] border border-[#1E2633] rounded p-3 text-xs font-mono text-emerald-300 focus:outline-none focus:border-emerald-500/60 leading-relaxed"
        />
      </div>

      {/* Parsed Fields Table */}
      <div className="rounded-lg border border-[#1E2633] bg-[#0E131B] overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1E2633] bg-[#121822] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="py-2.5 px-3 w-16">#</th>
              <th className="py-2.5 px-3">AIS-140 Field Name</th>
              <th className="py-2.5 px-3">Parsed Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#18202C] text-xs">
            {fields.map((field) => (
              <tr key={field.index} className="hover:bg-[#131A24] transition-colors">
                <td className="py-2 px-3 font-mono text-slate-500 tabular-nums">
                  {String(field.index).padStart(2, '0')}
                </td>
                <td className="py-2 px-3 text-slate-300 font-medium">{field.name}</td>
                <td className="py-2 px-3 font-mono text-emerald-300 break-all">
                  {field.value || <span className="text-slate-600 italic">empty</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
