// Configuration for the Coastal Threat Alert System frontend

// API Configuration
export const API_CONFIG = {
  // Refresh interval for real-time data (in milliseconds)
  REFRESH_INTERVAL: 30000, // 30 seconds
  
  // Chart data points limit
  MAX_CHART_POINTS: 50,
  
  // Map configuration
  MAP_CENTER: {
    latitude: 15.0,
    longitude: 76.0
  }
};

// Feature flags
export const FEATURES = {
  // Enable real-time updates
  REAL_TIME_UPDATES: true,
  
  // Enable AI analysis features
  AI_ANALYSIS: true,
  
  // Enable simulation mode
  SIMULATION_MODE: true
};

// Alert configuration
export const ALERT_CONFIG = {
  // Default alert types and their properties
  ALERT_TYPES: {
    watch: {
      icon: '👁️',
      priority: 1,
      color: 'blue'
    },
    warning: {
      icon: '⚠️',
      priority: 2,
      color: 'yellow'
    },
    emergency: {
      icon: '🚨',
      priority: 3,
      color: 'red'
    }
  }
};

// Threat configuration
export const THREAT_CONFIG = {
  // Threat types and their properties
  THREAT_TYPES: {
    storm_surge: {
      icon: '🌊',
      name: 'Storm Surge',
      description: 'Coastal flooding from storm activity'
    },
    algal_bloom: {
      icon: '🦠',
      name: 'Algal Bloom',
      description: 'Harmful algae growth in water'
    },
    erosion: {
      icon: '🏔️',
      name: 'Coastal Erosion',
      description: 'Land loss due to wave action'
    },
    pollution: {
      icon: '☣️',
      name: 'Pollution',
      description: 'Chemical or waste contamination'
    }
  },
  
  // Severity levels
  SEVERITY_LEVELS: {
    low: { color: 'green', priority: 1 },
    medium: { color: 'yellow', priority: 2 },
    high: { color: 'orange', priority: 3 },
    critical: { color: 'red', priority: 4 }
  }
};

// Sensor configuration
export const SENSOR_CONFIG = {
  // Sensor types and their properties
  SENSOR_TYPES: {
    tide_gauge: {
      icon: '🌊',
      name: 'Tide Gauge',
      measurements: ['sea_level', 'temperature']
    },
    weather_station: {
      icon: '🌤️',
      name: 'Weather Station',
      measurements: ['wind_speed', 'temperature', 'pressure']
    },
    water_quality: {
      icon: '💧',
      name: 'Water Quality',
      measurements: ['ph', 'turbidity', 'dissolved_oxygen']
    }
  }
};
