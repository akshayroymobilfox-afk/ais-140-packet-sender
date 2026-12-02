export type PacketKind = 'LOGIN' | 'PVT' | 'HEALTH' | 'EPB_ON' | 'EPB_OFF';
export type PacketFormat =
  | 'EGAS'
  | 'NAVITECH'
  | 'FCI'
  | 'BULL'
  | 'ROADRPA'
  | 'RA18'
  | 'PEPL'
  | 'MARK'
  | 'TASV14'
  | 'CUSTOM';
export type PacketStatusType = 'NR' | 'EA' | 'TA' | 'HP' | 'IN' | 'IF' | 'BD' | 'BR' | 'HB' | 'HA' | 'RT';
export type DeliveryStatus = 'WRITTEN' | 'SIMULATED' | 'FAILED';

export interface ServerPreset {
  id: string;
  label: string;
  host: string;
  port: number;
  emergencyHost: string;
  emergencyPort: number;
}

export const SERVER_PRESETS: ServerPreset[] = [
  {
    id: 'NIC_MUMBAI',
    label: 'NIC_MUMBAI (commonlayer.parivahan.gov.in:9031)',
    host: 'commonlayer.parivahan.gov.in',
    port: 9031,
    emergencyHost: 'commonlayer.parivahan.gov.in',
    emergencyPort: 9032,
  },
  {
    id: 'AWS_65_1_245_72',
    label: '65.1.245.72 (65.1.245.72:7884)',
    host: '65.1.245.72',
    port: 7884,
    emergencyHost: '65.1.245.72',
    emergencyPort: 7884,
  },
  {
    id: 'FCIVLTS',
    label: 'FCIVLTS (fcivlts.in:9999)',
    host: 'fcivlts.in',
    port: 9999,
    emergencyHost: 'fcivlts.in',
    emergencyPort: 9999,
  },
  {
    id: 'DELHI_VLTS',
    label: 'DELHI VLTS (vltspvt.delhi.gov.in:9031 / 9032)',
    host: 'vltspvt.delhi.gov.in',
    port: 9031,
    emergencyHost: 'vltsemg.delhi.gov.in',
    emergencyPort: 9032,
  },
  {
    id: 'UK_VLTS',
    label: 'UTTARAKHAND VLTS (vlts.uk.gov.in:9999)',
    host: 'vlts.uk.gov.in',
    port: 9999,
    emergencyHost: 'vlts.uk.gov.in',
    emergencyPort: 9999,
  },
  {
    id: 'CHD_VLTS',
    label: 'CHANDIGARH VLTS (vltspvt.chd.gov.in:9031 / 9032)',
    host: 'vltspvt.chd.gov.in',
    port: 9031,
    emergencyHost: 'vltsemg.chd.gov.in',
    emergencyPort: 9032,
  },
  {
    id: 'VLT_SECURITY',
    label: 'VLT SECURITY (device.vltsecurity.com:1113 / 1090)',
    host: 'device.vltsecurity.com',
    port: 1113,
    emergencyHost: 'emergency.vltsecurity.com',
    emergencyPort: 1090,
  },
  {
    id: 'RAJVTS',
    label: 'RAJVTS (track.rajvts.com:7001)',
    host: 'track.rajvts.com',
    port: 7001,
    emergencyHost: 'track.rajvts.com',
    emergencyPort: 7001,
  },
  {
    id: 'RAJASTHAN_GOV_VLTS',
    label: 'RAJASTHAN VLTS (vltspvt.rajasthan.gov.in:9031 / 9032)',
    host: 'vltspvt.rajasthan.gov.in',
    port: 9031,
    emergencyHost: 'vltsemg.rajasthan.gov.in',
    emergencyPort: 9032,
  },
  {
    id: 'LOCAL_LOOPBACK',
    label: 'LOCAL_TCP_LISTENER (127.0.0.1:9031)',
    host: '127.0.0.1',
    port: 9031,
    emergencyHost: '127.0.0.1',
    emergencyPort: 9032,
  },
  {
    id: 'CUSTOM',
    label: 'CUSTOM_SERVER',
    host: '192.168.1.100',
    port: 9031,
    emergencyHost: '192.168.1.100',
    emergencyPort: 9032,
  },
];

