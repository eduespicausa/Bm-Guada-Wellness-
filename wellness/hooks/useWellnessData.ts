
import { useState, useEffect, useMemo, useCallback } from 'react';
import type { WellnessEntry, Alert, PlayerData, TeamAverages, WellnessMetricKey, WellnessMetrics } from '../types';
import { METRICS, AlertType } from '../types';
import { fetchWellnessData } from '../services/dataService';
import { calculateHistoricalAverage, detectAnomalies, createInitialMetrics } from '../lib/utils';

const DISMISSED_ALERTS_STORAGE_KEY = 'wellnessTracker_dismissedAlerts';

export const useWellnessData = () => {
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [allEntries, setAllEntries] = useState<WellnessEntry[]>([]);
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set());

  // Load dismissed alerts from localStorage on initial mount
  useEffect(() => {
    try {
      const storedDismissed = localStorage.getItem(DISMISSED_ALERTS_STORAGE_KEY);
      if (storedDismissed) {
        setDismissedAlerts(new Set(JSON.parse(storedDismissed)));
      }
    } catch (e) {
      console.error("Failed to load dismissed alerts from localStorage", e);
    }
  }, []);

  // Persist dismissed alerts to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(DISMISSED_ALERTS_STORAGE_KEY, JSON.stringify(Array.from(dismissedAlerts)));
    } catch (e) {
      console.error("Failed to save dismissed alerts to localStorage", e);
    }
  }, [dismissedAlerts]);

  const dismissAlert = (alertId: string) => {
    setDismissedAlerts(prev => new Set(prev).add(alertId));
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null); // Clear previous errors on a new fetch
      const data = await fetchWellnessData();
      setAllEntries(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar los datos de bienestar. Por favor, comprueba la conexión e inténtalo de nuevo.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const processedData = useMemo(() => {
    if (allEntries.length === 0) {
      return {
        players: [],
        playerDataMap: new Map<string, PlayerData>(),
        allAlerts: [],
        teamDailyAverages: [],
      };
    }

    const players = [...new Set(allEntries.map((e) => e.player))].sort();
    const playerDataMap = new Map<string, PlayerData>();
    let allAlerts: Alert[] = [];

    for (const player of players) {
      const playerEntries = allEntries.filter((e) => e.player === player);
      const latestEntry = playerEntries[playerEntries.length - 1];

      const historicalAverages = createInitialMetrics();
      if (latestEntry) {
          METRICS.forEach((metric) => {
              historicalAverages[metric] = calculateHistoricalAverage(playerEntries, metric, latestEntry.date);
          });
      }
      
      const playerData: PlayerData = {
        entries: playerEntries,
        historicalAverages,
        alerts: [],
      };
      
      playerData.alerts = detectAnomalies(playerData);
      allAlerts = [...allAlerts, ...playerData.alerts];
      playerDataMap.set(player, playerData);
    }

    // --- Generate Missing Entry Alerts ---
    const activeDates = [...new Set(allEntries.map(e => e.date.toISOString().split('T')[0]))];

    for (const dateString of activeDates) {
      const checkDate = new Date(dateString); // This is a UTC date
      for (const player of players) {
        const hasEntry = allEntries.some(
          e => e.player === player && e.date.toISOString().split('T')[0] === dateString
        );

        if (!hasEntry) {
          const missingAlert: Alert = {
            id: `missing-entry-${player}-${dateString}`,
            player,
            date: checkDate,
            type: AlertType.MissingEntry,
            message: 'El jugador no ha enviado los datos correspondientes a esta fecha.',
          };
          allAlerts.push(missingAlert);
          
          const pData = playerDataMap.get(player);
          if (pData) {
            pData.alerts.push(missingAlert);
          }
        }
      }
    }
    
    // Filter out dismissed alerts
    const finalAlerts = allAlerts.filter(a => !dismissedAlerts.has(a.id));

    // Sort all alerts by date for consistent display
    finalAlerts.sort((a, b) => b.date.getTime() - a.date.getTime());
    for (const pData of playerDataMap.values()) {
        pData.alerts = pData.alerts.filter(a => !dismissedAlerts.has(a.id)).sort((a, b) => b.date.getTime() - a.date.getTime());
    }
    
    // Calculate Team Daily Averages
    const dailyAveragesMap = new Map<string, { totals: WellnessMetrics, count: number }>();
    allEntries.forEach(entry => {
        const dateString = entry.date.toISOString().split('T')[0];
        if (!dailyAveragesMap.has(dateString)) {
            dailyAveragesMap.set(dateString, { totals: createInitialMetrics(), count: 0 });
        }
        const dayData = dailyAveragesMap.get(dateString)!;
        METRICS.forEach(metric => {
            dayData.totals[metric] += entry[metric];
        });
        dayData.count++;
    });

    const teamDailyAverages: TeamAverages[] = Array.from(dailyAveragesMap.entries()).map(([dateString, data]) => {
        const averages = createInitialMetrics();
        METRICS.forEach(metric => {
            averages[metric] = data.totals[metric] / data.count;
        });
        return {
            date: new Date(dateString), // UTC date
            averages,
            count: data.count,
        };
    }).sort((a,b) => a.date.getTime() - b.date.getTime());

    return { players, playerDataMap, allAlerts: finalAlerts, teamDailyAverages, dismissAlert };
  }, [allEntries, dismissedAlerts]);

  return { loading, error, allEntries, ...processedData, refreshData: loadData, dismissAlert };
};