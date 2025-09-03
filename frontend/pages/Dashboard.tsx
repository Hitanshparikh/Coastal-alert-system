import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Activity, 
  AlertTriangle, 
  Radio, 
  TrendingUp,
  MapPin,
  Waves,
  Thermometer,
  Wind
} from 'lucide-react';
import backend from '~backend/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import ThreatMap from '../components/ThreatMap';
import SensorChart from '../components/SensorChart';
import AlertsPanel from '../components/AlertsPanel';

export default function Dashboard() {
  const { toast } = useToast();
  
  const { data: dashboardData, isLoading, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => backend.threat.getDashboardData(),
  });

  const simulateDataMutation = async () => {
    try {
      await backend.threat.simulateData();
      toast({
        title: "Success",
        description: "Simulation data generated successfully",
      });
      refetch();
    } catch (error) {
      console.error('Simulation failed:', error);
      toast({
        title: "Error",
        description: "Failed to generate simulation data",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-slate-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const stats = dashboardData?.statistics;
  const severityColors = {
    low: 'bg-green-100 text-green-800 border-green-200',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    high: 'bg-orange-100 text-orange-800 border-orange-200',
    critical: 'bg-red-100 text-red-800 border-red-200'
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Coastal Threat Monitoring
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Real-time monitoring and early warning system for coastal threats
          </p>
        </div>
        <Button onClick={simulateDataMutation} variant="outline">
          Generate Simulation Data
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Sensors</CardTitle>
            <Radio className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.total_sensors || 0}</div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Monitoring coastal conditions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Threats</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.active_threats || 0}</div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Requiring attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alerts Today</CardTitle>
            <Activity className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.alerts_today || 0}</div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Notifications sent
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Sea Level</CardTitle>
            <Waves className="h-4 w-4 text-cyan-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.avg_sea_level ? `${stats.avg_sea_level.toFixed(2)}m` : 'N/A'}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Last 24 hours
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Threat Map */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <MapPin className="h-5 w-5" />
              <span>Threat Map</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ThreatMap 
              threats={dashboardData?.active_threats || []} 
              sensors={dashboardData?.sensors || []}
            />
          </CardContent>
        </Card>

        {/* Recent Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="h-5 w-5" />
              <span>Recent Alerts</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <AlertsPanel alerts={dashboardData?.recent_alerts || []} />
          </CardContent>
        </Card>
      </div>

      {/* Active Threats and Sensor Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Threats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5" />
              <span>Active Threats</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {dashboardData?.active_threats?.length === 0 ? (
              <p className="text-slate-500 dark:text-slate-400 text-center py-8">
                No active threats detected
              </p>
            ) : (
              dashboardData?.active_threats?.map((threat) => (
                <div key={threat.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <Badge className={severityColors[threat.severity as keyof typeof severityColors]}>
                        {threat.severity.toUpperCase()}
                      </Badge>
                      <span className="font-medium capitalize">
                        {threat.type.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      {threat.description}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-500">
                      Confidence: {Math.round(threat.confidence_score * 100)}%
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Sensor Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Radio className="h-5 w-5" />
              <span>Sensor Status</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {dashboardData?.sensors?.map((sensor) => (
              <div key={sensor.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${
                      sensor.status === 'active' ? 'bg-green-500' : 'bg-red-500'
                    }`}></div>
                    <span className="font-medium">{sensor.name}</span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Type: {sensor.type.replace('_', ' ')}
                  </p>
                  {sensor.latest_reading && (
                    <p className="text-xs text-slate-500 dark:text-slate-500">
                      Latest: {sensor.latest_reading.value} {sensor.latest_reading.unit}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Sensor Data Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="h-5 w-5" />
            <span>Sensor Data Trends</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SensorChart />
        </CardContent>
      </Card>
    </div>
  );
}
