import React, { useState } from 'react';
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
  UserPlus,
  BarChart3,
  TestTube,
  Send,
  Wifi,
  WifiOff
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useWebSocket } from '../hooks/useWebSocket';
import { usePWA } from '../hooks/usePWA';
import MobileNav from './MobileNav';
import { Button } from '@/components/ui/button';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Activity },
  { name: 'Threats', href: '/threats', icon: AlertTriangle },
  { name: 'Sensors', href: '/sensors', icon: Radio },
  { name: 'Alerts', href: '/alerts', icon: Bell },
  { name: 'Evacuation', href: '/evacuation', icon: Route },
  { name: 'Reports', href: '/reports', icon: MessageSquare },
  { name: 'Satellite', href: '/satellite', icon: Satellite },
  { name: 'Predictions', href: '/predictions', icon: Brain },
  { name: 'Analytics', href: '/analytics', icon: BarChart3 },
  { name: 'Test Alerts', href: '/test-alerts', icon: TestTube },
  { name: 'Custom Alerts', href: '/custom-alerts', icon: Send },
  { name: 'Subscribe', href: '/subscribe', icon: UserPlus },
];

export default function Sidebar() {
  const location = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { isConnected, connectionStatus } = useWebSocket();
  const { isInstallable, isOnline, installApp } = usePWA();

  const toggleMobile = () => setIsMobileOpen(!isMobileOpen);

  return (
    <>
      <MobileNav isOpen={isMobileOpen} onToggle={toggleMobile} />
      
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out lg:translate-x-0",
        "premium-gradient-blue",
        isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex h-16 items-center justify-center border-b border-blue-800/30 px-4">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <Shield className="h-8 w-8 text-blue-200" />
                <div className={cn(
                  "absolute -top-1 -right-1 w-3 h-3 rounded-full",
                  isConnected ? "bg-green-400" : "bg-red-400"
                )} />
              </div>
              <div className="text-white">
                <h1 className="text-lg font-bold">Coastal Alert</h1>
                <p className="text-xs text-blue-200">Threat Monitoring</p>
              </div>
            </div>
          </div>
          
          {/* Navigation */}
          <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setIsMobileOpen(false)}
                  className={cn(
                    "group flex items-center space-x-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-white/20 text-white shadow-lg backdrop-blur-sm"
                      : "text-blue-200 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <item.icon className={cn(
                    "h-4 w-4 transition-transform duration-200",
                    isActive && "scale-110"
                  )} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Status and Actions */}
          <div className="border-t border-blue-800/30 p-4 space-y-3">
            {/* Connection Status */}
            <div className="flex items-center justify-between text-xs">
              <span className="text-blue-200">Connection</span>
              <div className="flex items-center space-x-1">
                {isConnected ? (
                  <Wifi className="h-3 w-3 text-green-400" />
                ) : (
                  <WifiOff className="h-3 w-3 text-red-400" />
                )}
                <span className={cn(
                  "capitalize",
                  isConnected ? "text-green-400" : "text-red-400"
                )}>
                  {connectionStatus}
                </span>
              </div>
            </div>

            {/* Online Status */}
            <div className="flex items-center justify-between text-xs">
              <span className="text-blue-200">Status</span>
              <div className="flex items-center space-x-1">
                <div className={cn(
                  "w-2 h-2 rounded-full",
                  isOnline ? "bg-green-400" : "bg-red-400"
                )} />
                <span className={cn(
                  isOnline ? "text-green-400" : "text-red-400"
                )}>
                  {isOnline ? "Online" : "Offline"}
                </span>
              </div>
            </div>

            {/* PWA Install */}
            {isInstallable && (
              <Button
                onClick={installApp}
                size="sm"
                variant="outline"
                className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                Install App
              </Button>
            )}

            {/* System Status */}
            <div className="glass-effect rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-2">
                <Waves className="h-4 w-4 text-blue-200" />
                <span className="text-xs font-medium text-white">System Status</span>
              </div>
              <div className="space-y-1 text-xs text-blue-200">
                <div className="flex justify-between">
                  <span>Sensors</span>
                  <span className="text-green-400">Operational</span>
                </div>
                <div className="flex justify-between">
                  <span>Alerts</span>
                  <span className="text-green-400">Active</span>
                </div>
                <div className="flex justify-between">
                  <span>WebSocket</span>
                  <span className={isConnected ? "text-green-400" : "text-red-400"}>
                    {isConnected ? "Connected" : "Disconnected"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