export const OPERATOR_OPTIONS = ['AIRTEL', 'JIO', 'VI', 'BSNL'] as const;
export const FIRMWARE_PRESETS = ['1.1.11', '1.0', '2.1.6', '2.4.10', '2.2.2'] as const;
export const VENDOR_PRESETS = ['EGAS', 'NAVI1', 'FCI', 'BULL', 'ROADRPA', 'RA18', 'PEPL', 'MARK', 'TASV14'] as const;

export interface FormatProfile {
  id: PacketFormat;
  label: string;
  defaultVendorId: string;
  defaultFirmware: string;
}

export const FORMAT_PROFILES: FormatProfile[] = [
  { id: 'EGAS', label: 'EGAS (AIS-140)', defaultVendorId: 'EGAS', defaultFirmware: '1.1.11' },
  { id: 'NAVITECH', label: 'NAVITECH', defaultVendorId: 'NAVI1', defaultFirmware: '2.4.10' },
  { id: 'FCI', label: 'FCI', defaultVendorId: 'FCI', defaultFirmware: '1.1.11' },
  { id: 'BULL', label: 'BULL', defaultVendorId: 'BULL', defaultFirmware: '1.1.11' },
  { id: 'ROADRPA', label: 'ROADRPA', defaultVendorId: 'ROADRPA', defaultFirmware: '1.1.11' },
  { id: 'RA18', label: 'RA18', defaultVendorId: 'RA18', defaultFirmware: '1.1.11' },
  { id: 'PEPL', label: 'PEPL', defaultVendorId: 'PEPL', defaultFirmware: '1.1.11' },
  { id: 'MARK', label: 'MARK', defaultVendorId: 'MARK', defaultFirmware: '1.1.11' },
  { id: 'TASV14', label: 'TASV14', defaultVendorId: 'TASV14', defaultFirmware: '1.1.11' },
  { id: 'CUSTOM', label: 'CUSTOM', defaultVendorId: 'CUSTOM', defaultFirmware: '1.1.11' },
];

export const PACKET_TYPE_CODES: Array<{ code: PacketStatusType; label: string; alertId: string }> = [
  { code: 'NR', label: 'Normal (NR)', alertId: '1' },
  { code: 'EA', label: 'Emergency Alert (EA)', alertId: '10' },
  { code: 'IN', label: 'Ignition ON (IN)', alertId: '3' },
  { code: 'IF', label: 'Ignition OFF (IF)', alertId: '4' },
  { code: 'BD', label: 'Main Battery Disconnect (BD)', alertId: '5' },
  { code: 'BR', label: 'Main Battery Reconnect (BR)', alertId: '6' },
  { code: 'TA', label: 'Tamper Alert (TA)', alertId: '16' },
  { code: 'HB', label: 'Harsh Braking (HB)', alertId: '29' },
  { code: 'HA', label: 'Harsh Acceleration (HA)', alertId: '30' },
  { code: 'RT', label: 'Rash Turning (RT)', alertId: '31' },
  { code: 'HP', label: 'Health Packet (HP)', alertId: '2' },
];

export interface DeviceConfig {
  imei: string;
  vehicleNo: string;
  vendorId: string;
  format: PacketFormat;
  operator: string;
  firmwareVersion: string;
  latitude: string;
  longitude: string;
  latDir: 'N' | 'S';
  lonDir: 'E' | 'W';
  speedKmh: string;
  heading: string;
  satellites: string;
  altitude: string;
  pdop: string;
  hdop: string;
  ignitionOn: boolean;
  mainPowerOn: boolean;
  mainVoltage: string;
  batteryVoltage: string;
  batteryPercent: string;
  lowBatteryThreshold: string;
  memoryPercent: string;
  tamperOpen: boolean;
  emergencyActive: boolean;
  noGpsFix: boolean;
  packetMode: 'L' | 'H';
  packetType: PacketStatusType;
  alertId: string;
  gsmSignal: string;
  mcc: string;
  mnc: string;
  lac: string;
  cellId: string;
  digitalInput: string;
  digitalOutput: string;
  odometerCode: string;
  epbDistance: string;
  epbVehicleTag: string;
  epbReplyNumber: string;
  useLiveClock: boolean;
  appendCrlf: boolean;
  simulateMovement: boolean;
  pvtIntervalSec: number;
  healthIntervalSec: number;
  customTemplates: {
    login: string;
    pvt: string;
    health: string;
    epbOn: string;
    epbOff: string;
  };
}

