import { api, Query } from "encore.dev/api";
import { threatDB } from "../threat/db";

export interface GetSubscribersRequest {
  location_filter?: Query<string>; // "lat,lng,radius_km"
  active_only?: Query<boolean>;
  limit?: Query<number>;
}

export interface Subscriber {
  id: number;
  name: string;
  phone_number: string | null;
  email: string | null;
  latitude: number;
  longitude: number;
  address: string | null;
  preferences: any;
  active: boolean;
  created_at: Date;
}

export interface GetSubscribersResponse {
  subscribers: Subscriber[];
  total_count: number;
}

// Retrieves alert subscribers with optional location filtering.
export const getSubscribers = api<GetSubscribersRequest, GetSubscribersResponse>(
  { expose: true, method: "GET", path: "/subscribers" },
  async ({ location_filter, active_only = true, limit = 100 }) => {
    let query = `SELECT * FROM alert_subscribers WHERE 1=1`;
    const params: any[] = [];

    if (active_only) {
      query += ` AND active = true`;
    }

    if (location_filter) {
      const [lat, lng, radius] = location_filter.split(',').map(Number);
      
      // Simple bounding box calculation instead of PostGIS
      const latRange = radius / 111; // Approximate degrees per km for latitude
      const lngRange = radius / (111 * Math.cos(lat * Math.PI / 180)); // Approximate degrees per km for longitude
      
      query += ` AND latitude BETWEEN $${params.length + 1} AND $${params.length + 2}
                 AND longitude BETWEEN $${params.length + 3} AND $${params.length + 4}`;
      params.push(lat - latRange, lat + latRange, lng - lngRange, lng + lngRange);
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1}`;
    params.push(limit);

    const subscribers = await threatDB.rawQueryAll(query, ...params);

    // Get total count
    let countQuery = `SELECT COUNT(*) as total FROM alert_subscribers WHERE 1=1`;
    const countParams: any[] = [];

    if (active_only) {
      countQuery += ` AND active = true`;
    }

    if (location_filter) {
      const [lat, lng, radius] = location_filter.split(',').map(Number);
      const latRange = radius / 111;
      const lngRange = radius / (111 * Math.cos(lat * Math.PI / 180));
      
      countQuery += ` AND latitude BETWEEN $${countParams.length + 1} AND $${countParams.length + 2}
                      AND longitude BETWEEN $${countParams.length + 3} AND $${countParams.length + 4}`;
      countParams.push(lat - latRange, lat + latRange, lng - lngRange, lng + lngRange);
    }

    const countResult = await threatDB.rawQueryRow(countQuery, ...countParams);

    return {
      subscribers: subscribers as Subscriber[],
      total_count: countResult?.total || 0
    };
  }
);
