
import React from 'react';
import { getColorForValue } from '../lib/utils';

interface MetricCardProps {
  label: string;
  value: number;
  isAverage?: boolean;
}

const MetricCard: React.FC<MetricCardProps> = ({ label, value, isAverage = false }) => {
  const colorClass = getColorForValue(value);
  const displayValue = isAverage ? value.toFixed(1) : Math.round(value);

  return (
    <div className={`p-4 rounded-lg shadow-md border-b-4 ${colorClass}`}>
      <div className="flex items-center justify-between">
        <p className="text-lg font-semibold text-white">{label}</p>
        <p className="text-4xl font-bold text-white">{displayValue}</p>
      </div>
    </div>
  );
};

export default MetricCard;
