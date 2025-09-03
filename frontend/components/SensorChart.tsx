import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import backend from '~backend/client';
import { Loader2 } from 'lucide-react';

interface SensorChartProps {
  sensorId?: number;
  hours?: number;
}

export default function SensorChart({ sensorId, hours = 24 }: SensorChartProps) {
  const { data: sensorData, isLoading } = useQuery({
    queryKey: ['sensorData', sensorId, hours],
    queryFn: () => backend.threat.getSensorData({
      sensor_id: sensorId,
      hours: hours
    }),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!sensorData || sensorData.readings.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500 dark:text-slate-400">
        No sensor data available for the selected time range
      </div>
    );
  }

  // Group readings by type and format for chart
  const readingsByType = sensorData.readings.reduce((acc, reading) => {
    if (!acc[reading.reading_type]) {
      acc[reading.reading_type] = [];
    }
    acc[reading.reading_type].push({
      timestamp: new Date(reading.timestamp).toLocaleTimeString(),
      value: reading.value,
      fullTimestamp: reading.timestamp
    });
    return acc;
  }, {} as Record<string, Array<{ timestamp: string; value: number; fullTimestamp: string }>>);

  // Create unified dataset for the chart
  const allTimestamps = [...new Set(sensorData.readings.map(r => r.timestamp))]
    .sort()
    .slice(-50); // Show last 50 data points

  const chartData = allTimestamps.map(timestamp => {
    const point: any = {
      timestamp: new Date(timestamp).toLocaleTimeString(),
      fullTimestamp: timestamp
    };
    
    Object.keys(readingsByType).forEach(type => {
      const reading = readingsByType[type].find(r => r.fullTimestamp === timestamp);
      if (reading) {
        point[type] = reading.value;
      }
    });
    
    return point;
  });

  const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6'];

  return (
    <div className="space-y-4">
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
            <XAxis 
              dataKey="timestamp" 
              className="text-xs"
              tick={{ fontSize: 10 }}
            />
            <YAxis className="text-xs" tick={{ fontSize: 10 }} />
            <Tooltip 
              labelStyle={{ color: '#1e293b' }}
              contentStyle={{ 
                backgroundColor: 'white', 
                border: '1px solid #e2e8f0',
                borderRadius: '6px'
              }}
            />
            <Legend />
            {Object.keys(readingsByType).map((type, index) => (
              <Line
                key={type}
                type="monotone"
                dataKey={type}
                stroke={colors[index % colors.length]}
                strokeWidth={2}
                dot={{ r: 3 }}
                name={type.replace('_', ' ').toUpperCase()}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Reading types legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        {Object.keys(readingsByType).map((type, index) => {
          const latestReading = readingsByType[type][readingsByType[type].length - 1];
          const unit = sensorData.readings.find(r => r.reading_type === type)?.unit || '';
          
          return (
            <div key={type} className="flex items-center space-x-2">
              <div 
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: colors[index % colors.length] }}
              ></div>
              <span className="font-medium">
                {type.replace('_', ' ').toUpperCase()}:
              </span>
              <span className="text-slate-600 dark:text-slate-400">
                {latestReading?.value.toFixed(2)} {unit}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