export const DEFAULT_DEVICE_CONFIG: DeviceConfig = {
  imei: '861329081528920',
  vehicleNo: 'HR55AM0936',
  vendorId: 'EGAS',
  format: 'EGAS',
  operator: 'AIRTEL',
  firmwareVersion: '1.1.11',
  latitude: '28.459500',
  longitude: '77.026600',
  latDir: 'N',
  lonDir: 'E',
  speedKmh: '000.1',
  heading: '000.00',
  satellites: '33',
  altitude: '211',
  pdop: '0.8',
  hdop: '0.4',
  ignitionOn: true,
  mainPowerOn: true,
  mainVoltage: '12.4',
  batteryVoltage: '3.8',
  batteryPercent: '99',
  lowBatteryThreshold: '35',
  memoryPercent: '0',
  tamperOpen: false,
  emergencyActive: false,
  noGpsFix: false,
  packetMode: 'L',
  packetType: 'NR',
  alertId: '1',
  gsmSignal: '20',
  mcc: '404',
  mnc: '10',
  lac: '26C',
  cellId: '19B5',
  digitalInput: '0001',
  digitalOutput: '00',
  odometerCode: '0104',
  epbDistance: '152.52',
  epbVehicleTag: 'UN',
  epbReplyNumber: '0',
  useLiveClock: true,
  appendCrlf: true,
  simulateMovement: false,
  pvtIntervalSec: 10,
  healthIntervalSec: 60,
  customTemplates: {
    login: '$LGN,{vehicleNo},{imei},{firmware},AIS140,{lat},{lon}*',
    pvt: '$PVT,{vendorId},{firmware},{packetType},{alertId},{packetMode},{imei},{vehicleNo},{gpsFix},{date},{time},{lat},{latDir},{lon},{lonDir},{speed},{heading},{satellites},{altitude},{pdop},{hdop},{operator},{ignition},{mainPower},{mainV},{battV},{emergency},{tamper},{gsmSignal},{mcc},{mnc},{lac},{cellId},0001,00,{frame},{odometer}*',
    health: '$HEL,{vendorId},{firmware},{imei},{battPct},35,0,{pvtInterval},30,0000,00*',
    epbOn: '$EPB,EMR,{imei},NM,{datetime},V,{lat},{latDir},{lon},{lonDir},0,0,152.52,N,UN,0*A5A5{xor}',
    epbOff: '$EPB,SEM,{imei},NM,{datetime},V,{lat},{latDir},{lon},{lonDir},0,0,152.52,N,UN,0*A5A5{xor}',
  },
};

export interface PacketLogEntry {
  id: string;
  timestamp: string;
  kind: PacketKind;
  payload: string;
  status: DeliveryStatus;
  target: string;
  bytesWritten?: number;
  latencyMs?: number;
  serverResponse?: string | null;
  error?: string;
  deviceImei: string;
}

export interface BulkDeviceRow {
  id: string;
  imei: string;
  vehicleNo: string;
  vendorId: string;
  firmwareVersion: string;
  latitude: string;
  longitude: string;
  operator: string;
  enabled: boolean;
  lastStatus?: DeliveryStatus;
  packetsSent: number;
}

