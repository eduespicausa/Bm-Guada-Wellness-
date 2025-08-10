
import React from 'react';
import type { WellnessMetricKey } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { formatMetricName } from '../lib/utils';

interface LineConfig<T> {
  dataKey: keyof T;
  color: string;
}

interface WellnessChartProps<T> {
  data: T[];
  lines: LineConfig<T>[];
  xAxisKey: keyof T;
  title: string;
}

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-2 bg-white border border-gray-300 rounded-md shadow-lg">
          <p className="font-semibold">{`Fecha: ${new Date(label).toLocaleDateString('es-ES', { timeZone: 'UTC' })}`}</p>
          {payload.map((pld: any) => (
             <p key={pld.dataKey} style={{ color: pld.stroke }}>{`${formatMetricName(pld.dataKey as WellnessMetricKey)}: ${pld.value.toFixed(1)}`}</p>
          ))}
        </div>
      );
    }
    return null;
  };

const WellnessChart = <T extends object,>({ data, lines, xAxisKey, title }: WellnessChartProps<T>) => {
  return (
    <div className="bg-white p-4 rounded-lg shadow-md h-96">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{
            top: 5,
            right: 30,
            left: 0,
            bottom: 40,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0"/>
          <XAxis 
            dataKey={xAxisKey as string} 
            tickFormatter={(tick) => new Date(tick).toLocaleDateString('es-ES', { month: 'short', day: 'numeric', timeZone: 'UTC' })}
            angle={-35}
            textAnchor="end"
            height={60}
            />
          <YAxis domain={[1, 7]} ticks={[1, 2, 3, 4, 5, 6, 7]} width={40}/>
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ bottom: 0 }}/>
          {lines.map(line => (
             <Line 
                key={line.dataKey as string}
                type="monotone" 
                dataKey={line.dataKey as string} 
                name={formatMetricName(line.dataKey as WellnessMetricKey)} 
                stroke={line.color} 
                strokeWidth={2} 
                dot={{ r: 3 }}
                activeDot={{ r: 6 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default WellnessChart;