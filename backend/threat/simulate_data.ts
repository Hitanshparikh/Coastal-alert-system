import { api } from "encore.dev/api";
import { threatDB } from "./db";

// Simulates real-time sensor data for demonstration purposes.
export const simulateData = api<void, { message: string }>(
  { expose: true, method: "POST", path: "/simulate" },
  async () => {
    // Simulate sensor readings
    const sensors = await threatDB.queryAll<{ id: number; type: string }>`
      SELECT id, type FROM sensors WHERE status = 'active'
    `;

    for (const sensor of sensors) {
      const readings = generateReadingsForSensorType(sensor.type);
      
      for (const reading of readings) {
        await threatDB.exec`
          INSERT INTO sensor_readings (sensor_id, reading_type, value, unit, timestamp)
          VALUES (${sensor.id}, ${reading.type}, ${reading.value}, ${reading.unit}, NOW())
        `;
      }
    }

    // Simulate threat detection
    await simulateThreats();

    return { message: "Simulation data generated successfully" };
  }
);

function generateReadingsForSensorType(sensorType: string) {
  const baseTemp = 25 + Math.random() * 10;
  const baseWindSpeed = 10 + Math.random() * 20;
  const baseSeaLevel = 1.2 + (Math.random() - 0.5) * 0.5;
  const basePH = 7.8 + (Math.random() - 0.5) * 0.6;
  
  switch (sensorType) {
    case 'tide_gauge':
      return [
        { type: 'sea_level', value: baseSeaLevel, unit: 'meters' },
        { type: 'temperature', value: baseTemp, unit: 'celsius' }
      ];
    case 'weather_station':
      return [
        { type: 'wind_speed', value: baseWindSpeed, unit: 'kmh' },
        { type: 'temperature', value: baseTemp, unit: 'celsius' },
        { type: 'pressure', value: 1013 + (Math.random() - 0.5) * 50, unit: 'hPa' }
      ];
    case 'water_quality':
      return [
        { type: 'ph', value: basePH, unit: 'pH' },
        { type: 'turbidity', value: Math.random() * 100, unit: 'NTU' },
        { type: 'dissolved_oxygen', value: 6 + Math.random() * 3, unit: 'mg/L' }
      ];
    default:
      return [];
  }
}

async function simulateThreats() {
  // Simulate storm surge threat
  if (Math.random() > 0.7) {
    await threatDB.exec`
      INSERT INTO threats (type, severity, latitude, longitude, radius_km, description, confidence_score)
      VALUES ('storm_surge', 'high', ${18.9 + Math.random() * 0.1}, ${72.8 + Math.random() * 0.1}, 15.0, 
              'Predicted storm surge based on rising sea levels and wind patterns', ${0.8 + Math.random() * 0.15})
    `;
  }

  // Simulate algal bloom
  if (Math.random() > 0.8) {
    await threatDB.exec`
      INSERT INTO threats (type, severity, latitude, longitude, radius_km, description, confidence_score)
      VALUES ('algal_bloom', 'medium', ${13.0 + Math.random() * 0.1}, ${80.2 + Math.random() * 0.1}, 8.0,
              'Potential algal bloom detected from water quality anomalies', ${0.7 + Math.random() * 0.2})
    `;
  }

  // Simulate coastal erosion
  if (Math.random() > 0.85) {
    await threatDB.exec`
      INSERT INTO threats (type, severity, latitude, longitude, radius_km, description, confidence_score)
      VALUES ('erosion', 'medium', ${15.2 + Math.random() * 0.1}, ${74.1 + Math.random() * 0.1}, 5.0,
              'Accelerated coastal erosion detected from satellite imagery analysis', ${0.75 + Math.random() * 0.2})
    `;
  }
}
