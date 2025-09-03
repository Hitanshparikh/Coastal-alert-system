import React from 'react';
import { MapPin, AlertTriangle, Radio } from 'lucide-react';

interface Threat {
  id: number;
  type: string;
  severity: string;
  latitude: number;
  longitude: number;
  radius_km: number;
  description: string;
}

interface Sensor {
  id: number;
  name: string;
  type: string;
  latitude: number;
  longitude: number;
  status: string;
}

interface ThreatMapProps {
  threats: Threat[];
  sensors: Sensor[];
}

export default function ThreatMap({ threats, sensors }: ThreatMapProps) {
  // For this demo, we'll create a simple 2D representation
  // In a real implementation, you'd use a mapping library like Mapbox or Google Maps
  
  const severityColors = {
    low: '#10b981',
    medium: '#f59e0b',
    high: '#ef4444',
    critical: '#dc2626'
  };

  const threatIcons = {
    storm_surge: '🌊',
    algal_bloom: '🦠',
    erosion: '🏔️',
    pollution: '☣️'
  };

  return (
    <div className="relative w-full h-96 bg-blue-50 dark:bg-blue-900/20 rounded-lg overflow-hidden">
      {/* Map Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900/30 dark:to-blue-800/30">
        {/* Coastline representation */}
        <svg className="absolute inset-0 w-full h-full">
          <path
            d="M 0 200 Q 100 180 200 190 T 400 200 T 600 210 T 800 200"
            stroke="#1e40af"
            strokeWidth="3"
            fill="none"
            className="opacity-60"
          />
        </svg>
      </div>

      {/* Legend */}
      <div className="absolute top-4 right-4 bg-white dark:bg-slate-800 p-3 rounded-lg shadow-lg">
        <h4 className="text-sm font-medium mb-2">Legend</h4>
        <div className="space-y-1 text-xs">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-3 w-3 text-red-500" />
            <span>Threats</span>
          </div>
          <div className="flex items-center space-x-2">
            <Radio className="h-3 w-3 text-blue-500" />
            <span>Sensors</span>
          </div>
        </div>
      </div>

      {/* Sensors */}
      {sensors.map((sensor, index) => {
        // Position sensors along the coastline
        const x = (index + 1) * (100 / (sensors.length + 1));
        const y = 45 + Math.sin(index) * 10;
        
        return (
          <div
            key={sensor.id}
            className="absolute transform -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <div className="group relative">
              <div className={`w-3 h-3 rounded-full border-2 ${
                sensor.status === 'active' 
                  ? 'bg-green-500 border-green-600' 
                  : 'bg-red-500 border-red-600'
              }`}></div>
              
              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-slate-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                {sensor.name}
                <br />
                Status: {sensor.status}
              </div>
            </div>
          </div>
        );
      })}

      {/* Threats */}
      {threats.map((threat, index) => {
        // Position threats randomly but near the coastline
        const x = 20 + Math.random() * 60;
        const y = 30 + Math.random() * 40;
        const color = severityColors[threat.severity as keyof typeof severityColors];
        
        return (
          <div
            key={threat.id}
            className="absolute transform -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <div className="group relative">
              {/* Threat radius circle */}
              <div
                className="absolute rounded-full border-2 opacity-30"
                style={{
                  width: `${Math.min(threat.radius_km * 2, 80)}px`,
                  height: `${Math.min(threat.radius_km * 2, 80)}px`,
                  backgroundColor: color,
                  borderColor: color,
                  left: '50%',
                  top: '50%',
                  transform: 'translate(-50%, -50%)'
                }}
              ></div>
              
              {/* Threat icon */}
              <div
                className="w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold text-white"
                style={{ backgroundColor: color, borderColor: color }}
              >
                {threatIcons[threat.type as keyof typeof threatIcons] || '⚠️'}
              </div>
              
              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-slate-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap max-w-xs">
                <div className="font-medium">{threat.type.replace('_', ' ').toUpperCase()}</div>
                <div>Severity: {threat.severity}</div>
                <div>Radius: {threat.radius_km}km</div>
                <div className="mt-1 text-xs">{threat.description}</div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Coordinates overlay */}
      <div className="absolute bottom-4 left-4 bg-white dark:bg-slate-800 p-2 rounded text-xs opacity-75">
        Indian Ocean Coastal Region
        <br />
        Lat: 8°N - 20°N, Lng: 72°E - 85°E
      </div>
    </div>
  );
}
