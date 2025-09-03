CREATE TABLE sensors (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL, -- 'tide_gauge', 'weather_station', 'water_quality'
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- 'active', 'inactive', 'maintenance'
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE sensor_readings (
  id BIGSERIAL PRIMARY KEY,
  sensor_id BIGINT REFERENCES sensors(id),
  reading_type TEXT NOT NULL, -- 'sea_level', 'temperature', 'wind_speed', 'ph', 'turbidity'
  value DOUBLE PRECISION NOT NULL,
  unit TEXT NOT NULL,
  timestamp TIMESTAMP DEFAULT NOW(),
  quality_score DOUBLE PRECISION DEFAULT 1.0
);

CREATE TABLE threats (
  id BIGSERIAL PRIMARY KEY,
  type TEXT NOT NULL, -- 'storm_surge', 'erosion', 'pollution', 'algal_bloom'
  severity TEXT NOT NULL, -- 'low', 'medium', 'high', 'critical'
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  radius_km DOUBLE PRECISION NOT NULL,
  description TEXT NOT NULL,
  ai_analysis TEXT,
  recommendations TEXT,
  predicted_at TIMESTAMP DEFAULT NOW(),
  active BOOLEAN DEFAULT TRUE,
  confidence_score DOUBLE PRECISION NOT NULL
);

CREATE TABLE alerts (
  id BIGSERIAL PRIMARY KEY,
  threat_id BIGINT REFERENCES threats(id),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  alert_type TEXT NOT NULL, -- 'warning', 'watch', 'emergency'
  sent_at TIMESTAMP DEFAULT NOW(),
  recipients_count INTEGER DEFAULT 0
);

-- Insert sample sensors
INSERT INTO sensors (name, type, latitude, longitude) VALUES
  ('Mumbai Harbor Tide Gauge', 'tide_gauge', 18.9220, 72.8347),
  ('Goa Beach Weather Station', 'weather_station', 15.2993, 74.1240),
  ('Chennai Coast Monitor', 'water_quality', 13.0827, 80.2707),
  ('Kochi Marine Station', 'tide_gauge', 9.9312, 76.2673),
  ('Vizag Port Sensor', 'weather_station', 17.6868, 83.2185);
