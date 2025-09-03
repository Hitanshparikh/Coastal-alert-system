import { api } from "encore.dev/api";
import { threatDB } from "../threat/db";

export interface SatelliteImageryRequest {
  image_url: string;
  location: {
    latitude: number;
    longitude: number;
    area_name: string;
  };
  capture_date: Date;
  previous_image_url?: string;
  previous_capture_date?: Date;
}

export interface ErosionAnalysis {
  shoreline_change_meters: number;
  erosion_rate_per_year: number;
  affected_area_km2: number;
  severity: "low" | "medium" | "high" | "critical";
  confidence_score: number;
  change_points: {
    latitude: number;
    longitude: number;
    change_meters: number;
  }[];
}

export interface SatelliteAnalysisResponse {
  analysis_id: number;
  erosion_detected: boolean;
  analysis: ErosionAnalysis | null;
  threat_created: boolean;
  threat_id?: number;
  processing_time_seconds: number;
}

// Processes satellite imagery to detect coastal erosion and shoreline changes.
export const analyzeSatelliteImagery = api<SatelliteImageryRequest, SatelliteAnalysisResponse>(
  { expose: true, method: "POST", path: "/analyze" },
  async (request) => {
    const startTime = Date.now();

    // Store analysis record
    const analysisResult = await threatDB.queryRow`
      INSERT INTO satellite_analyses (
        image_url, latitude, longitude, area_name, capture_date,
        previous_image_url, previous_capture_date, status
      ) VALUES (
        ${request.image_url}, ${request.location.latitude}, ${request.location.longitude},
        ${request.location.area_name}, ${request.capture_date},
        ${request.previous_image_url || null}, ${request.previous_capture_date || null}, 'processing'
      ) RETURNING id
    `;

    const analysisId = analysisResult?.id;

    try {
      // Simulate satellite image processing
      const analysis = await processSatelliteImage(request);
      
      // Update analysis with results
      await threatDB.exec`
        UPDATE satellite_analyses 
        SET analysis_data = ${JSON.stringify(analysis)},
            erosion_detected = ${analysis !== null},
            status = 'completed'
        WHERE id = ${analysisId}
      `;

      let threatCreated = false;
      let threatId;

      // Create threat if significant erosion detected
      if (analysis && analysis.severity !== 'low') {
        const threatResult = await createErosionThreat(request.location, analysis);
        threatCreated = true;
        threatId = threatResult;
      }

      const processingTime = (Date.now() - startTime) / 1000;

      return {
        analysis_id: analysisId,
        erosion_detected: analysis !== null,
        analysis,
        threat_created: threatCreated,
        threat_id: threatId,
        processing_time_seconds: processingTime
      };

    } catch (error) {
      console.error('Satellite analysis failed:', error);
      
      await threatDB.exec`
        UPDATE satellite_analyses 
        SET status = 'failed', error_message = ${error.message}
        WHERE id = ${analysisId}
      `;

      throw error;
    }
  }
);

async function processSatelliteImage(request: SatelliteImageryRequest): Promise<ErosionAnalysis | null> {
  // Simulate image processing algorithms
  await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate processing time

  // Mock erosion detection based on location and random factors
  const hasErosion = Math.random() > 0.6; // 40% chance of detecting erosion
  
  if (!hasErosion) {
    return null;
  }

  // Generate realistic erosion data
  const shorelineChange = -2 - Math.random() * 8; // -2 to -10 meters (negative = erosion)
  const timeDiffYears = request.previous_capture_date 
    ? (request.capture_date.getTime() - request.previous_capture_date.getTime()) / (365.25 * 24 * 60 * 60 * 1000)
    : 1;
  
  const erosionRate = Math.abs(shorelineChange / timeDiffYears);
  const affectedArea = Math.random() * 0.5 + 0.1; // 0.1 to 0.6 km²

  // Determine severity
  let severity: "low" | "medium" | "high" | "critical";
  if (erosionRate > 8) severity = "critical";
  else if (erosionRate > 5) severity = "high";
  else if (erosionRate > 2) severity = "medium";
  else severity = "low";

  // Generate change points along the shoreline
  const changePoints = [];
  const numPoints = 5 + Math.floor(Math.random() * 10);
  
  for (let i = 0; i < numPoints; i++) {
    changePoints.push({
      latitude: request.location.latitude + (Math.random() - 0.5) * 0.01,
      longitude: request.location.longitude + (Math.random() - 0.5) * 0.01,
      change_meters: shorelineChange * (0.5 + Math.random())
    });
  }

  return {
    shoreline_change_meters: shorelineChange,
    erosion_rate_per_year: erosionRate,
    affected_area_km2: affectedArea,
    severity,
    confidence_score: 0.7 + Math.random() * 0.25,
    change_points: changePoints
  };
}

async function createErosionThreat(location: any, analysis: ErosionAnalysis): Promise<number> {
  const description = `Satellite analysis detected coastal erosion at ${location.area_name}. ` +
    `Shoreline retreated by ${Math.abs(analysis.shoreline_change_meters).toFixed(1)}m. ` +
    `Erosion rate: ${analysis.erosion_rate_per_year.toFixed(1)}m/year. ` +
    `Affected area: ${analysis.affected_area_km2.toFixed(2)}km².`;

  const result = await threatDB.queryRow`
    INSERT INTO threats (
      type, severity, latitude, longitude, radius_km, description,
      confidence_score, source, active
    ) VALUES (
      'erosion', ${analysis.severity}, ${location.latitude}, ${location.longitude},
      ${Math.sqrt(analysis.affected_area_km2) * 1000}, ${description},
      ${analysis.confidence_score}, 'satellite_analysis', true
    ) RETURNING id
  `;

  return result?.id;
}