export function generateRandomImei(): string {
  // Valid 15-digit Luhn IMEI starting with 86
  const digits = [8, 6];
  for (let i = 0; i < 12; i++) {
    digits.push(Math.floor(Math.random() * 10));
  }
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    let d = digits[i];
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  const check = (10 - (sum % 10)) % 10;
  digits.push(check);
  return digits.join('');
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getDateTimeParts(useLiveClock: boolean): { date: string; time: string; combined: string } {
  if (!useLiveClock) {
    return { date: '02122026', time: '052931', combined: '02122026052931' };
  }
  // AIS-140 typically uses UTC/GMT date & time (DDMMYYYY, HHMMSS)
  const now = new Date();
  const dd = pad2(now.getUTCDate());
  const mm = pad2(now.getUTCMonth() + 1);
  const yyyy = String(now.getUTCFullYear());
  const hh = pad2(now.getUTCHours());
  const min = pad2(now.getUTCMinutes());
  const ss = pad2(now.getUTCSeconds());
  const date = `${dd}${mm}${yyyy}`;
  const time = `${hh}${min}${ss}`;
  return { date, time, combined: `${date}${time}` };
}

function formatLoginLon(lon: string): string {
  const num = Number.parseFloat(lon);
  if (Number.isNaN(num)) return '077.02660';
  const abs = Math.abs(num);
  const [intPart, decPart = '00000'] = abs.toFixed(5).split('.');
  return `${intPart.padStart(3, '0')}.${decPart}`;
}

function formatCoord(val: string, decimals: number): string {
  const num = Number.parseFloat(val);
  if (Number.isNaN(num)) return decimals === 4 ? '0.0000' : '0.000000';
  return Math.abs(num).toFixed(decimals);
}

export function computeXorChecksumHex(body: string): string {
  let xor = 0;
  for (let i = 0; i < body.length; i++) {
    xor ^= body.charCodeAt(i);
  }
  return xor.toString(16).toUpperCase().padStart(2, '0');
}

function applyCustomTemplate(
  template: string,
  cfg: DeviceConfig,
  frameNumber: number
): string {
  const { date, time, combined } = getDateTimeParts(cfg.useLiveClock);
  const frameStr = String(frameNumber).padStart(6, '0');
  const vars: Record<string, string> = {
    imei: cfg.imei,
    vehicleNo: cfg.vehicleNo,
    vendorId: cfg.vendorId,
    firmware: cfg.firmwareVersion,
    packetType: cfg.packetType,
    alertId: cfg.alertId || '1',
    packetMode: cfg.packetMode,
    gpsFix: cfg.noGpsFix ? '0' : '1',
    date,
    time,
    datetime: combined,
    lat: formatCoord(cfg.latitude, 6),
    lon: formatCoord(cfg.longitude, 6),
    latDir: cfg.latDir,
    lonDir: cfg.lonDir,
    speed: cfg.speedKmh,
    heading: cfg.heading,
    satellites: cfg.satellites,
    altitude: cfg.altitude,
    pdop: cfg.pdop,
    hdop: cfg.hdop,
    operator: cfg.operator,
    ignition: cfg.ignitionOn ? '1' : '0',
    mainPower: cfg.mainPowerOn ? '1' : '0',
    mainV: cfg.mainVoltage,
    battV: cfg.batteryVoltage,
    battPct: cfg.batteryPercent,
    emergency: cfg.emergencyActive ? '1' : '0',
    tamper: cfg.tamperOpen ? 'O' : 'C',
    gsmSignal: cfg.gsmSignal,
    mcc: cfg.mcc,
    mnc: cfg.mnc,
    lac: cfg.lac,
    cellId: cfg.cellId,
    frame: frameStr,
    odometer: cfg.odometerCode,
    pvtInterval: String(cfg.pvtIntervalSec),
  };

  let rendered = template;
  for (const [k, v] of Object.entries(vars)) {
    rendered = rendered.split(`{${k}}`).join(v);
  }
  if (rendered.includes('{xor}')) {
    const cleanBody = rendered.replace(/^\$/, '').split('*')[0];
    rendered = rendered.split('{xor}').join(computeXorChecksumHex(cleanBody));
  }
  return rendered;
}

export function buildLoginPacket(cfg: DeviceConfig): string {
  if (cfg.format === 'CUSTOM') {
    return applyCustomTemplate(cfg.customTemplates.login, cfg, 0);
  }
  if (cfg.format === 'NAVITECH') {
    const lat = formatCoord(cfg.latitude, 6);
    const lon = formatCoord(cfg.longitude, 6);
    return `$LGN,NAVITECH,${cfg.imei},${cfg.vendorId},AIS140,${lat},${lon}*`;
  }
  // Standard 7-field AIS-140 LOGIN format (EGAS, FCI, BULL, ROADRPA, RA18, PEPL, MARK, TASV14):
  // $LGN,HR55AM0936,861329081528920,1.1.11,AIS140,28.459500,077.02660*
  const lat = formatCoord(cfg.latitude, 6);
  const lon = formatLoginLon(cfg.longitude);
  return `$LGN,${cfg.vehicleNo},${cfg.imei},${cfg.firmwareVersion},AIS140,${lat},${lon}*`;
}

export function buildPvtPacket(cfg: DeviceConfig, frameNumber: number): string {
  if (cfg.format === 'CUSTOM') {
    return applyCustomTemplate(cfg.customTemplates.pvt, cfg, frameNumber);
  }

  const { date, time } = getDateTimeParts(cfg.useLiveClock);
  const frameStr = String(frameNumber).padStart(6, '0');
  const gpsFix = cfg.noGpsFix ? '0' : '1';
  const ignition = cfg.ignitionOn ? '1' : '0';
  const mainPower = cfg.mainPowerOn ? '1' : '0';
  const emergency = cfg.emergencyActive ? '1' : '0';
  const tamper = cfg.tamperOpen ? 'O' : 'C';

  if (cfg.format === 'NAVITECH') {
    const lat = formatCoord(cfg.latitude, 6);
    const lon = formatCoord(cfg.longitude, 6);
    const body = [
      'PVT',
      'NAVITECH',
      cfg.firmwareVersion,
      cfg.packetType,
      cfg.alertId || '29',
      cfg.packetMode,
      cfg.imei,
      cfg.vehicleNo,
      gpsFix,
      date,
      time,
      lat,
      cfg.latDir,
      lon,
      cfg.lonDir,
      cfg.speedKmh,
      cfg.heading,
      '207.24',
      cfg.satellites,
      cfg.altitude,
      cfg.pdop,
      cfg.hdop,
      cfg.operator.toLowerCase(),
      ignition,
      mainPower,
      cfg.mainVoltage,
      cfg.batteryVoltage,
      emergency,
      tamper,
      cfg.gsmSignal,
      cfg.mcc,
      cfg.mnc,
      cfg.lac,
      cfg.cellId,
      '7312',
      cfg.lac,
      '18',
      'C4EB',
      cfg.lac,
      '14',
      'C4ED',
      cfg.lac,
      '12',
      '8F76',
      cfg.lac,
      '09',
      cfg.digitalInput,
      cfg.digitalOutput,
      frameStr,
    ].join(',');
    const csum = computeXorChecksumHex(body);
    return `$${body},${csum}*`;
  }

  // EGAS & standard AIS-140 vendor formats (FCI, BULL, ROADRPA, RA18, PEPL, MARK, TASV14)
  const lat = formatCoord(cfg.latitude, cfg.format === 'EGAS' ? 4 : 6);
  const lon = formatCoord(cfg.longitude, cfg.format === 'EGAS' ? 4 : 6);
  const vendorToken = cfg.format === 'EGAS' ? cfg.vendorId : cfg.vendorId || cfg.format;
  const baseFields = [
    'PVT',
    vendorToken,
    cfg.firmwareVersion,
    cfg.packetType,
    cfg.alertId || '1',
    cfg.packetMode,
    cfg.imei,
    cfg.vehicleNo || 'NA00000000',
    gpsFix,
    date,
    time,
    lat,
    cfg.latDir,
    lon,
    cfg.lonDir,
    cfg.speedKmh,
    cfg.heading,
    cfg.satellites,
    cfg.altitude,
    cfg.pdop,
    cfg.hdop,
    cfg.operator.toUpperCase(),
    ignition,
    mainPower,
    cfg.mainVoltage,
    cfg.batteryVoltage,
    emergency,
    tamper,
    cfg.gsmSignal,
    cfg.mcc,
    cfg.mnc,
    cfg.lac,
    cfg.cellId,
    '19B7',
    cfg.lac,
    '19',
    'X',
    'X',
    '0',
    'X',
    'X',
    '0',
    'X',
    'X',
    '0',
    cfg.digitalInput,
    cfg.digitalOutput,
    frameStr,
  ];

  const bodyStr = baseFields.join(',');
  const trailer =
    cfg.format === 'EGAS'
      ? cfg.odometerCode || '0104'
      : computeXorChecksumHex(bodyStr);
  return `$${bodyStr},${trailer}*`;
}

export function buildHealthPacket(cfg: DeviceConfig): string {
  if (cfg.format === 'CUSTOM') {
    return applyCustomTemplate(cfg.customTemplates.health, cfg, 0);
  }
  if (cfg.format === 'NAVITECH') {
    return `$HEL,NAVITECH,${cfg.vendorId},${cfg.imei},${cfg.batteryPercent},${cfg.lowBatteryThreshold},${cfg.memoryPercent},${cfg.pvtIntervalSec},${cfg.healthIntervalSec},${cfg.digitalInput},11*`;
  }
  // EGAS & AIS-140 vendor HEALTH format:
  // $HEL,EGAS,1.1.11,861329081528920,99,35,0,10,30,0000,00*
  const vendorToken = cfg.format === 'EGAS' ? cfg.vendorId : cfg.vendorId || cfg.format;
  return `$HEL,${vendorToken},${cfg.firmwareVersion},${cfg.imei},${cfg.batteryPercent},${cfg.lowBatteryThreshold},${cfg.memoryPercent},${cfg.pvtIntervalSec},30,0000,00*`;
}

export function buildEmergencyPacket(cfg: DeviceConfig, active: boolean): string {
  if (cfg.format === 'CUSTOM') {
    return applyCustomTemplate(
      active ? cfg.customTemplates.epbOn : cfg.customTemplates.epbOff,
      cfg,
      0
    );
  }
  const mode = active ? 'EMR' : 'SEM';
  const { combined } = getDateTimeParts(cfg.useLiveClock);
  const validity = cfg.noGpsFix ? 'A' : 'V';
  const lat = formatCoord(cfg.latitude, 6);
  const lon = formatCoord(cfg.longitude, 6);
  const alt = '0';
  const speed = String(Math.round(Number.parseFloat(cfg.speedKmh) || 0));
  const vehicleTag = cfg.epbVehicleTag || 'UN';
  const reply = cfg.epbReplyNumber || '0';

  const body = [
    'EPB',
    mode,
    cfg.imei,
    'NM',
    combined,
    validity,
    lat,
    cfg.latDir,
    lon,
    cfg.lonDir,
    alt,
    speed,
    cfg.epbDistance || '152.52',
    'N',
    vehicleTag,
    reply,
  ].join(',');

  // Compute dynamic XOR suffix after A5A5, or use standard A5A541 / A5A53A pattern
  const xorSuffix = computeXorChecksumHex(body);
  return `$${body}*A5A5${xorSuffix}`;
}

export function buildPacketByKind(kind: PacketKind, cfg: DeviceConfig, frameNumber: number): string {
  switch (kind) {
    case 'LOGIN':
      return buildLoginPacket(cfg);
    case 'PVT':
      return buildPvtPacket(cfg, frameNumber);
    case 'HEALTH':
      return buildHealthPacket(cfg);
    case 'EPB_ON':
      return buildEmergencyPacket(cfg, true);
    case 'EPB_OFF':
      return buildEmergencyPacket(cfg, false);
  }
}

export interface ParsedField {
  index: number;
  name: string;
  value: string;
}

const LGN_EGAS_LABELS = ['Header', 'Vehicle Reg No', 'IMEI', 'Firmware', 'Protocol', 'Latitude', 'Longitude'];
const HEL_EGAS_LABELS = [
  'Header',
  'Vendor ID',
  'Firmware',
  'IMEI',
  'Battery %',
  'Low Batt Threshold %',
  'Memory %',
  'Ignition ON Interval (s)',
  'Ignition OFF Interval (s)',
  'Digital I/O',
  'Analog / Status',
];
const EPB_LABELS = [
  'Header',
  'Alert State (EMR/SEM)',
  'IMEI',
  'Packet Type',
  'Timestamp (DDMMYYYYHHMMSS)',
  'GPS Validity (V/A)',
  'Latitude',
  'Lat Dir',
  'Longitude',
  'Lon Dir',
  'Altitude',
  'Speed',
  'Distance / Odometer',
  'GPRS Flag',
  'Vehicle Reg Tag',
  'Reply Number',
];
const PVT_EGAS_LABELS = [
  'Header',
  'Vendor ID',
  'Firmware Version',
  'Packet Type',
  'Alert ID',
  'Packet Status (L/H)',
  'IMEI',
  'Vehicle Reg No',
  'GPS Fix (1/0)',
  'Date (DDMMYYYY)',
  'Time (HHMMSS)',
  'Latitude',
  'Lat Dir',
  'Longitude',
  'Lon Dir',
  'Speed (km/h)',
  'Heading (deg)',
  'Satellites',
  'Altitude (m)',
  'PDOP',
  'HDOP',
  'Network Operator',
  'Ignition (1/0)',
  'Main Power (1/0)',
  'Main Voltage (V)',
  'Battery Voltage (V)',
  'Emergency Status',
  'Tamper (C/O)',
  'GSM Signal',
  'MCC',
  'MNC',
  'LAC',
  'Cell ID',
  'NMR1 Cell ID',
  'NMR1 LAC',
  'NMR1 Signal',
  'NMR2 Cell ID',
  'NMR2 LAC',
  'NMR2 Signal',
  'NMR3 Cell ID',
  'NMR3 LAC',
  'NMR3 Signal',
  'NMR4 Cell ID',
  'NMR4 LAC',
  'NMR4 Signal',
  'Digital Input',
  'Digital Output',
  'Frame Number',
  'Odometer / Trailer',
];

export function inspectPacketFields(rawPacket: string): { fields: ParsedField[]; checksum: string | null } {
  const trimmed = rawPacket.trim();
  const withoutDollar = trimmed.startsWith('$') ? trimmed.slice(1) : trimmed;
  const starIdx = withoutDollar.indexOf('*');
  const body = starIdx >= 0 ? withoutDollar.slice(0, starIdx) : withoutDollar;
  const checksum = starIdx >= 0 ? withoutDollar.slice(starIdx + 1) || null : null;
  const parts = body.split(',');
  const header = parts[0] || '';

  let labels: string[] = [];
  if (header === 'LGN') labels = LGN_EGAS_LABELS;
  else if (header === 'HEL') labels = HEL_EGAS_LABELS;
  else if (header === 'EPB') labels = EPB_LABELS;
  else if (header === 'PVT') labels = PVT_EGAS_LABELS;

  return {
    checksum,
    fields: parts.map((value, index) => ({
      index,
      name: labels[index] || `Field ${index}`,
      value,
    })),
  };
}

export function parseBulkCsv(text: string): BulkDeviceRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows: BulkDeviceRow[] = [];
  for (const line of lines) {
    // Skip header line if detected
    if (/^imei/i.test(line)) continue;
    const cols = line.split(',').map((c) => c.trim());
    const imei = cols[0] || generateRandomImei();
    if (!/^\d{14,16}$/.test(imei)) continue;
    rows.push({
      id: `${imei}-${rows.length}`,
      imei,
      vehicleNo: cols[1] || `HR55AM${String(1000 + rows.length).slice(-4)}`,
      vendorId: cols[2] || 'EGAS',
      firmwareVersion: cols[3] || '1.1.11',
      latitude: cols[4] || '28.459500',
      longitude: cols[5] || '77.026600',
      operator: cols[6] || 'AIRTEL',
      enabled: true,
      packetsSent: 0,
    });
  }
  return rows;
}
