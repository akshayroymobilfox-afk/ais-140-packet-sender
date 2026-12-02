import React from 'react';
import { Upload, Plus, Play, Square, Send, Trash2 } from 'lucide-react';
import {
  BulkDeviceRow,
  DeviceConfig,
  PacketKind,
  buildPacketByKind,
  generateRandomImei,
  parseBulkCsv,
} from '../lib/ais140';

interface BulkSenderPanelProps {
  baseConfig: DeviceConfig;
  host: string;
  port: number;
  dryRun: boolean;
  onDispatchRawPacket: (
    kind: PacketKind,
    payload: string,
    deviceImei: string,
    useEmergencyServer: boolean
  ) => Promise<boolean>;
}

const SAMPLE_BULK_CSV = `imei,vehicleNo,vendorId,firmware,lat,lon,operator
861329081528920,HR55AM0936,EGAS,1.1.11,28.459500,77.026600,AIRTEL
868329087648980,DL1CAB4521,EGAS,1.1.11,28.453200,77.032200,AIRTEL
868329086961368,MH01AB1234,EGAS,1.1.11,28.408900,77.317800,JIO`;

export const BulkSenderPanel: React.FC<BulkSenderPanelProps> = ({
  baseConfig,
  host,
  port,
  dryRun,
  onDispatchRawPacket,
}) => {
  const [devices, setDevices] = React.useState<BulkDeviceRow[]>(() =>
    parseBulkCsv(SAMPLE_BULK_CSV)
  );
  const [csvInput, setCsvInput] = React.useState(SAMPLE_BULK_CSV);
  const [fleetRunning, setFleetRunning] = React.useState(false);
  const [isSendingBatch, setIsSendingBatch] = React.useState(false);
  const frameRef = React.useRef(100);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const sendBatchKind = React.useCallback(
    async (kind: PacketKind) => {
      const enabledDevices = devices.filter((d) => d.enabled);
      if (enabledDevices.length === 0) return;

      setIsSendingBatch(true);
      try {
        const results = await Promise.all(
          enabledDevices.map(async (dev) => {
            frameRef.current += 1;
            const devCfg: DeviceConfig = {
              ...baseConfig,
              imei: dev.imei,
              vehicleNo: dev.vehicleNo,
              vendorId: dev.vendorId,
              firmwareVersion: dev.firmwareVersion,
              latitude: dev.latitude,
              longitude: dev.longitude,
              operator: dev.operator,
            };
            const packet = buildPacketByKind(kind, devCfg, frameRef.current);
            const ok = await onDispatchRawPacket(
              kind,
              packet,
              dev.imei,
              kind === 'EPB_ON' || kind === 'EPB_OFF'
            );
            return { id: dev.id, ok };
          })
        );
        const statusMap = new Map(results.map((r) => [r.id, r.ok]));
        setDevices((prev) =>
          prev.map((row) => {
            if (!statusMap.has(row.id)) return row;
            const ok = statusMap.get(row.id);
            return {
              ...row,
              packetsSent: row.packetsSent + 1,
              lastStatus: dryRun ? 'SIMULATED' : ok ? 'WRITTEN' : 'FAILED',
            };
          })
        );
      } finally {
        setIsSendingBatch(false);
      }
    },
    [devices, baseConfig, dryRun, onDispatchRawPacket]
  );

  React.useEffect(() => {
    if (!fleetRunning) return;
    const id = setInterval(() => {
      void sendBatchKind('PVT');
    }, Math.max(3, baseConfig.pvtIntervalSec) * 1000);
    return () => clearInterval(id);
  }, [fleetRunning, baseConfig.pvtIntervalSec, sendBatchKind]);

  const handleParseCsv = () => {
    const parsed = parseBulkCsv(csvInput);
    if (parsed.length > 0) {
      setDevices(parsed);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setCsvInput(text);
      const parsed = parseBulkCsv(text);
      if (parsed.length > 0) setDevices(parsed);
    };
    reader.readAsText(file);
  };

  const handleAddGeneratedDevices = (count: number) => {
    const generated: BulkDeviceRow[] = Array.from({ length: count }, (_, idx) => {
      const imei = generateRandomImei();
      const num = Math.floor(1000 + Math.random() * 8999);
      return {
        id: `${imei}-${Date.now()}-${idx}`,
        imei,
        vehicleNo: `HR55AM${num}`,
        vendorId: baseConfig.vendorId || 'EGAS',
        firmwareVersion: baseConfig.firmwareVersion || '1.1.11',
        latitude: (28.4 + (Math.random() - 0.5) * 0.15).toFixed(6),
        longitude: (77.05 + (Math.random() - 0.5) * 0.25).toFixed(6),
        operator: baseConfig.operator || 'AIRTEL',
        enabled: true,
        packetsSent: 0,
      };
    });
    setDevices((prev) => [...prev, ...generated]);
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#090C11]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Bulk Fleet Packet Sender
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Target: <span className="font-mono text-slate-300">{host}:{port}</span> ·{' '}
            {devices.filter((d) => d.enabled).length} of {devices.length} devices selected
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!fleetRunning) {
                void sendBatchKind('LOGIN').then(() => setFleetRunning(true));
              } else {
                setFleetRunning(false);
              }
            }}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              fleetRunning
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            {fleetRunning ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{fleetRunning ? 'Stop Fleet Stream' : 'Start Fleet Stream'}</span>
          </button>

          <button
            type="button"
            disabled={isSendingBatch}
            onClick={() => void sendBatchKind('LOGIN')}
            className="px-3 py-2 rounded-md bg-[#141A24] hover:bg-[#1C2533] border border-[#232D3B] text-xs font-medium text-blue-300 cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            Send $LGN Batch
          </button>

          <button
            type="button"
            disabled={isSendingBatch}
            onClick={() => void sendBatchKind('PVT')}
            className="px-3 py-2 rounded-md bg-[#141A24] hover:bg-[#1C2533] border border-[#232D3B] text-xs font-medium text-amber-300 cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            Send $PVT Batch
          </button>

          <button
            type="button"
            disabled={isSendingBatch}
            onClick={() => void sendBatchKind('HEALTH')}
            className="px-3 py-2 rounded-md bg-[#141A24] hover:bg-[#1C2533] border border-[#232D3B] text-xs font-medium text-emerald-300 cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            Send $HEL Batch
          </button>
        </div>
      </div>

      {/* CSV Import Section */}
      <div className="rounded-lg border border-[#1E2633] bg-[#0E131B] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-300">
            CSV Import (imei, vehicleNo, vendorId, firmware, lat, lon, operator)
          </span>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141A24] hover:bg-[#1C2533] border border-[#232D3B] text-xs text-slate-300 cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload CSV</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddGeneratedDevices(5)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141A24] hover:bg-[#1C2533] border border-[#232D3B] text-xs text-slate-300 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add 5 Devices</span>
            </button>
            <button
              type="button"
              onClick={handleParseCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-medium text-emerald-300 cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Load CSV Rows</span>
            </button>
          </div>
        </div>

        <textarea
          rows={4}
          value={csvInput}
          onChange={(e) => setCsvInput(e.target.value)}
          className="w-full bg-[#090C11] border border-[#1E2633] rounded-md p-2.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-500/60"
        />
      </div>

      {/* Device Table */}
      <div className="rounded-lg border border-[#1E2633] bg-[#0E131B] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1E2633] bg-[#121822] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="py-2.5 px-3 w-10">
                <input
                  type="checkbox"
                  checked={devices.length > 0 && devices.every((d) => d.enabled)}
                  onChange={(e) =>
                    setDevices((prev) => prev.map((d) => ({ ...d, enabled: e.target.checked })))
                  }
                  className="accent-emerald-500"
                />
              </th>
              <th className="py-2.5 px-3">IMEI</th>
              <th className="py-2.5 px-3">Vehicle No</th>
              <th className="py-2.5 px-3">Vendor / FW</th>
              <th className="py-2.5 px-3">Coordinates</th>
              <th className="py-2.5 px-3">Operator</th>
              <th className="py-2.5 px-3 text-right">Sent</th>
              <th className="py-2.5 px-3">Last Status</th>
              <th className="py-2.5 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#18202C] text-xs">
            {devices.map((dev) => (
              <tr key={dev.id} className="hover:bg-[#131A24] transition-colors">
                <td className="py-2.5 px-3">
                  <input
                    type="checkbox"
                    checked={dev.enabled}
                    onChange={(e) =>
                      setDevices((prev) =>
                        prev.map((r) =>
                          r.id === dev.id ? { ...r, enabled: e.target.checked } : r
                        )
                      )
                    }
                    className="accent-emerald-500"
                  />
                </td>
                <td className="py-2.5 px-3 font-mono text-slate-100 tabular-nums">{dev.imei}</td>
                <td className="py-2.5 px-3 font-mono text-slate-300">{dev.vehicleNo}</td>
                <td className="py-2.5 px-3 font-mono text-slate-400">
                  {dev.vendorId} · {dev.firmwareVersion}
                </td>
                <td className="py-2.5 px-3 font-mono text-slate-400 tabular-nums">
                  {dev.latitude}, {dev.longitude}
                </td>
                <td className="py-2.5 px-3 font-mono text-slate-300">{dev.operator}</td>
                <td className="py-2.5 px-3 font-mono text-slate-200 text-right tabular-nums">
                  {dev.packetsSent}
                </td>
                <td className="py-2.5 px-3 font-mono">
                  {dev.lastStatus ? (
                    <span
                      className={
                        dev.lastStatus === 'WRITTEN'
                          ? 'text-emerald-400'
                          : dev.lastStatus === 'SIMULATED'
                          ? 'text-sky-400'
                          : 'text-red-400'
                      }
                    >
                      {dev.lastStatus}
                    </span>
                  ) : (
                    <span className="text-slate-600">—</span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => setDevices((prev) => prev.filter((r) => r.id !== dev.id))}
                    className="text-slate-500 hover:text-red-400 cursor-pointer"
                    title="Remove row"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
