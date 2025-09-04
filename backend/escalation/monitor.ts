import { api } from "encore.dev/api";
import { threatDB } from "../threat/db";
import { broadcastThreatUpdate } from "../websocket/handle_connections";

export interface EscalationCheck {
  threats_checked: number;
  escalations_performed: number;
  escalated_threats: {
    threat_id: number;
    previous_severity: string;
    new_severity: string;
    reason: string;
  }[];
}

// Monitor threats for automatic escalation based on time and sensor patterns
export const monitorThreatEscalation = api<void, EscalationCheck>(
  { expose: true, method: "POST", path: "/monitor" },
  async () => {
    const escalations: any[] = [];
    let threatsChecked = 0;

    // Get active threats that may need escalation
    const threats = await threatDB.queryAll`
      SELECT * FROM threats 
      WHERE active = true 
      AND predicted_at < NOW() - INTERVAL '2 hours'
      ORDER BY predicted_at ASC
    `;

    threatsChecked = threats.length;

    for (const threat of threats) {
      const escalationResult = await checkThreatEscalation(threat);
      if (escalationResult) {
        escalations.push(escalationResult);
      }
    }

    return {
      threats_checked: threatsChecked,
      escalations_performed: escalations.length,
      escalated_threats: escalations
    };
  }
);

async function checkThreatEscalation(threat: any) {
  const currentTime = new Date();
  const threatAge = currentTime.getTime() - new Date(threat.predicted_at).getTime();
  const hoursOld = threatAge / (1000 * 60 * 60);

  // Get recent sensor data for this threat area
  const recentSensorData = await threatDB.queryAll`
    SELECT sr.reading_type, sr.value, sr.timestamp, s.latitude, s.longitude
    FROM sensor_readings sr
    JOIN sensors s ON sr.sensor_id = s.id
    WHERE sr.timestamp > NOW() - INTERVAL '1 hour'
    AND ABS(s.latitude - ${threat.latitude}) < 0.1
    AND ABS(s.longitude - ${threat.longitude}) < 0.1
    ORDER BY sr.timestamp DESC
    LIMIT 50
  `;

  let shouldEscalate = false;
  let escalationReason = "";
  let newSeverity = threat.severity;

  // Time-based escalation rules
  if (hoursOld > 24 && threat.severity === 'low') {
    shouldEscalate = true;
    newSeverity = 'medium';
    escalationReason = "Threat persisted for over 24 hours";
  } else if (hoursOld > 12 && threat.severity === 'medium') {
    shouldEscalate = true;
    newSeverity = 'high';
    escalationReason = "Medium threat persisted for over 12 hours";
  } else if (hoursOld > 6 && threat.severity === 'high') {
    shouldEscalate = true;
    newSeverity = 'critical';
    escalationReason = "High threat persisted for over 6 hours";
  }

  // Sensor-based escalation
  const sensorEscalation = analyzeSensorTrends(recentSensorData, threat);
  if (sensorEscalation.shouldEscalate) {
    shouldEscalate = true;
    newSeverity = sensorEscalation.newSeverity;
    escalationReason = sensorEscalation.reason;
  }

  if (shouldEscalate && newSeverity !== threat.severity) {
    // Perform escalation
    await threatDB.exec`
      UPDATE threats 
      SET severity = ${newSeverity}, 
          description = ${threat.description + ' [AUTO-ESCALATED: ' + escalationReason + ']'}
      WHERE id = ${threat.id}
    `;

    // Record escalation
    await threatDB.exec`
      INSERT INTO threat_escalations (threat_id, previous_severity, new_severity, escalation_reason, auto_escalated)
      VALUES (${threat.id}, ${threat.severity}, ${newSeverity}, ${escalationReason}, true)
    `;

    // Broadcast update
    const updatedThreat = { ...threat, severity: newSeverity };
    await broadcastThreatUpdate(updatedThreat);

    return {
      threat_id: threat.id,
      previous_severity: threat.severity,
      new_severity: newSeverity,
      reason: escalationReason
    };
  }

  return null;
}

function analyzeSensorTrends(sensorData: any[], threat: any) {
  if (sensorData.length < 3) {
    return { shouldEscalate: false, newSeverity: threat.severity, reason: "" };
  }

  // Group by reading type and analyze trends
  const readingsByType: { [key: string]: any[] } = {};
  sensorData.forEach(reading => {
    if (!readingsByType[reading.reading_type]) {
      readingsByType[reading.reading_type] = [];
    }
    readingsByType[reading.reading_type].push(reading);
  });

  // Check for worsening patterns
  for (const [type, readings] of Object.entries(readingsByType)) {
    if (readings.length < 3) continue;

    const sortedReadings = readings.sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    const values = sortedReadings.map(r => r.value);
    const trend = calculateTrend(values);

    // Threat-specific escalation logic
    if (threat.type === 'storm_surge' && type === 'sea_level') {
      if (trend.slope > 0.1 && trend.correlation > 0.7) {
        return {
          shouldEscalate: true,
          newSeverity: escalateSeverity(threat.severity),
          reason: `Rising sea levels detected (trend: +${trend.slope.toFixed(2)}m/hr)`
        };
      }
    }

    if (threat.type === 'algal_bloom' && type === 'ph') {
      if (Math.abs(trend.slope) > 0.2 && trend.correlation > 0.6) {
        return {
          shouldEscalate: true,
          newSeverity: escalateSeverity(threat.severity),
          reason: `Significant pH changes detected (trend: ${trend.slope.toFixed(2)}/hr)`
        };
      }
    }

    if (type === 'wind_speed' && trend.slope > 5 && trend.correlation > 0.8) {
      return {
        shouldEscalate: true,
        newSeverity: escalateSeverity(threat.severity),
        reason: `Rapidly increasing wind speeds (trend: +${trend.slope.toFixed(1)} km/h/hr)`
      };
    }
  }

  return { shouldEscalate: false, newSeverity: threat.severity, reason: "" };
}

function calculateTrend(values: number[]) {
  const n = values.length;
  const x = Array.from({ length: n }, (_, i) => i);
  
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = values.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((sum, xi, i) => sum + xi * values[i], 0);
  const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  
  // Calculate correlation coefficient
  const meanX = sumX / n;
  const meanY = sumY / n;
  const numerator = x.reduce((sum, xi, i) => sum + (xi - meanX) * (values[i] - meanY), 0);
  const denomX = Math.sqrt(x.reduce((sum, xi) => sum + (xi - meanX) ** 2, 0));
  const denomY = Math.sqrt(values.reduce((sum, yi) => sum + (yi - meanY) ** 2, 0));
  const correlation = numerator / (denomX * denomY);
  
  return { slope, correlation };
}

function escalateSeverity(currentSeverity: string): string {
  const severityOrder = ['low', 'medium', 'high', 'critical'];
  const currentIndex = severityOrder.indexOf(currentSeverity);
  return currentIndex < severityOrder.length - 1 
    ? severityOrder[currentIndex + 1] 
    : currentSeverity;
}
