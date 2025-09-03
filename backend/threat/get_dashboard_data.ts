import { api } from "encore.dev/api";
import { threatDB } from "./db";

export interface Sensor {
  id: number;
  name: string;
  type: string;
  latitude: number;
  longitude: number;
  status: string;
  latest_reading?: {
    value: number;
    unit: string;
    timestamp: Date;
  };
}

export interface Threat {
  id: number;
  type: string;
  severity: string;
  latitude: number;
  longitude: number;
  radius_km: number;
  description: string;
  ai_analysis: string | null;
  recommendations: string | null;
  predicted_at: Date;
  confidence_score: number;
}

export interface DashboardData {
  sensors: Sensor[];
  active_threats: Threat[];
  recent_alerts: {
    id: number;
    title: string;
    message: string;
    alert_type: string;
    sent_at: Date;
  }[];
  statistics: {
    total_sensors: number;
    active_threats: number;
    alerts_today: number;
    avg_sea_level: number;
  };
}

// Retrieves comprehensive dashboard data for the coastal monitoring system.
export const getDashboardData = api<void, DashboardData>(
  { expose: true, method: "GET", path: "/dashboard" },
  async () => {
    // Get sensors with latest readings
    const sensors = await threatDB.queryAll<Sensor>`
      SELECT s.*, 
             sr.value as latest_value,
             sr.unit as latest_unit,
             sr.timestamp as latest_timestamp
      FROM sensors s
      LEFT JOIN sensor_readings sr ON s.id = sr.sensor_id
      WHERE sr.id = (
        SELECT sr2.id FROM sensor_readings sr2 
        WHERE sr2.sensor_id = s.id 
        ORDER BY sr2.timestamp DESC 
        LIMIT 1
      ) OR sr.id IS NULL
    `;

    // Get active threats
    const active_threats = await threatDB.queryAll<Threat>`
      SELECT * FROM threats 
      WHERE active = true 
      ORDER BY severity DESC, predicted_at DESC
    `;

    // Get recent alerts
    const recent_alerts = await threatDB.queryAll`
      SELECT a.id, a.title, a.message, a.alert_type, a.sent_at
      FROM alerts a
      ORDER BY a.sent_at DESC
      LIMIT 10
    `;

    // Get statistics
    const stats = await threatDB.queryRow`
      SELECT 
        (SELECT COUNT(*) FROM sensors WHERE status = 'active') as total_sensors,
        (SELECT COUNT(*) FROM threats WHERE active = true) as active_threats,
        (SELECT COUNT(*) FROM alerts WHERE DATE(sent_at) = CURRENT_DATE) as alerts_today,
        (SELECT AVG(value) FROM sensor_readings 
         WHERE reading_type = 'sea_level' 
         AND timestamp > NOW() - INTERVAL '24 hours') as avg_sea_level
    `;

    return {
      sensors: sensors.map(s => ({
        ...s,
        latest_reading: s.latest_value ? {
          value: s.latest_value,
          unit: s.latest_unit,
          timestamp: s.latest_timestamp
        } : undefined
      })),
      active_threats,
      recent_alerts,
      statistics: {
        total_sensors: stats?.total_sensors || 0,
        active_threats: stats?.active_threats || 0,
        alerts_today: stats?.alerts_today || 0,
        avg_sea_level: stats?.avg_sea_level || 0
      }
    };
  }
);
