-- Add websocket connections table
CREATE TABLE websocket_connections (
  id BIGSERIAL PRIMARY KEY,
  connection_id TEXT UNIQUE NOT NULL,
  user_agent TEXT,
  ip_address INET,
  connected_at TIMESTAMP DEFAULT NOW(),
  last_ping TIMESTAMP DEFAULT NOW(),
  active BOOLEAN DEFAULT TRUE
);

-- Add photo upload support to community reports
ALTER TABLE community_reports ADD COLUMN photos_urls JSONB DEFAULT '[]';
ALTER TABLE community_reports ADD COLUMN ai_photo_analysis JSONB;

-- Add threat escalation tracking
CREATE TABLE threat_escalations (
  id BIGSERIAL PRIMARY KEY,
  threat_id BIGINT REFERENCES threats(id),
  previous_severity TEXT NOT NULL,
  new_severity TEXT NOT NULL,
  escalation_reason TEXT NOT NULL,
  escalated_at TIMESTAMP DEFAULT NOW(),
  auto_escalated BOOLEAN DEFAULT FALSE
);

-- Add language preferences to subscribers
ALTER TABLE alert_subscribers ADD COLUMN language_preference TEXT DEFAULT 'en';

-- Add test alerts table
CREATE TABLE test_alerts (
  id BIGSERIAL PRIMARY KEY,
  alert_type TEXT NOT NULL,
  test_message TEXT NOT NULL,
  recipient_count INTEGER DEFAULT 0,
  success_count INTEGER DEFAULT 0,
  failure_count INTEGER DEFAULT 0,
  created_by TEXT,
  sent_at TIMESTAMP DEFAULT NOW(),
  results JSONB
);

-- Add analytics tracking
CREATE TABLE threat_analytics (
  id BIGSERIAL PRIMARY KEY,
  date DATE NOT NULL,
  threat_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  count INTEGER DEFAULT 1,
  avg_confidence DOUBLE PRECISION,
  region_code TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(date, threat_type, severity, region_code)
);

-- Add weather data table
CREATE TABLE weather_data (
  id BIGSERIAL PRIMARY KEY,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  temperature DOUBLE PRECISION,
  humidity DOUBLE PRECISION,
  pressure DOUBLE PRECISION,
  wind_speed DOUBLE PRECISION,
  wind_direction DOUBLE PRECISION,
  wave_height DOUBLE PRECISION,
  visibility DOUBLE PRECISION,
  weather_condition TEXT,
  recorded_at TIMESTAMP DEFAULT NOW(),
  source TEXT DEFAULT 'openweather'
);

-- Add custom alert campaigns
CREATE TABLE custom_alert_campaigns (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  alert_type TEXT NOT NULL,
  target_subscribers JSONB, -- Array of subscriber IDs
  location_filter JSONB,
  language_overrides JSONB,
  scheduled_at TIMESTAMP,
  sent_at TIMESTAMP,
  status TEXT DEFAULT 'draft', -- draft, scheduled, sending, sent, failed
  success_count INTEGER DEFAULT 0,
  failure_count INTEGER DEFAULT 0,
  created_by TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Add PWA settings
CREATE TABLE pwa_settings (
  id BIGSERIAL PRIMARY KEY,
  user_identifier TEXT NOT NULL,
  push_subscription JSONB,
  device_info JSONB,
  last_active TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Add indexes for performance
CREATE INDEX idx_websocket_connections_active ON websocket_connections (active, last_ping);
CREATE INDEX idx_threat_escalations_threat_id ON threat_escalations (threat_id);
CREATE INDEX idx_threat_analytics_date_type ON threat_analytics (date, threat_type);
CREATE INDEX idx_weather_data_location_time ON weather_data (latitude, longitude, recorded_at DESC);
CREATE INDEX idx_custom_campaigns_status ON custom_alert_campaigns (status, scheduled_at);
CREATE INDEX idx_pwa_settings_user ON pwa_settings (user_identifier);

-- Insert sample analytics data
INSERT INTO threat_analytics (date, threat_type, severity, count, avg_confidence, region_code) VALUES
  (CURRENT_DATE - INTERVAL '30 days', 'storm_surge', 'high', 3, 0.85, 'mumbai'),
  (CURRENT_DATE - INTERVAL '25 days', 'algal_bloom', 'medium', 2, 0.72, 'goa'),
  (CURRENT_DATE - INTERVAL '20 days', 'erosion', 'low', 1, 0.68, 'chennai'),
  (CURRENT_DATE - INTERVAL '15 days', 'storm_surge', 'critical', 1, 0.92, 'vizag'),
  (CURRENT_DATE - INTERVAL '10 days', 'pollution', 'medium', 2, 0.75, 'kochi'),
  (CURRENT_DATE - INTERVAL '5 days', 'algal_bloom', 'high', 1, 0.88, 'mumbai');
