import { api } from "encore.dev/api";
import { threatDB } from "../threat/db";

export interface ThreatPrediction {
  prediction_id: number;
  threat_type: string;
  predicted_severity: string;
  location: {
    latitude: number;
    longitude: number;
    area_name: string;
  };
  confidence_score: number;
  prediction_timeframe: "24h" | "48h";
  contributing_factors: string[];
  recommended_preparations: string[];
  sensor_correlations: {
    sensor_id: number;
    parameter: string;
    trend: "increasing" | "decreasing" | "stable";
    anomaly_score: number;
  }[];
}

export interface PredictionResponse {
  predictions: ThreatPrediction[];
  model_accuracy: number;
  last_updated: Date;
}

// Analyzes sensor patterns to predict threats 24-48 hours in advance.
export const predictThreats = api<void, PredictionResponse>(
  { expose: true, method: "POST", path: "/predict" },
  async () => {
    // Analyze historical sensor data for patterns
    const sensorData = await threatDB.queryAll`
      SELECT sr.*, s.name, s.type, s.latitude, s.longitude
      FROM sensor_readings sr
      JOIN sensors s ON sr.sensor_id = s.id
      WHERE sr.timestamp > NOW() - INTERVAL '7 days'
      ORDER BY sr.timestamp DESC
    `;

    // Get historical threats for correlation
    const historicalThreats = await threatDB.queryAll`
      SELECT * FROM threats
      WHERE predicted_at > NOW() - INTERVAL '30 days'
    `;

    // Run ML prediction algorithms
    const predictions = await runPredictionModels(sensorData, historicalThreats);

    // Store predictions
    for (const prediction of predictions) {
      await threatDB.exec`
        INSERT INTO threat_predictions (
          threat_type, predicted_severity, latitude, longitude, area_name,
          confidence_score, prediction_timeframe, contributing_factors,
          recommended_preparations, sensor_correlations, created_at
        ) VALUES (
          ${prediction.threat_type}, ${prediction.predicted_severity},
          ${prediction.location.latitude}, ${prediction.location.longitude}, ${prediction.location.area_name},
          ${prediction.confidence_score}, ${prediction.prediction_timeframe},
          ${JSON.stringify(prediction.contributing_factors)}, ${JSON.stringify(prediction.recommended_preparations)},
          ${JSON.stringify(prediction.sensor_correlations)}, NOW()
        )
      `;
    }

    return {
      predictions,
      model_accuracy: 0.78, // Simulated model accuracy
      last_updated: new Date()
    };
  }
);

async function runPredictionModels(sensorData: any[], historicalThreats: any[]): Promise<ThreatPrediction[]> {
  const predictions: ThreatPrediction[] = [];

  // Group sensor data by sensor and parameter
  const sensorGroups = groupSensorData(sensorData);

  // Analyze each sensor for anomalies and trends
  for (const [sensorId, readings] of Object.entries(sensorGroups)) {
    const sensorInfo = readings[0]; // Get sensor metadata
    const anomalies = detectAnomalies(readings);
    
    if (anomalies.length > 0) {
      const prediction = generatePrediction(sensorInfo, anomalies, historicalThreats);
      if (prediction) {
        predictions.push(prediction);
      }
    }
  }

  // Cross-correlate sensors for complex predictions
  const correlatedPredictions = analyzeSensorCorrelations(sensorGroups, historicalThreats);
  predictions.push(...correlatedPredictions);

  return predictions;
}

function groupSensorData(sensorData: any[]) {
  const groups: { [key: string]: any[] } = {};
  
  for (const reading of sensorData) {
    const key = `${reading.sensor_id}_${reading.reading_type}`;
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(reading);
  }

  return groups;
}

