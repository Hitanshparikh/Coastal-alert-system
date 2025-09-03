import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Waves, 
  AlertTriangle, 
  Radio, 
  Bell, 
  Activity,
  Shield,
  Route,
  MessageSquare,
  Satellite,
  Brain,
  UserPlus
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Activity },
  { name: 'Threats', href: '/threats', icon: AlertTriangle },
  { name: 'Sensors', href: '/sensors', icon: Radio },
  { name: 'Alerts', href: '/alerts', icon: Bell },
  { name: 'Evacuation', href: '/evacuation', icon: Route },
  { name: 'Community Reports', href: '/reports', icon: MessageSquare },
  { name: 'Satellite Analysis', href: '/satellite', icon: Satellite },
  { name: 'Predictions', href: '/predictions', icon: Brain },
  { name: 'Subscribe', href: '/subscribe', icon: UserPlus },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <div className="fixed inset-y-0 left-0 z-50 w-64 bg-blue-900 dark:bg-blue-950">
      <div className="flex h-16 items-center justify-center border-b border-blue-800">
        <div className="flex items-center space-x-2">
          <Shield className="h-8 w-8 text-blue-200" />
          <div className="text-white">
            <h1 className="text-lg font-bold">Coastal Alert</h1>
            <p className="text-xs text-blue-200">Threat Monitoring System</p>
          </div>
        </div>
      </div>
      
      <nav className="mt-4 px-4">
        <ul className="space-y-1">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <li key={item.name}>
                <Link
                  to={item.href}
                  className={cn(
                    "flex items-center space-x-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-blue-800 text-white"
                      : "text-blue-200 hover:bg-blue-800 hover:text-white"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="absolute bottom-4 left-4 right-4">
        <div className="rounded-lg bg-blue-800 p-3">
          <div className="flex items-center space-x-2">
            <Waves className="h-5 w-5 text-blue-200" />
            <div>
              <p className="text-xs font-medium text-white">System Status</p>
              <p className="text-xs text-blue-200">All systems operational</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
