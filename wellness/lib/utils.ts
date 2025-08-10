
import type { WellnessMetricKey, WellnessMetrics, WellnessEntry, Alert, PlayerData } from '../types';
import { AlertType, METRICS } from '../types';

// Color Utilities
export const getColorForValue = (value: number): string => {
  if (value >= 6) return 'bg-red-500 border-red-600';
  if (value >= 4) return 'bg-yellow-400 border-yellow-500';
  return 'bg-green-500 border-green-600';
};

export const getTextColorForValue = (value: number): string => {
  if (value >= 6) return 'text-red-600';
  if (value >= 4) return 'text-yellow-600';
  return 'text-green-700';
};

// Date Utilities
export const getStartOfWeek = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
  return new Date(d.setDate(diff));
};

export const formatDate = (date: Date): string => {
  return date.toLocaleDateString('es-ES');
};

// Analysis Utilities
// Calculates the historical average for a metric based on all entries *before* a given reference date.
export const calculateHistoricalAverage = (
  entries: WellnessEntry[],
  metric: WellnessMetricKey,
  referenceDate: Date
): number => {
  // Filter for entries strictly before the reference date
  const relevantEntries = entries.filter(
    (e) => e.date.getTime() < referenceDate.getTime()
  );

  if (relevantEntries.length === 0) return 0;

  const sum = relevantEntries.reduce((acc, curr) => acc + curr[metric], 0);
  return sum / relevantEntries.length;
};

export const detectAnomalies = (playerData: PlayerData): Alert[] => {
  const latestEntry = playerData.entries[playerData.entries.length - 1];
  if (!latestEntry) return [];

  const alerts: Alert[] = [];

  METRICS.forEach((metric) => {
    const value = latestEntry[metric];
    const avg = playerData.historicalAverages[metric];
    
    if (value >= 6) {
      alerts.push({
        id: `high-risk-${latestEntry.player}-${latestEntry.date.toISOString()}-${metric}`,
        player: latestEntry.player,
        date: latestEntry.date,
        metric,
        value,
        type: AlertType.HighRisk,
        message: `El valor de ${formatMetricName(metric)} es ${value}, que es un nivel crítico.`,
      });
    } else if (avg > 0 && value > avg + 1.35) {
      alerts.push({
        id: `deviation-${latestEntry.player}-${latestEntry.date.toISOString()}-${metric}`,
        player: latestEntry.player,
        date: latestEntry.date,
        metric,
        value,
        type: AlertType.Deviation,
        message: `El valor de ${value} para ${formatMetricName(metric)} es una desviación significativa del promedio histórico (${avg.toFixed(1)}).`,
      });
    }
  });

  return alerts;
};

export const formatMetricName = (metric: WellnessMetricKey): string => {
  const names: Record<WellnessMetricKey, string> = {
    generalFatigue: 'Fatiga General',
    physicalTiredness: 'Cansancio Físico',
    muscleSoreness: 'Dolor Muscular',
    psychologicalStress: 'Estrés Psicológico'
  };
  return names[metric] || metric;
};

export const createInitialMetrics = (): WellnessMetrics => ({
    generalFatigue: 0,
    physicalTiredness: 0,
    muscleSoreness: 0,
    psychologicalStress: 0,
});