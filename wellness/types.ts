
export interface RawWellnessDataRow {
  'Marca temporal': string;
  'Nombre': string;
  'Fecha de hoy': string;
  'Fatiga general (carga, agujetas...)': string;
  'Cansancio (calidad del sueño)': string;
  'Dolor (molestias/lesiones)': string;
  'Si hay dolor por molestias o lesiones, ¿De que zona / articulación / musculatura se trata?': string;
  'Estrés Psicológico (Por cualquier motivo, deportivos, personales, medioambientales, etc)': string;
}

export const METRICS = [
  'generalFatigue',
  'physicalTiredness',
  'muscleSoreness',
  'psychologicalStress',
] as const;

export type WellnessMetricKey = typeof METRICS[number];

export type WellnessMetrics = {
  [key in WellnessMetricKey]: number;
};

export interface WellnessEntry extends WellnessMetrics {
  player: string;
  date: Date;
  painDescription: string;
}

export enum AlertType {
  HighRisk = 'Riesgo Alto',
  Deviation = 'Desviación',
  MissingEntry = 'Falta de Datos',
}

export interface Alert {
  id: string; // Unique identifier for dismissing
  player: string;
  date: Date;
  type: AlertType;
  message: string;
  // Metric and value are optional because they don't apply to all alert types (e.g., MissingEntry)
  metric?: WellnessMetricKey;
  value?: number;
}

export interface PlayerData {
  entries: WellnessEntry[];
  historicalAverages: WellnessMetrics;
  alerts: Alert[];
}

export interface TeamAverages {
  date: Date;
  averages: WellnessMetrics;
  count: number;
}