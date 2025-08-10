
import React, { useState, useMemo } from 'react';
import { useWellnessData } from '../hooks/useWellnessData';
import LoadingSpinner from './LoadingSpinner';
import Filters from './Filters';
import type { PlayerData, WellnessEntry, Alert, WellnessMetrics, TeamAverages, WellnessMetricKey } from '../types';
import { METRICS } from '../types';
import { formatMetricName } from '../lib/utils';
import MetricCard from './MetricCard';
import WellnessChart from './WellnessChart';
import AlertsPanel from './AlertsPanel';

const chartColors: Record<WellnessMetricKey, string> = {
    generalFatigue: '#3b82f6',
    physicalTiredness: '#ef4444',
    muscleSoreness: '#f97316',
    psychologicalStress: '#8b5cf6',
};

// Separate Player View Component
const PlayerView: React.FC<{
  playerData: PlayerData;
  filteredEntries: WellnessEntry[];
  onDismissAlert: (alertId: string) => void;
}> = ({ playerData, filteredEntries, onDismissAlert }) => {
  const latestEntry = playerData.entries[playerData.entries.length - 1];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {latestEntry && METRICS.map(metric => (
          <MetricCard key={metric} label={formatMetricName(metric)} value={latestEntry[metric]} />
        ))}
      </div>
      
      {playerData.alerts.length > 0 && <AlertsPanel alerts={playerData.alerts} title={`Alertas de ${playerData.entries[0]?.player || 'Jugador'}`} onDismiss={onDismissAlert}/>}

      {latestEntry && latestEntry.painDescription !== 'Sin descripción' && (
          <div className="bg-white p-4 rounded-lg shadow-md">
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Descripción de Dolor/Lesión</h3>
              <p className="text-gray-600">{latestEntry.painDescription}</p>
          </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {METRICS.map(metric => (
            <WellnessChart<WellnessEntry>
                key={metric}
                data={filteredEntries}
                lines={[{ dataKey: metric, color: chartColors[metric] }]}
                xAxisKey="date"
                title={`Tendencia de ${formatMetricName(metric)}`}
            />
        ))}
      </div>
    </div>
  );
};


// Separate Team View Component
const TeamView: React.FC<{
  teamDailyAverages: TeamAverages[];
  allAlerts: Alert[];
  onDismissAlert: (alertId: string) => void;
}> = ({ teamDailyAverages, allAlerts, onDismissAlert }) => {
    const latestAverages = teamDailyAverages.length > 0 ? teamDailyAverages[teamDailyAverages.length - 1] : null;

    const transformedAvgData = teamDailyAverages.map(d => ({
        date: d.date,
        ...d.averages
    }));

    const chartLines = METRICS.map(metric => ({
        dataKey: metric,
        color: chartColors[metric],
    }));

    return (
        <div className="space-y-6">
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {latestAverages && METRICS.map(metric => (
                    <MetricCard key={metric} label={`Prom. ${formatMetricName(metric)}`} value={latestAverages.averages[metric]} isAverage={true} />
                ))}
            </div>
            <div className="grid grid-cols-1 gap-6">
                <WellnessChart<WellnessMetrics & {date: Date}> 
                    data={transformedAvgData}
                    lines={chartLines}
                    xAxisKey="date"
                    title="Tendencias de Promedios del Equipo"
                />
                <AlertsPanel alerts={allAlerts} title="Todas las Alertas del Equipo" onDismiss={onDismissAlert} />
            </div>
        </div>
    );
};


const Dashboard: React.FC = () => {
  const { loading, error, players, playerDataMap, allAlerts, teamDailyAverages, allEntries, refreshData, dismissAlert } = useWellnessData();
  const [view, setView] = useState<'team' | 'player'>('team');
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  // This effect sets the initial date range and updates the end date on refresh
  // if new data is available, ensuring the user sees the latest information.
  React.useEffect(() => {
    if (allEntries.length > 0) {
        const latestDateString = allEntries[allEntries.length - 1].date.toISOString().split('T')[0];
        
        if (dateRange.start === '') {
            setDateRange({
                start: allEntries[0].date.toISOString().split('T')[0],
                end: latestDateString
            });
        } else {
            const currentEndDate = new Date(`${dateRange.end}T00:00:00.000Z`);
            const latestEntryDate = new Date(`${latestDateString}T00:00:00.000Z`);

            if (latestEntryDate.getTime() > currentEndDate.getTime()) {
                setDateRange(prevRange => ({
                    ...prevRange,
                    end: latestDateString
                }));
            }
        }
    }
  }, [allEntries]);

  const filteredEntries = useMemo(() => {
    const playerData = selectedPlayer ? playerDataMap.get(selectedPlayer) : null;
    if (!playerData) return [];
    
    if (!dateRange.start || !dateRange.end) return playerData.entries;
    
    // Create UTC dates from the date strings to ensure correct, timezone-agnostic comparison.
    const startDate = new Date(`${dateRange.start}T00:00:00.000Z`);
    const endDate = new Date(`${dateRange.end}T23:59:59.999Z`);

    return playerData.entries.filter(
      (entry) => {
        const entryTime = entry.date.getTime();
        return entryTime >= startDate.getTime() && entryTime <= endDate.getTime();
      }
    );
  }, [selectedPlayer, playerDataMap, dateRange]);
  
  const filteredTeamAverages = useMemo(() => {
    if (!teamDailyAverages || teamDailyAverages.length === 0) return [];
    
    if (!dateRange.start || !dateRange.end) return teamDailyAverages;
    
    const startDate = new Date(`${dateRange.start}T00:00:00.000Z`);
    const endDate = new Date(`${dateRange.end}T23:59:59.999Z`);

    return teamDailyAverages.filter(
      (entry) => {
        const entryTime = entry.date.getTime();
        return entryTime >= startDate.getTime() && entryTime <= endDate.getTime();
      }
    );
  }, [teamDailyAverages, dateRange]);
  
  const playerData = selectedPlayer ? playerDataMap.get(selectedPlayer) : null;

  // Show main spinner only on initial load
  if (loading && allEntries.length === 0) return <LoadingSpinner />;
  
  // Show error message if data fetching fails
  if (error) return <div className="text-center p-8 text-red-500 bg-red-100 rounded-lg max-w-2xl mx-auto mt-10">{error}</div>;
  
  // This case might happen if data loads but hook hasn't run yet.
  if (!dismissAlert) return <LoadingSpinner />;

  // Show spinner if data is loaded but date range is not yet initialized
  if (allEntries.length > 0 && dateRange.start === '') return <LoadingSpinner />;


  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <Filters
        view={view}
        setView={setView}
        players={players}
        selectedPlayer={selectedPlayer}
        setSelectedPlayer={setSelectedPlayer}
        dateRange={dateRange}
        setDateRange={setDateRange}
        allEntries={allEntries}
        onRefresh={refreshData}
        isRefreshing={loading}
      />
      
      {view === 'team' && (
        <TeamView teamDailyAverages={filteredTeamAverages} allAlerts={allAlerts} onDismissAlert={dismissAlert} />
      )}

      {view === 'player' && (
        playerData ? (
          <PlayerView playerData={playerData} filteredEntries={filteredEntries} onDismissAlert={dismissAlert}/>
        ) : (
          <div className="text-center p-8 bg-white rounded-lg shadow-md">
            <h2 className="text-xl font-semibold text-gray-700">Por favor, selecciona un jugador para ver su panel.</h2>
          </div>
        )
      )}
    </div>
  );
};

export default Dashboard;
