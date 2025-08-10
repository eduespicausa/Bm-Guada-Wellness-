
import React from 'react';
import type { WellnessEntry } from '../types';

interface FiltersProps {
  view: 'team' | 'player';
  setView: (view: 'team' | 'player') => void;
  players: string[];
  selectedPlayer: string | null;
  setSelectedPlayer: (player: string | null) => void;
  dateRange: { start: string; end: string };
  setDateRange: (range: { start: string; end: string }) => void;
  allEntries: WellnessEntry[];
  onRefresh: () => void;
  isRefreshing: boolean;
}

const Filters: React.FC<FiltersProps> = ({
  view,
  setView,
  players,
  selectedPlayer,
  setSelectedPlayer,
  dateRange,
  setDateRange,
  allEntries,
  onRefresh,
  isRefreshing,
}) => {
  const handlePlayerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedPlayer(e.target.value || null);
    if(e.target.value) {
        setView('player');
    }
  };

  const minDate = allEntries.length > 0 ? allEntries[0].date.toISOString().split('T')[0] : '';
  const maxDate = allEntries.length > 0 ? allEntries[allEntries.length-1].date.toISOString().split('T')[0] : '';


  return (
    <div className="bg-white p-4 rounded-lg shadow-sm mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-4">
        {/* View Toggle */}
        <div className="flex items-center">
          <span className="mr-3 font-medium text-gray-700">Vista:</span>
          <div className="flex rounded-md shadow-sm">
            <button
              onClick={() => setView('team')}
              className={`px-4 py-2 text-sm font-medium rounded-l-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                view === 'team'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Equipo
            </button>
            <button
              onClick={() => setView('player')}
              className={`px-4 py-2 text-sm font-medium rounded-r-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                view === 'player'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Jugador
            </button>
          </div>
        </div>

        {/* Player Select */}
        <div className="flex items-center">
          <label htmlFor="player-select" className="mr-3 font-medium text-gray-700">
            Jugador:
          </label>
          <select
            id="player-select"
            value={selectedPlayer || ''}
            onChange={handlePlayerChange}
            className="block w-48 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
          >
            <option value="">-- Selecciona un Jugador --</option>
            {players.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {/* Date Range */}
        <div className="flex items-center gap-2">
          <label className="font-medium text-gray-700">Desde:</label>
          <input
            type="date"
            value={dateRange.start}
            min={minDate}
            max={dateRange.end}
            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
            className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
          />
          <label className="font-medium text-gray-700">Hasta:</label>
          <input
            type="date"
            value={dateRange.end}
            min={dateRange.start}
            max={maxDate}
            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
            className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
          />
        </div>
      </div>
      
      {/* Refresh Button */}
      <div className="flex items-center">
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-400 disabled:cursor-not-allowed"
        >
          {isRefreshing ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Actualizando...
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                 <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 110 2H4a1 1 0 01-1-1V4a1 1 0 011-1zm12 10a1 1 0 01-1 1v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 111.885-.666A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h4a1 1 0 011 1v4a1 1 0 01-1 1z" clipRule="evenodd" />
              </svg>
              Actualizar Datos
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default Filters;