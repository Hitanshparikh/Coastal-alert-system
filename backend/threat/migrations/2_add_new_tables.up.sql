-- Community reports table
CREATE TABLE community_reports (
  id BIGSERIAL PRIMARY KEY,
  reporter_name TEXT NOT NULL,
  reporter_contact TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  location_description TEXT,
  observation_type TEXT NOT NULL,
  description TEXT NOT NULL,
  severity_estimate TEXT NOT NULL,
  photos_data JSONB,
  validation_score DOUBLE PRECISION,
  ai_assessment TEXT,
  priority TEXT DEFAULT 'low',
  status TEXT DEFAULT 'submitted',
  timestamp TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Satellite analysis table
CREATE TABLE satellite_analyses (
  id BIGSERIAL PRIMARY KEY,
  image_url TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  area_name TEXT NOT NULL,
  capture_date TIMESTAMP NOT NULL,
  previous_image_url TEXT,
  previous_capture_date TIMESTAMP,
  analysis_data JSONB,
  erosion_detected BOOLEAN DEFAULT FALSE,
  status TEXT DEFAULT 'pending',
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Evacuation plans table
CREATE TABLE evacuation_plans (
  id BIGSERIAL PRIMARY KEY,
  threat_id BIGINT REFERENCES threats(id),
  total_population INTEGER NOT NULL,
  routes_data JSONB NOT NULL,
  estimated_completion_time INTEGER NOT NULL,
  status TEXT DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Notifications table
CREATE TABLE notifications (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  alert_type TEXT NOT NULL,
  channels JSONB NOT NULL,
  location_filter JSONB,
  sent_count JSONB,
  status TEXT DEFAULT 'pending',
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);

-- Threat predictions table
CREATE TABLE threat_predictions (
  id BIGSERIAL PRIMARY KEY,
  threat_type TEXT NOT NULL,
  predicted_severity TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  area_name TEXT NOT NULL,
  confidence_score DOUBLE PRECISION NOT NULL,
  prediction_timeframe TEXT NOT NULL,
  contributing_factors JSONB,
  recommended_preparations JSONB,
  sensor_correlations JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP GENERATED ALWAYS AS (created_at + INTERVAL '72 hours') STORED
);

-- Alert subscribers table  
CREATE TABLE alert_subscribers (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone_number TEXT,
  email TEXT,
  device_token TEXT,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  address TEXT,
  preferences JSONB NOT NULL,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT at_least_one_contact CHECK (
    phone_number IS NOT NULL OR email IS NOT NULL OR device_token IS NOT NULL
  )
);

-- Add indexes for performance (without PostGIS spatial indexes)
CREATE INDEX idx_community_reports_location_lat ON community_reports (latitude);
CREATE INDEX idx_community_reports_location_lng ON community_reports (longitude);
CREATE INDEX idx_community_reports_status ON community_reports (status);
CREATE INDEX idx_community_reports_priority ON community_reports (priority);

CREATE INDEX idx_satellite_analyses_location_lat ON satellite_analyses (latitude);
CREATE INDEX idx_satellite_analyses_location_lng ON satellite_analyses (longitude);
CREATE INDEX idx_satellite_analyses_status ON satellite_analyses (status);

CREATE INDEX idx_evacuation_plans_threat ON evacuation_plans (threat_id);

CREATE INDEX idx_notifications_status ON notifications (status);
CREATE INDEX idx_notifications_created ON notifications (created_at DESC);

CREATE INDEX idx_threat_predictions_location_lat ON threat_predictions (latitude);
CREATE INDEX idx_threat_predictions_location_lng ON threat_predictions (longitude);
CREATE INDEX idx_threat_predictions_expires ON threat_predictions (expires_at);

CREATE INDEX idx_alert_subscribers_location_lat ON alert_subscribers (latitude);
CREATE INDEX idx_alert_subscribers_location_lng ON alert_subscribers (longitude);
CREATE INDEX idx_alert_subscribers_active ON alert_subscribers (active);

-- Add source tracking to threats table
ALTER TABLE threats ADD COLUMN source TEXT DEFAULT 'system';
ALTER TABLE threats ADD COLUMN source_id BIGINT;

-- Insert sample data for subscribers
INSERT INTO alert_subscribers (name, phone_number, email, latitude, longitude, address, preferences) VALUES
  ('John Doe', '+918888888888', 'john@example.com', 18.9220, 72.8347, 'Mumbai Harbor Area', 
   '{"sms_alerts": true, "email_alerts": true, "push_alerts": false, "alert_types": ["warning", "emergency"]}'),
  ('Jane Smith', '+919999999999', 'jane@example.com', 15.2993, 74.1240, 'Goa Beach Resort', 
   '{"sms_alerts": true, "email_alerts": false, "push_alerts": true, "alert_types": ["warning", "watch", "emergency"]}'),
  ('Raj Patel', '+917777777777', 'raj@example.com', 13.0827, 80.2707, 'Chennai Marina', 
   '{"sms_alerts": false, "email_alerts": true, "push_alerts": true, "alert_types": ["emergency"]}');
