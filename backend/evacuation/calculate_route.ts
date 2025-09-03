import { api } from "encore.dev/api";
import { threatDB } from "../threat/db";

export interface EvacuationRequest {
  threat_id: number;
  population_zones: {
    latitude: number;
    longitude: number;
    population_count: number;
    zone_name: string;
  }[];
}

export interface EvacuationRoute {
  zone_name: string;
  route_points: {
    latitude: number;
    longitude: number;
    instruction: string;
  }[];
  estimated_time_minutes: number;
  capacity: number;
  priority: number;
}

export interface EvacuationPlan {
  threat_id: number;
  total_population: number;
  evacuation_routes: EvacuationRoute[];
  safe_zones: {
    name: string;
    latitude: number;
    longitude: number;
    capacity: number;
  }[];
  estimated_completion_time: number;
  critical_instructions: string[];
}

// Calculates optimal evacuation routes based on threat location and population density.
export const calculateEvacuationRoute = api<EvacuationRequest, EvacuationPlan>(
  { expose: true, method: "POST", path: "/calculate-route" },
  async ({ threat_id, population_zones }) => {
    // Get threat details
    const threat = await threatDB.queryRow`
      SELECT * FROM threats WHERE id = ${threat_id}
    `;

    if (!threat) {
      throw new Error("Threat not found");
    }

    // Calculate safe zones (areas outside threat radius)
    const safeZones = [
      {
        name: "Emergency Shelter A",
        latitude: threat.latitude + 0.1,
        longitude: threat.longitude + 0.1,
        capacity: 1000
      },
      {
        name: "Emergency Shelter B", 
        latitude: threat.latitude - 0.1,
        longitude: threat.longitude - 0.1,
        capacity: 800
      },
      {
        name: "Community Center",
        latitude: threat.latitude + 0.05,
        longitude: threat.longitude - 0.08,
        capacity: 500
      }
    ];

    // Generate evacuation routes for each population zone
    const evacuationRoutes: EvacuationRoute[] = [];
    let totalPopulation = 0;

    for (const zone of population_zones) {
      totalPopulation += zone.population_count;
      
      // Find nearest safe zone
      const nearestSafeZone = findNearestSafeZone(zone, safeZones, threat);
      
      // Generate route points
      const routePoints = generateRoutePoints(zone, nearestSafeZone, threat);
      
      // Calculate priority based on distance from threat and population
      const distanceFromThreat = calculateDistance(
        zone.latitude, zone.longitude,
        threat.latitude, threat.longitude
      );
      
      const priority = calculatePriority(distanceFromThreat, zone.population_count, threat.severity);
      
      evacuationRoutes.push({
        zone_name: zone.zone_name,
        route_points: routePoints,
        estimated_time_minutes: Math.round(distanceFromThreat * 10 + (zone.population_count / 100)),
        capacity: zone.population_count,
        priority: priority
      });
    }

    // Sort routes by priority (highest first)
    evacuationRoutes.sort((a, b) => b.priority - a.priority);

    // Generate critical instructions
    const criticalInstructions = generateCriticalInstructions(threat, totalPopulation);

    // Calculate total estimated completion time
    const estimatedCompletionTime = Math.max(...evacuationRoutes.map(r => r.estimated_time_minutes));

    // Store evacuation plan
    await storeEvacuationPlan({
      threat_id,
      total_population: totalPopulation,
      evacuation_routes: evacuationRoutes,
      safe_zones: safeZones,
      estimated_completion_time: estimatedCompletionTime,
      critical_instructions: criticalInstructions
    });

    return {
      threat_id,
      total_population: totalPopulation,
      evacuation_routes: evacuationRoutes,
      safe_zones: safeZones,
      estimated_completion_time: estimatedCompletionTime,
      critical_instructions: criticalInstructions
    };
  }
);

function findNearestSafeZone(zone: any, safeZones: any[], threat: any) {
  let nearest = safeZones[0];
  let minDistance = calculateDistance(zone.latitude, zone.longitude, nearest.latitude, nearest.longitude);

  for (const safeZone of safeZones) {
    const distance = calculateDistance(zone.latitude, zone.longitude, safeZone.latitude, safeZone.longitude);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = safeZone;
    }
  }

  return nearest;
}

function generateRoutePoints(zone: any, safeZone: any, threat: any) {
  const routePoints = [];

  // Start point
  routePoints.push({
    latitude: zone.latitude,
    longitude: zone.longitude,
    instruction: `Evacuate from ${zone.zone_name} immediately`
  });

  // Avoid threat area by taking detour if necessary
  const midLat = (zone.latitude + safeZone.latitude) / 2;
  const midLng = (zone.longitude + safeZone.longitude) / 2;
  
  // Add waypoint away from threat
  const avoidanceLat = midLat + (threat.latitude > midLat ? -0.02 : 0.02);
  const avoidanceLng = midLng + (threat.longitude > midLng ? -0.02 : 0.02);
  
  routePoints.push({
    latitude: avoidanceLat,
    longitude: avoidanceLng,
    instruction: "Follow designated evacuation route, avoid threat area"
  });

  // End point
  routePoints.push({
    latitude: safeZone.latitude,
    longitude: safeZone.longitude,
    instruction: `Arrive at ${safeZone.name} and check in with authorities`
  });

  return routePoints;
}

function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function calculatePriority(distance: number, population: number, severity: string): number {
  const severityMultiplier = {
    low: 1,
    medium: 2,
    high: 3,
    critical: 4
  };

  const basePriority = population / 100;
  const distanceWeight = Math.max(1, 10 - distance); // Closer = higher priority
  const severityWeight = severityMultiplier[severity as keyof typeof severityMultiplier] || 2;

  return Math.round(basePriority * distanceWeight * severityWeight);
}

function generateCriticalInstructions(threat: any, totalPopulation: number): string[] {
  const instructions = [
    "Follow official evacuation orders immediately",
    "Take essential items only (medications, documents, water)",
    "Stay tuned to emergency broadcasts for updates"
  ];

  if (threat.type === 'storm_surge') {
    instructions.push("Move to higher ground immediately");
    instructions.push("Avoid flooded roads and low-lying areas");
  } else if (threat.type === 'algal_bloom') {
    instructions.push("Avoid contact with water");
    instructions.push("Keep pets and livestock away from affected areas");
  } else if (threat.type === 'erosion') {
    instructions.push("Stay away from cliff edges and unstable coastal areas");
  }

  if (totalPopulation > 1000) {
    instructions.push("Expect heavy traffic, allow extra travel time");
    instructions.push("Assist elderly and disabled neighbors if possible");
  }

  return instructions;
}

async function storeEvacuationPlan(plan: EvacuationPlan) {
  await threatDB.exec`
    INSERT INTO evacuation_plans (threat_id, total_population, routes_data, estimated_completion_time, created_at)
    VALUES (${plan.threat_id}, ${plan.total_population}, ${JSON.stringify(plan)}, ${plan.estimated_completion_time}, NOW())
  `;
}
