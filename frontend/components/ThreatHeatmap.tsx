import React, { useMemo } from 'react';
import { AlertTriangle, Activity } from 'lucide-react';

interface Threat {
  id: number;
  type: string;
  severity: string;
  latitude: number;
  longitude: number;
  radius_km: number;
  confidence_score: number;
}

interface ThreatHeatmapProps {
  threats: Threat[];
  width?: number;
  height?: number;
  zoom?: number;
  center?: { lat: number; lng: number };
}

export default function ThreatHeatmap({ 
  threats, 
  width = 800, 
  height = 600,
  zoom = 1,
  center = { lat: 15.0, lng: 76.0 }
}: ThreatHeatmapProps) {
  
  const heatmapData = useMemo(() => {
    // Create a grid for heat intensity calculation
    const gridSize = 50;
    const grid: number[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(0));
    
    threats.forEach(threat => {
      // Convert lat/lng to grid coordinates
      const x = Math.floor(((threat.longitude - center.lng + 5) / 10) * gridSize);
      const y = Math.floor(((threat.latitude - center.lat + 5) / 10) * gridSize);
      
      if (x >= 0 && x < gridSize && y >= 0 && y < gridSize) {
        // Add intensity based on severity and confidence
        const severityWeight = {
          low: 1,
          medium: 2,
          high: 3,
          critical: 4
        }[threat.severity] || 1;
        
        const intensity = severityWeight * threat.confidence_score * 10;
        
        // Spread intensity in a radius
        const radius = Math.max(1, Math.floor(threat.radius_km / 5));
        for (let dx = -radius; dx <= radius; dx++) {
          for (let dy = -radius; dy <= radius; dy++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize) {
              const distance = Math.sqrt(dx * dx + dy * dy);
              const falloff = Math.max(0, 1 - distance / radius);
              grid[ny][nx] += intensity * falloff;
            }
          }
        }
      }
    });
    
    return grid;
  }, [threats, center]);

  const maxIntensity = useMemo(() => {
    return Math.max(...heatmapData.flat());
  }, [heatmapData]);

  const getHeatColor = (intensity: number) => {
    if (intensity === 0) return 'transparent';
    
    const normalized = intensity / maxIntensity;
    const alpha = Math.min(0.8, normalized);
    
    if (normalized < 0.3) {
      return `rgba(34, 197, 94, ${alpha})`; // Green for low
    } else if (normalized < 0.6) {
      return `rgba(245, 158, 11, ${alpha})`; // Yellow for medium
    } else if (normalized < 0.8) {
      return `rgba(249, 115, 22, ${alpha})`; // Orange for high
    } else {
      return `rgba(239, 68, 68, ${alpha})`; // Red for critical
    }
  };

  const cellSize = Math.min(width / heatmapData[0].length, height / heatmapData.length);

  return (
    <div className="relative w-full h-full">
      {/* Background map representation */}
      <svg width={width} height={height} className="absolute inset-0">
        {/* Coastline */}
        <path
          d={`M 0 ${height * 0.6} Q ${width * 0.2} ${height * 0.5} ${width * 0.4} ${height * 0.55} 
              T ${width * 0.8} ${height * 0.6} T ${width} ${height * 0.65}`}
          stroke="#1e40af"
          strokeWidth="3"
          fill="none"
          className="opacity-60"
        />
        
        {/* Water area */}
        <rect
          x="0"
          y={height * 0.6}
          width={width}
          height={height * 0.4}
          fill="#dbeafe"
          className="opacity-30"
        />
        
        {/* Land area */}
        <rect
          x="0"
          y="0"
          width={width}
          height={height * 0.6}
          fill="#f1f5f9"
          className="opacity-30"
        />
      </svg>

      {/* Heatmap overlay */}
      <svg width={width} height={height} className="absolute inset-0">
        {heatmapData.map((row, y) =>
          row.map((intensity, x) => (
            <rect
              key={`${x}-${y}`}
              x={x * cellSize}
              y={y * cellSize}
              width={cellSize}
              height={cellSize}
              fill={getHeatColor(intensity)}
              className="transition-all duration-200"
            />
          ))
        )}
      </svg>

      {/* Threat markers */}
      <div className="absolute inset-0">
        {threats.map((threat) => {
          const x = ((threat.longitude - center.lng + 5) / 10) * width;
          const y = ((threat.latitude - center.lat + 5) / 10) * height;
          
          if (x < 0 || x > width || y < 0 || y > height) return null;
          
          const severityColors = {
            low: 'text-green-600',
            medium: 'text-yellow-600',
            high: 'text-orange-600',
            critical: 'text-red-600'
          };
          
          return (
            <div
              key={threat.id}
              className="absolute transform -translate-x-1/2 -translate-y-1/2 group"
              style={{ left: x, top: y }}
            >
              <div className={`${severityColors[threat.severity as keyof typeof severityColors]} 
                              hover:scale-125 transition-transform cursor-pointer`}>
                <AlertTriangle className="h-4 w-4" />
              </div>
              
              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 
                            px-2 py-1 bg-slate-900 text-white text-xs rounded opacity-0 
                            group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                {threat.type.replace('_', ' ').toUpperCase()}
                <br />
                {threat.severity} severity
                <br />
                {Math.round(threat.confidence_score * 100)}% confidence
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="absolute top-4 right-4 bg-white dark:bg-slate-800 p-3 rounded-lg shadow-lg">
        <h4 className="text-sm font-medium mb-2 flex items-center">
          <Activity className="h-4 w-4 mr-1" />
          Threat Intensity
        </h4>
        <div className="space-y-1 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded"></div>
            <span>Low</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-500 rounded"></div>
            <span>Medium</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-orange-500 rounded"></div>
            <span>High</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-500 rounded"></div>
            <span>Critical</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="absolute bottom-4 left-4 bg-white dark:bg-slate-800 p-2 rounded-lg shadow-lg">
        <div className="text-xs text-slate-600 dark:text-slate-400">
          {threats.length} active threats detected
        </div>
      </div>
    </div>
  );
}
