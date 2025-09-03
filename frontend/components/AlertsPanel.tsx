import React from 'react';
import { Bell, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface Alert {
  id: number;
  title: string;
  message: string;
  alert_type: string;
  sent_at: string;
}

interface AlertsPanelProps {
  alerts: Alert[];
}

export default function AlertsPanel({ alerts }: AlertsPanelProps) {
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

  if (alerts.length === 0) {
    return (
      <div className="text-center py-8">
        <Bell className="h-8 w-8 text-slate-400 mx-auto mb-2" />
        <p className="text-sm text-slate-500 dark:text-slate-400">
          No recent alerts
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 max-h-80 overflow-y-auto">
      {alerts.slice(0, 5).map((alert) => (
        <div key={alert.id} className="border rounded-lg p-3 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center space-x-2">
              <span className="text-sm">
                {alertTypeIcons[alert.alert_type as keyof typeof alertTypeIcons]}
              </span>
              <Badge className={alertTypeColors[alert.alert_type as keyof typeof alertTypeColors]}>
                {alert.alert_type.toUpperCase()}
              </Badge>
            </div>
            <div className="flex items-center space-x-1 text-xs text-slate-500 dark:text-slate-400">
              <Clock className="h-3 w-3" />
              <span>{new Date(alert.sent_at).toLocaleTimeString()}</span>
            </div>
          </div>
          
          <h4 className="font-medium text-sm text-slate-900 dark:text-white mb-1">
            {alert.title}
          </h4>
          
          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
            {alert.message}
          </p>
        </div>
      ))}
      
      {alerts.length > 5 && (
        <div className="text-center pt-2 border-t">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            +{alerts.length - 5} more alerts
          </span>
        </div>
      )}
    </div>
  );
}
