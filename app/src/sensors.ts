export type ReadingKey = 'pm2_5' | 'tvoc' | 'co2' | 'humidity' | 'temperature';

export interface ReadingDef {
  key: ReadingKey;
  entityId: string;
  label: string;
  unit: string;
  color: string;
  threshold: number | null;
  decimals: number;
  better: 'lower' | 'target';
  target?: number;
}

export const READINGS: Record<ReadingKey, ReadingDef> = {
  pm2_5: { key: 'pm2_5', entityId: 'sensor.aria_pm2_5', label: 'PM2.5', unit: 'µg/m³', color: '#cffe4e', threshold: 25, decimals: 0, better: 'lower' },
  tvoc: { key: 'tvoc', entityId: 'sensor.aria_tvoc', label: 'VOC', unit: 'ppb', color: '#ec5eff', threshold: 660, decimals: 0, better: 'lower' },
  co2: { key: 'co2', entityId: 'sensor.aria_co2', label: 'CO₂', unit: 'ppm', color: '#4157ff', threshold: 1000, decimals: 0, better: 'lower' },
  humidity: { key: 'humidity', entityId: 'sensor.aria_umidita', label: 'Humidity', unit: '%', color: '#a9abfe', threshold: null, decimals: 0, better: 'target', target: 45 },
  temperature: { key: 'temperature', entityId: 'sensor.aria_temperatura', label: 'Temp', unit: '°C', color: '#a9abfe', threshold: null, decimals: 0, better: 'target', target: 21 },
};

/** Exact ids the Airò board posts. Other boards share the `sensor.aria_` prefix, so no prefix matching. */
export const BOARD_ENTITY_IDS: string[] = [
  'sensor.aria_pm2_5',
  'sensor.aria_pm10',
  'sensor.aria_co2',
  'sensor.aria_temperatura',
  'sensor.aria_umidita',
  'sensor.aria_eco2',
  'sensor.aria_tvoc',
];

export const CARD_KEYS: ReadingKey[] = ['pm2_5', 'tvoc', 'co2', 'humidity'];
