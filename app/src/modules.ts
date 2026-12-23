// The three sensors on esp32-aria. Specs are datasheet values; usage figures are mock.
export type ModuleId = 'pms5003' | 'scd41' | 'sgp30';

export interface Module {
  id: ModuleId;
  name: string;
  model: string;
  maker: string;
  spec: string;
  color: string;
  /** Mock: share of life left (0–1) and the label for it. */
  lifeLeft: number;
  lifeLabel: string;
  yearsLeft: string;
  /** Entity whose freshness is shown as "Last reading". */
  entity: 'pm2_5' | 'co2' | 'tvoc';
  general: [string, string][];
  measurement: [string, string][];
  power: [string, string][];
  conditions: [string, string][];
  usage: { running: string; nextCleaning: string; recalibration: string };
}

export const MODULES: Module[] = [
  {
    id: 'pms5003',
    name: 'Particle module',
    model: 'PMS5003',
    maker: 'Plantower',
    spec: 'PMS5003 · PM1.0, PM2.5, PM10',
    color: 'var(--lime)',
    lifeLeft: 0.85,
    lifeLabel: '7 Y',
    yearsLeft: '7',
    entity: 'pm2_5',
    general: [
      ['NAME', 'PARTICULATE SENSOR'],
      ['MODEL', 'PMS5003'],
      ['MANUFACTURER', 'PLANTOWER'],
      ['TECHNOLOGY', 'LASER SCATTERING'],
      ['CONNECTION', 'UART · 9600 BAUD'],
    ],
    measurement: [
      ['PARAMETERS', 'PM1.0, PM2.5, PM10, COUNT'],
      ['PARTICLE SIZE', '0.3–10 µm'],
      ['RANGE', '0–500 µg/m³'],
      ['RESOLUTION', '1 µg/m³'],
      ['ACCURACY', '±10 µg/m³ · ±10%'],
      ['RESPONSE TIME', '≤ 10 s'],
    ],
    power: [
      ['VOLTAGE', '5 V'],
      ['ACTIVE CURRENT', '≤ 100 mA'],
      ['STANDBY CURRENT', '≤ 200 µA'],
    ],
    conditions: [
      ['TEMPERATURE', '−10 / +60 °C'],
      ['HUMIDITY', '0–99%'],
      ['LIFESPAN', '≥ 3 y (MTTF)'],
    ],
    usage: { running: '248 h', nextCleaning: 'in 4 m', recalibration: 'Not necessary' },
  },
  {
    id: 'scd41',
    name: 'CO₂ module',
    model: 'SCD41',
    maker: 'Sensirion',
    spec: 'SCD41 · CO₂, temp, RH',
    color: 'var(--blue)',
    lifeLeft: 0.9,
    lifeLabel: '9 Y',
    yearsLeft: '9',
    entity: 'co2',
    general: [
      ['NAME', 'CO₂ SENSOR'],
      ['MODEL', 'SCD41'],
      ['MANUFACTURER', 'SENSIRION'],
      ['TECHNOLOGY', 'PHOTOACOUSTIC NDIR'],
      ['CONNECTION', 'I²C · 0x62'],
    ],
    measurement: [
      ['PARAMETERS', 'CO₂, TEMP, RH'],
      ['RANGE', '400–5000 ppm'],
      ['ACCURACY', '±(50 ppm + 2.5%) up to 1000 ppm'],
      ['RESPONSE TIME', '60 s'],
    ],
    power: [
      ['VOLTAGE', '2.4–5.5 V'],
      ['AVERAGE CURRENT', '15 mA'],
      ['IDLE CURRENT', '0.2 mA'],
    ],
    conditions: [
      ['TEMPERATURE', '−10 / +60 °C'],
      ['HUMIDITY', '0–95%'],
      ['LIFESPAN', '> 10 y'],
    ],
    usage: { running: '248 h', nextCleaning: '—', recalibration: 'In 3 weeks' },
  },
  {
    id: 'sgp30',
    name: 'Gas module',
    model: 'SGP30',
    maker: 'Sensirion',
    spec: 'SGP30 · TVOC, eCO₂',
    color: 'var(--pink)',
    lifeLeft: 0.8,
    lifeLabel: '8 Y',
    yearsLeft: '8',
    entity: 'tvoc',
    general: [
      ['NAME', 'GAS SENSOR'],
      ['MODEL', 'SGP30'],
      ['MANUFACTURER', 'SENSIRION'],
      ['TECHNOLOGY', 'METAL OXIDE (MOX)'],
      ['CONNECTION', 'I²C · 0x58'],
    ],
    measurement: [
      ['PARAMETERS', 'TVOC, eCO₂'],
      ['RANGE TVOC', '0–60000 ppb'],
      ['RANGE eCO₂', '400–60000 ppm'],
      ['RESOLUTION', '1 ppb · 1 ppm'],
      ['ACCURACY', '±15%'],
      ['SAMPLING', '1 s'],
    ],
    power: [
      ['VOLTAGE', '1.8 V (3.3 V board)'],
      ['ACTIVE CURRENT', '48 mA'],
      ['SLEEP CURRENT', '2 µA'],
    ],
    conditions: [
      ['TEMPERATURE', '−40 / +85 °C'],
      ['HUMIDITY', '10–95%'],
      ['LIFESPAN', '> 10 y'],
    ],
    usage: { running: '248 h', nextCleaning: '—', recalibration: 'Not necessary' },
  },
];

export const moduleById = (id: string) => MODULES.find((m) => m.id === id);
