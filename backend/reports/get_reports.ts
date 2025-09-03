import { api, Query } from "encore.dev/api";
import { threatDB } from "../threat/db";

export interface GetReportsRequest {
  status?: Query<string>;
  priority?: Query<string>;
  limit?: Query<number>;
}

export interface CommunityReport {
  id: number;
  reporter_name: string;
  reporter_contact: string;
  latitude: number;
  longitude: number;
  location_description: string;
  observation_type: string;
  description: string;
  severity_estimate: string;
  validation_score: number;
  ai_assessment: string;
  priority: string;
  status: string;
  timestamp: Date;
  created_at: Date;
}

export interface GetReportsResponse {
  reports: CommunityReport[];
  total_count: number;
}

// Retrieves community reports with filtering options.
export const getCommunityReports = api<GetReportsRequest, GetReportsResponse>(
  { expose: true, method: "GET", path: "/reports" },
  async ({ status, priority, limit = 50 }) => {
    let query = `
      SELECT * FROM community_reports 
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status) {
      query += ` AND status = $${params.length + 1}`;
      params.push(status);
    }

    if (priority) {
      query += ` AND priority = $${params.length + 1}`;
      params.push(priority);
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1}`;
    params.push(limit);

    const reports = await threatDB.rawQueryAll(query, ...params);

    const countQuery = `
      SELECT COUNT(*) as total FROM community_reports
      WHERE 1=1
      ${status ? ' AND status = $1' : ''}
      ${priority ? ` AND priority = $${status ? '2' : '1'}` : ''}
    `;

    const countParams = [];
    if (status) countParams.push(status);
    if (priority) countParams.push(priority);

    const countResult = await threatDB.rawQueryRow(countQuery, ...countParams);

    return {
      reports: reports as CommunityReport[],
      total_count: countResult?.total || 0
    };
  }
);
