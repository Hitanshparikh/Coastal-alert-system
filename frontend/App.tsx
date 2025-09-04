import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { useWebSocket } from './hooks/useWebSocket';
import { usePWA } from './hooks/usePWA';
import Dashboard from './pages/Dashboard';
import Threats from './pages/Threats';
import Sensors from './pages/Sensors';
import Alerts from './pages/Alerts';
import EvacuationPlanning from './pages/EvacuationPlanning';
import CommunityReports from './pages/CommunityReports';
import SatelliteAnalysis from './pages/SatelliteAnalysis';
import Predictions from './pages/Predictions';
import Subscribe from './pages/Subscribe';
import Analytics from './pages/Analytics';
import TestAlerts from './pages/TestAlerts';
import CustomAlerts from './pages/CustomAlerts';
import Sidebar from './components/Sidebar';
import './pwa.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchInterval: 30000,
      staleTime: 10000,
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
  },
});

function AppInner() {
  useWebSocket();
  usePWA();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-blue-950">
      <Router>
        <div className="flex">
          <Sidebar />
          <main className="flex-1 lg:ml-64 transition-all duration-300">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/threats" element={<Threats />} />
              <Route path="/sensors" element={<Sensors />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/evacuation" element={<EvacuationPlanning />} />
              <Route path="/reports" element={<CommunityReports />} />
              <Route path="/satellite" element={<SatelliteAnalysis />} />
              <Route path="/predictions" element={<Predictions />} />
              <Route path="/subscribe" element={<Subscribe />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/test-alerts" element={<TestAlerts />} />
              <Route path="/custom-alerts" element={<CustomAlerts />} />
            </Routes>
          </main>
        </div>
      </Router>
      <Toaster />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppInner />
    </QueryClientProvider>
  );
}
