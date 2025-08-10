
import React from 'react';
import { Alert, AlertType } from '../types';
import { formatMetricName } from '../lib/utils';

interface AlertsPanelProps {
  alerts: Alert[];
  title?: string;
  onDismiss: (alertId: string) => void;
}

const AlertIcon: React.FC<{ type: AlertType }> = ({ type }) => {
  switch (type) {
    case AlertType.HighRisk:
      return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      );
    case AlertType.MissingEntry:
      return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-purple-500" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
        </svg>
      );
    case AlertType.Deviation:
    default:
      return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
  }
};

const getAlertStyles = (type: AlertType) => {
  switch (type) {
    case AlertType.HighRisk:
      return { wrapper: 'bg-red-50 border-l-4 border-red-500', pill: '#ef4444' };
    case AlertType.Deviation:
      return { wrapper: 'bg-yellow-50 border-l-4 border-yellow-500', pill: '#f59e0b' };
    case AlertType.MissingEntry:
      return { wrapper: 'bg-purple-50 border-l-4 border-purple-500', pill: '#8b5cf6' };
    default:
      return { wrapper: 'bg-gray-50 border-l-4 border-gray-500', pill: '#6b7280' };
  }
};

const AlertsPanel: React.FC<AlertsPanelProps> = ({ alerts, title = "Alertas Recientes", onDismiss }) => {
  return (
    <div className="bg-white p-4 rounded-lg shadow-md">
      <h3 className="text-xl font-bold text-gray-800 mb-4">{title}</h3>
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {alerts.length === 0 ? (
          <p className="text-gray-500">No hay alertas para mostrar. ¡Buen trabajo, equipo!</p>
        ) : (
          alerts.map((alert) => {
            const styles = getAlertStyles(alert.type);
            return (
              <div key={alert.id} className={`p-3 rounded-lg flex items-start gap-4 relative ${styles.wrapper}`}>
                <button
                  onClick={() => onDismiss(alert.id)}
                  aria-label="Descartar alerta"
                  className="absolute top-1 right-1 p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-full"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <div className="flex-shrink-0 pt-0.5">
                  <AlertIcon type={alert.type} />
                </div>
                <div>
                  <p className="font-semibold text-gray-900 pr-4">
                    {alert.player}
                    {alert.metric && ` - ${formatMetricName(alert.metric)}`}
                    <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: styles.pill }}>
                      {alert.type}
                    </span>
                  </p>
                  <p className="text-sm text-gray-600">{alert.message}</p>
                  <p className="text-xs text-gray-400 mt-1">{new Date(alert.date).toLocaleDateString('es-ES', { timeZone: 'UTC' })}</p>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  );
};

export default AlertsPanel;