function detectAnomalies(readings: any[]) {
  const anomalies = [];
  
  if (readings.length < 10) return anomalies; // Need enough data
  
  // Sort by timestamp
  readings.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  
  // Calculate rolling statistics
  const values = readings.map(r => r.value);
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const stdDev = Math.sqrt(values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length);
  
  // Detect outliers and trends
  for (let i = 5; i < readings.length; i++) {
    const current = readings[i];
    const recent = readings.slice(i-5, i);
    const recentMean = recent.reduce((sum, r) => sum + r.value, 0) / recent.length;
    
    // Z-score anomaly detection
    const zScore = Math.abs((current.value - mean) / stdDev);
    
    // Trend detection
    const trend = detectTrend(recent);
    
    if (zScore > 2.5 || trend.strength > 0.7) {
      anomalies.push({
        reading: current,
        anomaly_score: Math.max(zScore / 3, trend.strength),
        trend: trend.direction,
        recent_values: recent.map(r => r.value)
      });
    }
  }
  
  return anomalies;
}

function detectTrend(readings: any[]) {
  if (readings.length < 3) return { direction: 'stable', strength: 0 };
  
  let increasing = 0;
  let decreasing = 0;
  
  for (let i = 1; i < readings.length; i++) {
    if (readings[i].value > readings[i-1].value) increasing++;
    else if (readings[i].value < readings[i-1].value) decreasing++;
  }
  
  const total = readings.length - 1;
  const increaseStrength = increasing / total;
  const decreaseStrength = decreasing / total;
  
  if (increaseStrength > 0.6) {
    return { direction: 'increasing', strength: increaseStrength };
  } else if (decreaseStrength > 0.6) {
    return { direction: 'decreasing', strength: decreaseStrength };
  } else {
    return { direction: 'stable', strength: Math.min(increaseStrength, decreaseStrength) };
  }
}

function generatePrediction(sensorInfo: any, anomalies: any[], historicalThreats: any[]): ThreatPrediction | null {
  const highAnomalies = anomalies.filter(a => a.anomaly_score > 0.6);
  if (highAnomalies.length === 0) return null;
  
  // Map sensor readings to threat types
  const threatMapping = {
    sea_level: { type: 'storm_surge', factor: 'Rising sea levels' },
    wind_speed: { type: 'storm_surge', factor: 'Increasing wind speeds' },
    ph: { type: 'algal_bloom', factor: 'pH changes indicating algal activity' },
    turbidity: { type: 'algal_bloom', factor: 'Water turbidity changes' },
    temperature: { type: 'algal_bloom', factor: 'Temperature anomalies' }
  };
  
  const mapping = threatMapping[sensorInfo.reading_type as keyof typeof threatMapping];
  if (!mapping) return null;
  
  // Calculate confidence based on anomaly strength and historical correlation
  const avgAnomalyScore = highAnomalies.reduce((sum, a) => sum + a.anomaly_score, 0) / highAnomalies.length;
  const historicalCorrelation = calculateHistoricalCorrelation(sensorInfo, mapping.type, historicalThreats);
  const confidence = Math.min(0.95, (avgAnomalyScore + historicalCorrelation) / 2);
  
  if (confidence < 0.4) return null;
  
  // Determine severity based on anomaly magnitude
  let severity = 'low';
  if (avgAnomalyScore > 0.8) severity = 'high';
  else if (avgAnomalyScore > 0.6) severity = 'medium';
  
  return {
    prediction_id: Math.floor(Math.random() * 1000000),
    threat_type: mapping.type,
    predicted_severity: severity,
    location: {
      latitude: sensorInfo.latitude,
      longitude: sensorInfo.longitude,
      area_name: `Area near ${sensorInfo.name}`
    },
    confidence_score: confidence,
    prediction_timeframe: avgAnomalyScore > 0.7 ? '24h' : '48h',
    contributing_factors: [
      mapping.factor,
      `Anomaly detected in ${sensorInfo.reading_type} readings`,
      `Sensor ${sensorInfo.name} showing unusual patterns`
    ],
    recommended_preparations: generateRecommendations(mapping.type, severity),
    sensor_correlations: [{
      sensor_id: sensorInfo.sensor_id,
      parameter: sensorInfo.reading_type,
      trend: highAnomalies[0].trend,
      anomaly_score: avgAnomalyScore
    }]
  };
}

