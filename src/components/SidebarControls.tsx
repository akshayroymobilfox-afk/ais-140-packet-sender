import React from 'react';
import {
  Power,
  Send,
  AlertTriangle,
  ShieldCheck,
  Shuffle,
  Activity,
  LogIn,
  Radio,
} from 'lucide-react';
import {
  DeviceConfig,
  FIRMWARE_PRESETS,
  FORMAT_PROFILES,
  OPERATOR_OPTIONS,
  PACKET_TYPE_CODES,
  PacketFormat,
  PacketKind,
  PacketStatusType,
  SERVER_PRESETS,
  VENDOR_PRESETS,
  generateRandomImei,
} from '../lib/ais140';

interface SidebarControlsProps {
  config: DeviceConfig;
  onChange: (updater: (prev: DeviceConfig) => DeviceConfig) => void;
  selectedPresetId: string;
  onSelectPreset: (presetId: string) => void;
  host: string;
  port: number;
  emergencyHost: string;
  emergencyPort: number;
  onHostChange: (v: string) => void;
  onPortChange: (v: number) => void;
  onEmergencyHostChange: (v: string) => void;
  onEmergencyPortChange: (v: number) => void;
  sessionRunning: boolean;
  isConnecting: boolean;
  sendingKind: PacketKind | null;
  onToggleSession: () => void;
  onSendSingle: (kind: PacketKind) => void;
}

