import { api, Query } from "encore.dev/api";
import { threatDB } from "./db";

export interface SensorDataRequest {
  sensor_id?: Query<number>;
  hours?: Query<number>;
  reading_type?: Query<string>;
}

export interface SensorDataResponse {
  readings: {
    id: number;
    sensor_id: number;
    sensor_name: string;
    reading_type: string;
    value: number;
    unit: string;
    timestamp: Date;
    quality_score: number;
  }[];
  summary: {
    avg_value: number;
    min_value: number;
    max_value: number;
    total_readings: number;
  };
}

// Retrieves historical sensor data for analysis and visualization.
export const getSensorData = api<SensorDataRequest, SensorDataResponse>(
  { expose: true, method: "GET", path: "/sensors/data" },
  async ({ sensor_id, hours = 24, reading_type }) => {
    let query = `
      SELECT sr.*, s.name as sensor_name
      FROM sensor_readings sr
      JOIN sensors s ON sr.sensor_id = s.id
      WHERE sr.timestamp > NOW() - INTERVAL '${hours} hours'
    `;

    const params: any[] = [];
    
    if (sensor_id) {
      query += ` AND sr.sensor_id = $${params.length + 1}`;
      params.push(sensor_id);
    }

    if (reading_type) {
      query += ` AND sr.reading_type = $${params.length + 1}`;
      params.push(reading_type);
    }

    query += ' ORDER BY sr.timestamp DESC LIMIT 1000';

    const readings = await threatDB.rawQueryAll(query, ...params);

    // Calculate summary statistics
    const values = readings.map(r => r.value);
    const summary = {
      avg_value: values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0,
      min_value: values.length > 0 ? Math.min(...values) : 0,
      max_value: values.length > 0 ? Math.max(...values) : 0,
      total_readings: readings.length
    };

    return { readings, summary };
  }
);
