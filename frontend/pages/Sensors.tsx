import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Radio, Activity, MapPin, Clock } from 'lucide-react';
import backend from '~backend/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import SensorChart from '../components/SensorChart';

export default function Sensors() {
  const [selectedSensor, setSelectedSensor] = useState<number | undefined>();
  const [timeRange, setTimeRange] = useState("24");

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => backend.threat.getDashboardData(),
  });

  const { data: sensorData } = useQuery({
    queryKey: ['sensorData', selectedSensor, timeRange],
    queryFn: () => backend.threat.getSensorData({
      sensor_id: selectedSensor,
      hours: parseInt(timeRange)
    }),
  });

  const sensorTypeIcons = {
    tide_gauge: '🌊',
    weather_station: '🌤️',
    water_quality: '💧'
  };

  const statusColors = {
    active: 'bg-green-100 text-green-800 border-green-200',
    inactive: 'bg-red-100 text-red-800 border-red-200',
    maintenance: 'bg-yellow-100 text-yellow-800 border-yellow-200'
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-48 bg-slate-200 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  const sensors = dashboardData?.sensors || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Sensor Network
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Monitor coastal sensors and analyze real-time environmental data
          </p>
        </div>
        <div className="flex space-x-2">
          <Select value={selectedSensor?.toString() || ""} onValueChange={(value) => setSelectedSensor(value ? parseInt(value) : undefined)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select sensor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Sensors</SelectItem>
              {sensors.map((sensor) => (
                <SelectItem key={sensor.id} value={sensor.id.toString()}>
                  {sensor.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="6">6 hours</SelectItem>
              <SelectItem value="24">24 hours</SelectItem>
              <SelectItem value="72">3 days</SelectItem>
              <SelectItem value="168">1 week</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Sensor Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sensors.map((sensor) => (
          <Card key={sensor.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center space-x-2">
                  <span className="text-2xl">
                    {sensorTypeIcons[sensor.type as keyof typeof sensorTypeIcons] || '📡'}
                  </span>
                  <span className="text-sm">{sensor.name}</span>
                </CardTitle>
                <Badge className={statusColors[sensor.status as keyof typeof statusColors]}>
                  {sensor.status.toUpperCase()}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Type:</span>
                  <br />
                  <span className="capitalize">{sensor.type.replace('_', ' ')}</span>
                </div>
                <div>
                  <span className="font-medium">ID:</span>
                  <br />
                  #{sensor.id}
                </div>
              </div>

              <div className="flex items-center space-x-2 text-sm">
                <MapPin className="h-4 w-4 text-slate-400" />
                <span>{sensor.latitude.toFixed(4)}, {sensor.longitude.toFixed(4)}</span>
              </div>

              {sensor.latest_reading && (
                <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                      Latest Reading
                    </span>
                    <Clock className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="mt-2">
                    <div className="text-lg font-bold text-blue-800 dark:text-blue-200">
                      {sensor.latest_reading.value.toFixed(2)} {sensor.latest_reading.unit}
                    </div>
                    <div className="text-xs text-blue-600 dark:text-blue-400">
                      {new Date(sensor.latest_reading.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
              )}

              {!sensor.latest_reading && (
                <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-lg text-center">
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    No recent data
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sensor Data Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Activity className="h-5 w-5" />
            <span>Sensor Data Analysis</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SensorChart sensorId={selectedSensor} hours={parseInt(timeRange)} />
        </CardContent>
      </Card>

      {/* Data Summary */}
      {sensorData && (
        <Card>
          <CardHeader>
            <CardTitle>Data Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {sensorData.summary.total_readings}
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  Total Readings
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {sensorData.summary.avg_value.toFixed(2)}
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  Average Value
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {sensorData.summary.max_value.toFixed(2)}
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  Maximum Value
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {sensorData.summary.min_value.toFixed(2)}
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  Minimum Value
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