export const SidebarControls: React.FC<SidebarControlsProps> = ({
  config,
  onChange,
  selectedPresetId,
  onSelectPreset,
  host,
  port,
  emergencyHost,
  emergencyPort,
  onHostChange,
  onPortChange,
  onEmergencyHostChange,
  onEmergencyPortChange,
  sessionRunning,
  isConnecting,
  sendingKind,
  onToggleSession,
  onSendSingle,
}) => {
  const inputCls =
    'w-full bg-[#121721] border border-[#232D3B] rounded-md px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/70 focus:ring-1 focus:ring-emerald-500/30 transition-colors';
  const labelCls = 'block text-[11px] font-medium text-slate-400 tracking-wide mb-1.5';

  return (
    <aside className="w-full lg:w-[390px] xl:w-[410px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#1E2633] bg-[#0E1219] flex flex-col lg:h-[calc(100vh-57px)] overflow-y-auto">
      <div className="p-4 space-y-5">
        {/* Session Control */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Session Control
            </h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {config.pvtIntervalSec}s PVT interval
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleSession}
            disabled={isConnecting}
            className={`w-full py-3 px-4 rounded-md font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              sessionRunning
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            } disabled:opacity-60`}
          >
            <Power className="w-4 h-4" />
            {isConnecting
              ? 'Connecting TCP...'
              : sessionRunning
              ? 'Stop Session'
              : 'Start Session'}
          </button>

          {/* One-Click Packet Triggers */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onSendSingle('LOGIN')}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-md bg-[#151C27] hover:bg-[#1C2533] active:scale-[0.98] border border-[#253041] text-xs font-medium text-blue-300 transition-all cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>$LGN</span>
            </button>
            <button
              type="button"
              onClick={() => onSendSingle('PVT')}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-md bg-[#151C27] hover:bg-[#1C2533] active:scale-[0.98] border border-[#253041] text-xs font-medium text-amber-300 transition-all cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>$PVT</span>
            </button>
            <button
              type="button"
              onClick={() => onSendSingle('HEALTH')}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-md bg-[#151C27] hover:bg-[#1C2533] active:scale-[0.98] border border-[#253041] text-xs font-medium text-emerald-300 transition-all cursor-pointer whitespace-nowrap"
            >
              <Activity className="w-3.5 h-3.5 shrink-0" />
              <span>$HEL</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSendSingle('EPB_ON')}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-red-950/50 hover:bg-red-900/60 active:scale-[0.98] border border-red-800/60 text-xs font-medium text-red-200 transition-all cursor-pointer whitespace-nowrap"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-400" />
              <span>Emergency ON</span>
            </button>
            <button
              type="button"
              onClick={() => onSendSingle('EPB_OFF')}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-[#151C27] hover:bg-[#1C2533] active:scale-[0.98] border border-[#253041] text-xs font-medium text-slate-200 transition-all cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
              <span>Emergency OFF</span>
            </button>
          </div>
        </section>

        <div className="border-t border-[#1C2430]" />

        {/* Target Server */}
        <section className="space-y-3">
          <div>
            <label htmlFor="target-server-preset" className={labelCls}>
              Target Server
            </label>
            <select
              id="target-server-preset"
              value={selectedPresetId}
              onChange={(e) => onSelectPreset(e.target.value)}
              className={inputCls}
            >
              {SERVER_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id} className="bg-[#121721]">
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label htmlFor="primary-host" className={labelCls}>
                Host / IP
              </label>
              <input
                id="primary-host"
                type="text"
                value={host}
                onChange={(e) => onHostChange(e.target.value)}
                placeholder="commonlayer.parivahan.gov.in"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="primary-port" className={labelCls}>
                Port
              </label>
              <input
                id="primary-port"
                type="number"
                min={1}
                max={65535}
                value={port}
                onChange={(e) => onPortChange(Number(e.target.value) || 9031)}
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>

          {/* Emergency Server Box */}
          <div className="rounded-md border border-red-900/50 bg-red-950/15 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-red-400">
                Emergency Server
              </span>
              <span className="text-[11px] font-mono text-red-300/70">EPB Target</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label htmlFor="emg-host" className={labelCls}>
                  Host / IP
                </label>
                <input
                  id="emg-host"
                  type="text"
                  value={emergencyHost}
                  onChange={(e) => onEmergencyHostChange(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="emg-port" className={labelCls}>
                  Port
                </label>
                <input
                  id="emg-port"
                  type="number"
                  min={1}
                  max={65535}
                  value={emergencyPort}
                  onChange={(e) => onEmergencyPortChange(Number(e.target.value) || 9032)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
          </div>
        </section>

        <div className="border-t border-[#1C2430]" />

        {/* Device Identity */}
        <section className="space-y-3">
          <div>
            <label htmlFor="device-imei" className={labelCls}>
              Device IMEI
            </label>
            <div className="flex gap-2">
              <input
                id="device-imei"
                type="text"
                maxLength={16}
                value={config.imei}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, imei: e.target.value.replace(/\D/g, '') }))
                }
                className={inputCls}
              />
              <button
                type="button"
                title="Generate valid Luhn IMEI"
                onClick={() =>
                  onChange((prev) => ({ ...prev, imei: generateRandomImei() }))
                }
                className="px-2.5 rounded-md bg-[#151C27] hover:bg-[#1E2736] border border-[#232D3B] text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <Shuffle className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="vehicle-no" className={labelCls}>
                Vehicle No.
              </label>
              <input
                id="vehicle-no"
                type="text"
                value={config.vehicleNo}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, vehicleNo: e.target.value.toUpperCase() }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="vendor-id" className={labelCls}>
                Vendor ID
              </label>
              <input
                id="vendor-id"
                type="text"
                value={config.vendorId}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, vendorId: e.target.value.toUpperCase() }))
                }
                className={inputCls}
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {VENDOR_PRESETS.map((vendor) => (
                  <button
                    key={vendor}
                    type="button"
                    onClick={() => onChange((prev) => ({ ...prev, vendorId: vendor }))}
                    className={`px-2 py-0.5 text-[10px] font-mono rounded border transition-colors cursor-pointer ${
                      config.vendorId === vendor
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#121721] border-[#232D3B] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {vendor}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="packet-format" className={labelCls}>
                Format
              </label>
              <select
                id="packet-format"
                value={config.format}
                onChange={(e) => {
                  const nextFormat = e.target.value as PacketFormat;
                  const profile = FORMAT_PROFILES.find((f) => f.id === nextFormat);
                  onChange((prev) => ({
                    ...prev,
                    format: nextFormat,
                    vendorId:
                      nextFormat === 'CUSTOM'
                        ? prev.vendorId
                        : profile?.defaultVendorId || prev.vendorId,
                    firmwareVersion:
                      nextFormat === 'NAVITECH' || prev.format === 'NAVITECH'
                        ? profile?.defaultFirmware || prev.firmwareVersion
                        : prev.firmwareVersion,
                  }));
                }}
                className={inputCls}
              >
                {FORMAT_PROFILES.map((fmt) => (
                  <option key={fmt.id} value={fmt.id} className="bg-[#121721]">
                    {fmt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="gsm-operator" className={labelCls}>
                Operator
              </label>
              <select
                id="gsm-operator"
                value={config.operator}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, operator: e.target.value }))
                }
                className={inputCls}
              >
                {OPERATOR_OPTIONS.map((op) => (
                  <option key={op} value={op} className="bg-[#121721]">
                    {op}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="firmware-ver" className={labelCls}>
              Firmware Version
            </label>
            <input
              id="firmware-ver"
              type="text"
              value={config.firmwareVersion}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, firmwareVersion: e.target.value }))
              }
              className={inputCls}
            />
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {FIRMWARE_PRESETS.map((fw) => (
                <button
                  key={fw}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({ ...prev, firmwareVersion: fw }))
                  }
                  className={`px-2 py-0.5 text-[11px] font-mono rounded border transition-colors cursor-pointer ${
                    config.firmwareVersion === fw
                      ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                      : 'bg-[#121721] border-[#232D3B] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {fw}
                </button>
              ))}
            </div>
          </div>

          {config.format === 'CUSTOM' && (
            <div className="rounded-md border border-emerald-500/30 bg-[#101722] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  Custom Format Templates
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {'{imei} {lat} {lon} {frame}'}
                </span>
              </div>
              {(
                [
                  ['login', 'LOGIN ($LGN)'],
                  ['pvt', 'PVT ($PVT)'],
                  ['health', 'HEALTH ($HEL)'],
                  ['epbOn', 'Emergency ON ($EPB,EMR)'],
                  ['epbOff', 'Emergency OFF ($EPB,SEM)'],
                ] as const
              ).map(([tplKey, tplLabel]) => (
                <div key={tplKey}>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1">
                    {tplLabel}
                  </label>
                  <input
                    type="text"
                    value={config.customTemplates[tplKey]}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        customTemplates: {
                          ...prev.customTemplates,
                          [tplKey]: e.target.value,
                        },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="border-t border-[#1C2430]" />

        {/* GPS & Telemetry */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              GPS & Telemetry
            </h3>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    latitude: '28.459500',
                    longitude: '77.026600',
                  }))
                }
                className="text-[10px] font-mono text-slate-400 hover:text-emerald-300 px-1.5 py-0.5 rounded bg-[#121721] border border-[#232D3B] cursor-pointer"
              >
                Gurgaon
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    latitude: '28.408900',
                    longitude: '77.317800',
                  }))
                }
                className="text-[10px] font-mono text-slate-400 hover:text-emerald-300 px-1.5 py-0.5 rounded bg-[#121721] border border-[#232D3B] cursor-pointer"
              >
                Faridabad
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="lat-input" className={labelCls}>
                Latitude ({config.latDir})
              </label>
              <input
                id="lat-input"
                type="text"
                value={config.latitude}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, latitude: e.target.value }))
                }
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="lon-input" className={labelCls}>
                Longitude ({config.lonDir})
              </label>
              <input
                id="lon-input"
                type="text"
                value={config.longitude}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, longitude: e.target.value }))
                }
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="speed-input" className={labelCls}>
                Speed (km/h)
              </label>
              <input
                id="speed-input"
                type="text"
                value={config.speedKmh}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, speedKmh: e.target.value }))
                }
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="sats-input" className={labelCls}>
                Satellites
              </label>
              <input
                id="sats-input"
                type="text"
                value={config.satellites}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, satellites: e.target.value }))
                }
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="pvt-interval" className={labelCls}>
                PVT (sec)
              </label>
              <input
                id="pvt-interval"
                type="number"
                min={1}
                max={300}
                value={config.pvtIntervalSec}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    pvtIntervalSec: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">PVT Speed</span>
            <div className="flex items-center gap-1">
              {[1, 2, 5, 10].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onChange((prev) => ({ ...prev, pvtIntervalSec: sec }))}
                  className={`px-2 py-0.5 text-[11px] font-mono rounded border transition-colors cursor-pointer ${
                    config.pvtIntervalSec === sec
                      ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                      : 'bg-[#121721] border-[#232D3B] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="pvt-type" className={labelCls}>
                PVT Packet Type
              </label>
              <select
                id="pvt-type"
                value={config.packetType}
                onChange={(e) => {
                  const code = e.target.value as PacketStatusType;
                  const matched = PACKET_TYPE_CODES.find((p) => p.code === code);
                  onChange((prev) => ({
                    ...prev,
                    packetType: code,
                    alertId: matched?.alertId || prev.alertId,
                  }));
                }}
                className={inputCls}
              >
                {PACKET_TYPE_CODES.map((pt) => (
                  <option key={pt.code} value={pt.code} className="bg-[#121721]">
                    {pt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="batt-pct" className={labelCls}>
                Battery % / Main V
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  id="batt-pct"
                  type="text"
                  value={config.batteryPercent}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, batteryPercent: e.target.value }))
                  }
                  title="Battery Percentage"
                  className={`${inputCls} tabular-nums`}
                />
                <input
                  type="text"
                  value={config.mainVoltage}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, mainVoltage: e.target.value }))
                  }
                  title="Main Input Voltage"
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
          </div>

          {/* Toggle Controls */}
          <div className="space-y-2 pt-1">
            {[
              {
                key: 'noGpsFix' as const,
                label: 'No GPS Fix (NL)',
                icon: Radio,
              },
              {
                key: 'ignitionOn' as const,
                label: 'Ignition ON',
              },
              {
                key: 'simulateMovement' as const,
                label: 'Simulate GPS Coordinate Drift',
              },
              {
                key: 'useLiveClock' as const,
                label: 'Use Live UTC Clock',
              },
              {
                key: 'appendCrlf' as const,
                label: 'Append CRLF (\\r\\n) on Wire',
              },
            ].map((item) => {
              const checked = config[item.key];
              return (
                <label
                  key={item.key}
                  className="flex items-center justify-between py-1.5 px-2.5 rounded-md bg-[#121721] border border-[#1E2633] cursor-pointer hover:border-[#2C3749] transition-colors"
                >
                  <span className="text-xs text-slate-300">{item.label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() =>
                      onChange((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                    }
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      checked ? 'bg-emerald-500' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        checked ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </label>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
};
