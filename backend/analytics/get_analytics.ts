import { api, Query } from "encore.dev/api";
import { threatDB } from "../threat/db";

export interface AnalyticsRequest {
  start_date?: Query<string>;
  end_date?: Query<string>;
  region?: Query<string>;
}

export interface ThreatAnalytics {
  historical_threats: {
    date: string;
    threat_type: string;
    severity: string;
    count: number;
    avg_confidence: number;
  }[];
  seasonal_trends: {
    month: number;
    threat_type: string;
    total_count: number;
    avg_severity_score: number;
  }[];
  frequency_analysis: {
    threat_type: string;
    total_occurrences: number;
    avg_confidence: number;
    peak_month: number;
    severity_distribution: {
      low: number;
      medium: number;
      high: number;
      critical: number;
    };
  }[];
  regional_patterns: {
    region_code: string;
    threat_type: string;
    total_threats: number;
    most_common_severity: string;
  }[];
  escalation_patterns: {
    threat_type: string;
    auto_escalations: number;
    manual_escalations: number;
    avg_escalation_time_hours: number;
  }[];
}

// Get comprehensive threat analytics and patterns
export const getThreatAnalytics = api<AnalyticsRequest, ThreatAnalytics>(
  { expose: true, method: "GET", path: "/threats" },
  async ({ start_date, end_date, region }) => {
    const startDate = start_date || new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endDate = end_date || new Date().toISOString().split('T')[0];

    // Historical threats data
    let historicalQuery = `
      SELECT date, threat_type, severity, count, avg_confidence
      FROM threat_analytics
      WHERE date BETWEEN $1 AND $2
    `;
    const historicalParams = [startDate, endDate];

    if (region) {
      historicalQuery += ` AND region_code = $3`;
      historicalParams.push(region);
    }

    historicalQuery += ` ORDER BY date DESC`;

    const historicalThreats = await threatDB.rawQueryAll(historicalQuery, ...historicalParams);

    // Seasonal trends
    const seasonalTrends = await threatDB.queryAll`
      SELECT 
        EXTRACT(MONTH FROM date) as month,
        threat_type,
        SUM(count) as total_count,
        AVG(CASE 
          WHEN severity = 'low' THEN 1
          WHEN severity = 'medium' THEN 2
          WHEN severity = 'high' THEN 3
          WHEN severity = 'critical' THEN 4
          ELSE 1
        END) as avg_severity_score
      FROM threat_analytics
      WHERE date BETWEEN ${startDate} AND ${endDate}
      GROUP BY EXTRACT(MONTH FROM date), threat_type
      ORDER BY month, threat_type
    `;

    // Frequency analysis
    const frequencyAnalysis = await threatDB.queryAll`
      SELECT 
        threat_type,
        SUM(count) as total_occurrences,
        AVG(avg_confidence) as avg_confidence,
        MODE() WITHIN GROUP (ORDER BY EXTRACT(MONTH FROM date)) as peak_month,
        SUM(CASE WHEN severity = 'low' THEN count ELSE 0 END) as low_count,
        SUM(CASE WHEN severity = 'medium' THEN count ELSE 0 END) as medium_count,
        SUM(CASE WHEN severity = 'high' THEN count ELSE 0 END) as high_count,
        SUM(CASE WHEN severity = 'critical' THEN count ELSE 0 END) as critical_count
      FROM threat_analytics
      WHERE date BETWEEN ${startDate} AND ${endDate}
      GROUP BY threat_type
      ORDER BY total_occurrences DESC
    `;

    // Regional patterns
    const regionalPatterns = await threatDB.queryAll`
      SELECT 
        region_code,
        threat_type,
        SUM(count) as total_threats,
        MODE() WITHIN GROUP (ORDER BY severity) as most_common_severity
      FROM threat_analytics
      WHERE date BETWEEN ${startDate} AND ${endDate}
      AND region_code IS NOT NULL
      GROUP BY region_code, threat_type
      ORDER BY total_threats DESC
    `;

    // Escalation patterns
    const escalationPatterns = await threatDB.queryAll`
      SELECT 
        t.type as threat_type,
        COUNT(CASE WHEN te.auto_escalated = true THEN 1 END) as auto_escalations,
        COUNT(CASE WHEN te.auto_escalated = false THEN 1 END) as manual_escalations,
        AVG(EXTRACT(EPOCH FROM (te.escalated_at - t.predicted_at)) / 3600) as avg_escalation_time_hours
      FROM threat_escalations te
      JOIN threats t ON te.threat_id = t.id
      WHERE te.escalated_at BETWEEN ${startDate} AND ${endDate}
      GROUP BY t.type
      ORDER BY auto_escalations DESC
    `;

    return {
      historical_threats: historicalThreats.map((row: any) => ({
        date: row.date,
        threat_type: row.threat_type,
        severity: row.severity,
        count: row.count,
        avg_confidence: row.avg_confidence
      })),
      seasonal_trends: seasonalTrends.map((row: any) => ({
        month: row.month,
        threat_type: row.threat_type,
        total_count: row.total_count,
        avg_severity_score: row.avg_severity_score
      })),
      frequency_analysis: frequencyAnalysis.map((row: any) => ({
        threat_type: row.threat_type,
        total_occurrences: row.total_occurrences,
        avg_confidence: row.avg_confidence,
        peak_month: row.peak_month,
        severity_distribution: {
          low: row.low_count || 0,
          medium: row.medium_count || 0,
          high: row.high_count || 0,
          critical: row.critical_count || 0
        }
      })),
      regional_patterns: regionalPatterns.map((row: any) => ({
        region_code: row.region_code,
        threat_type: row.threat_type,
        total_threats: row.total_threats,
        most_common_severity: row.most_common_severity
      })),
      escalation_patterns: escalationPatterns.map((row: any) => ({
        threat_type: row.threat_type,
        auto_escalations: row.auto_escalations || 0,
        manual_escalations: row.manual_escalations || 0,
        avg_escalation_time_hours: row.avg_escalation_time_hours || 0
      }))
    };
  }
);
