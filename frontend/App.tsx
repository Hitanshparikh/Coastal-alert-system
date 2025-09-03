import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import Dashboard from './pages/Dashboard';
import Threats from './pages/Threats';
import Sensors from './pages/Sensors';
import Alerts from './pages/Alerts';
import EvacuationPlanning from './pages/EvacuationPlanning';
import CommunityReports from './pages/CommunityReports';
import SatelliteAnalysis from './pages/SatelliteAnalysis';
import Predictions from './pages/Predictions';
import Subscribe from './pages/Subscribe';
import Sidebar from './components/Sidebar';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchInterval: 30000, // Refetch every 30 seconds for real-time updates
      staleTime: 10000,
    },
  },
});

function AppInner() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <Router>
        <div className="flex">
          <Sidebar />
          <main className="flex-1 ml-64">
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
