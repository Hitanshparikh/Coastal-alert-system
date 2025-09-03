import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell, Send, Clock, AlertTriangle } from 'lucide-react';
import backend from '~backend/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function Alerts() {
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => backend.threat.getDashboardData(),
  });

  const alertTypeColors = {
    warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    watch: 'bg-blue-100 text-blue-800 border-blue-200',
    emergency: 'bg-red-100 text-red-800 border-red-200'
  };

  const alertTypeIcons = {
    warning: '⚠️',
    watch: '👁️',
    emergency: '🚨'
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-32 bg-slate-200 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  const alerts = dashboardData?.recent_alerts || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Alert Management
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Track and manage emergency alerts sent to authorities and communities
          </p>
        </div>
      </div>

      {/* Alert Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Alerts</CardTitle>
            <Bell className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{alerts.length}</div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              All time
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alerts Today</CardTitle>
            <Clock className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {alerts.filter(alert => 
                new Date(alert.sent_at).toDateString() === new Date().toDateString()
              ).length}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Last 24 hours
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Emergency Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {alerts.filter(alert => alert.alert_type === 'emergency').length}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Critical level
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alert List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Send className="h-5 w-5" />
            <span>Recent Alerts</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {alerts.length === 0 ? (
            <div className="text-center py-12">
              <Bell className="h-12 w-12 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
                No Alerts Sent
              </h3>
              <p className="text-slate-600 dark:text-slate-400">
                No emergency alerts have been sent yet. The system will automatically generate alerts when threats are detected.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {alerts.map((alert) => (
                <div key={alert.id} className="border rounded-lg p-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="text-xl">
                          {alertTypeIcons[alert.alert_type as keyof typeof alertTypeIcons]}
                        </span>
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                          {alert.title}
                        </h3>
                        <Badge className={alertTypeColors[alert.alert_type as keyof typeof alertTypeColors]}>
                          {alert.alert_type.toUpperCase()}
                        </Badge>
                      </div>
                      
                      <p className="text-slate-700 dark:text-slate-300 mb-3">
                        {alert.message}
                      </p>
                      
                      <div className="flex items-center space-x-4 text-sm text-slate-600 dark:text-slate-400">
                        <div className="flex items-center space-x-1">
                          <Clock className="h-4 w-4" />
                          <span>{new Date(alert.sent_at).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Send className="h-4 w-4" />
                          <span>Alert #{alert.id}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Alert Types Guide */}
      <Card>
        <CardHeader>
          <CardTitle>Alert Types Reference</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-3 p-3 border rounded-lg">
              <span className="text-2xl">👁️</span>
              <div>
                <h4 className="font-medium text-blue-900 dark:text-blue-100">Watch</h4>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  Monitor conditions that may develop into threats
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3 p-3 border rounded-lg">
              <span className="text-2xl">⚠️</span>
              <div>
                <h4 className="font-medium text-yellow-900 dark:text-yellow-100">Warning</h4>
                <p className="text-sm text-yellow-700 dark:text-yellow-300">
                  Potentially hazardous conditions detected
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3 p-3 border rounded-lg">
              <span className="text-2xl">🚨</span>
              <div>
                <h4 className="font-medium text-red-900 dark:text-red-100">Emergency</h4>
                <p className="text-sm text-red-700 dark:text-red-300">
                  Immediate threat requiring urgent action
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