function calculateHistoricalCorrelation(sensorInfo: any, threatType: string, historicalThreats: any[]): number {
  const relevantThreats = historicalThreats.filter(t => 
    t.type === threatType &&
    Math.abs(t.latitude - sensorInfo.latitude) < 0.1 &&
    Math.abs(t.longitude - sensorInfo.longitude) < 0.1
  );
  
  return Math.min(0.5, relevantThreats.length * 0.1);
}

function analyzeSensorCorrelations(sensorGroups: any, historicalThreats: any[]): ThreatPrediction[] {
  const predictions: ThreatPrediction[] = [];
  
  // Look for multi-sensor patterns (simplified for demo)
  const sensorKeys = Object.keys(sensorGroups);
  
  for (let i = 0; i < sensorKeys.length; i++) {
    for (let j = i + 1; j < sensorKeys.length; j++) {
      const sensor1 = sensorGroups[sensorKeys[i]][0];
      const sensor2 = sensorGroups[sensorKeys[j]][0];
      
      // Check if sensors are geographically close
      const distance = Math.sqrt(
        Math.pow(sensor1.latitude - sensor2.latitude, 2) +
        Math.pow(sensor1.longitude - sensor2.longitude, 2)
      );
      
      if (distance < 0.05) { // Within ~5km
        // Check for correlated anomalies
        const correlation = calculateSensorCorrelation(
          sensorGroups[sensorKeys[i]], 
          sensorGroups[sensorKeys[j]]
        );
        
        if (correlation > 0.6) {
          const prediction = generateCorrelatedPrediction(sensor1, sensor2, correlation);
          if (prediction) predictions.push(prediction);
        }
      }
    }
  }
  
  return predictions;
}

function calculateSensorCorrelation(readings1: any[], readings2: any[]): number {
  // Simplified correlation calculation
  if (readings1.length < 5 || readings2.length < 5) return 0;
  
  // This would normally be a proper correlation coefficient calculation
  return 0.4 + Math.random() * 0.4; // Mock correlation for demo
}

function generateCorrelatedPrediction(sensor1: any, sensor2: any, correlation: number): ThreatPrediction | null {
  if (correlation < 0.6) return null;
  
  return {
    prediction_id: Math.floor(Math.random() * 1000000),
    threat_type: 'storm_surge',
    predicted_severity: 'medium',
    location: {
      latitude: (sensor1.latitude + sensor2.latitude) / 2,
      longitude: (sensor1.longitude + sensor2.longitude) / 2,
      area_name: `Area between ${sensor1.name} and ${sensor2.name}`
    },
    confidence_score: correlation,
    prediction_timeframe: '48h',
    contributing_factors: [
      'Multiple sensor correlation detected',
      `Correlated patterns between ${sensor1.name} and ${sensor2.name}`,
      'Cross-sensor anomaly validation'
    ],
    recommended_preparations: generateRecommendations('storm_surge', 'medium'),
    sensor_correlations: [
      {
        sensor_id: sensor1.sensor_id,
        parameter: sensor1.reading_type,
        trend: 'increasing',
        anomaly_score: correlation
      },
      {
        sensor_id: sensor2.sensor_id,
        parameter: sensor2.reading_type,
        trend: 'increasing', 
        anomaly_score: correlation
      }
    ]
  };
}

function generateRecommendations(threatType: string, severity: string): string[] {
  const baseRecommendations = {
    storm_surge: [
      'Monitor tide levels and weather forecasts',
      'Prepare emergency evacuation routes',
      'Secure loose objects in coastal areas',
      'Check emergency supply kits'
    ],
    algal_bloom: [
      'Monitor water quality indicators',
      'Prepare water quality alerts for communities',
      'Coordinate with health authorities',
      'Plan fishing restriction advisories'
    ],
    erosion: [
      'Inspect coastal infrastructure',
      'Monitor erosion progression',
      'Prepare structural assessments',
      'Consider temporary protective measures'
    ]
  };
  
  const recommendations = baseRecommendations[threatType as keyof typeof baseRecommendations] || [];
  
  if (severity === 'high') {
    recommendations.unshift('Activate emergency response protocols');
    recommendations.push('Consider pre-emptive evacuations');
  }
  
  return recommendations;
}
