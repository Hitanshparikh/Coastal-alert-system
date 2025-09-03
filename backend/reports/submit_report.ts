import { api } from "encore.dev/api";
import { threatDB } from "../threat/db";
import { secret } from "encore.dev/config";

const geminiAPIKey = secret("GeminiAPIKey");

export interface CommunityReportRequest {
  reporter_name: string;
  reporter_contact: string;
  location: {
    latitude: number;
    longitude: number;
    description: string;
  };
  observation_type: "water_discoloration" | "unusual_waves" | "debris" | "erosion" | "pollution" | "other";
  description: string;
  severity_estimate: "low" | "medium" | "high";
  photos?: string[]; // Base64 encoded images
  timestamp: Date;
}

export interface ReportValidation {
  is_valid: boolean;
  confidence_score: number;
  threat_type?: string;
  priority: "low" | "medium" | "high" | "urgent";
  ai_assessment: string;
  recommended_actions: string[];
}

export interface CommunityReportResponse {
  report_id: number;
  validation: ReportValidation;
  status: "submitted" | "validated" | "investigating" | "resolved";
  message: string;
}

// Accepts community reports of coastal conditions and validates them with AI.
export const submitCommunityReport = api<CommunityReportRequest, CommunityReportResponse>(
  { expose: true, method: "POST", path: "/submit" },
  async (request) => {
    // Store the initial report
    const reportResult = await threatDB.queryRow`
      INSERT INTO community_reports (
        reporter_name, reporter_contact, latitude, longitude, location_description,
        observation_type, description, severity_estimate, photos_data, timestamp, status
      ) VALUES (
        ${request.reporter_name}, ${request.reporter_contact}, 
        ${request.location.latitude}, ${request.location.longitude}, ${request.location.description},
        ${request.observation_type}, ${request.description}, ${request.severity_estimate},
        ${JSON.stringify(request.photos || [])}, ${request.timestamp}, 'submitted'
      ) RETURNING id
    `;

    const reportId = reportResult?.id;

    // Validate report with AI
    const validation = await validateReport(request);

    // Update report with validation results
    await threatDB.exec`
      UPDATE community_reports 
      SET validation_score = ${validation.confidence_score},
          ai_assessment = ${validation.ai_assessment},
          priority = ${validation.priority},
          status = ${validation.is_valid ? 'validated' : 'submitted'}
      WHERE id = ${reportId}
    `;

    // If high priority and valid, create a potential threat
    if (validation.is_valid && validation.priority === 'urgent') {
      await createThreatFromReport(request, validation, reportId);
    }

    return {
      report_id: reportId,
      validation,
      status: validation.is_valid ? 'validated' : 'submitted',
      message: validation.is_valid 
        ? "Report validated and submitted for investigation"
        : "Report received and pending review"
    };
  }
);

async function validateReport(report: CommunityReportRequest): Promise<ReportValidation> {
  const prompt = `
    Analyze this community report of coastal conditions:
    
    Type: ${report.observation_type}
    Location: ${report.location.latitude}, ${report.location.longitude} (${report.location.description})
    Reporter estimate: ${report.severity_estimate}
    Description: ${report.description}
    
    Assess:
    1. Is this a valid environmental threat? (true/false)
    2. Confidence in assessment (0.0-1.0)
    3. What type of threat is this? (storm_surge, algal_bloom, erosion, pollution, or none)
    4. Priority level (low, medium, high, urgent)
    5. Brief assessment explanation
    6. Recommended immediate actions
    
    Format as JSON with keys: is_valid, confidence_score, threat_type, priority, ai_assessment, recommended_actions (array)
  `;

  try {
    const validation = await callGeminiForValidation(prompt);
    return validation;
  } catch (error) {
    console.error('AI validation error:', error);
    // Fallback validation
    return generateFallbackValidation(report);
  }
}

async function callGeminiForValidation(prompt: string): Promise<ReportValidation> {
  const apiKey = geminiAPIKey();
  
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: prompt
        }]
      }],
      generationConfig: {
        temperature: 0.3,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 512,
      }
    })
  });

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const data = await response.json();
  const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!generatedText) {
    throw new Error('No response from Gemini API');
  }

  try {
    const jsonMatch = generatedText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsedResponse = JSON.parse(jsonMatch[0]);
      return {
        is_valid: parsedResponse.is_valid || false,
        confidence_score: parsedResponse.confidence_score || 0.5,
        threat_type: parsedResponse.threat_type,
        priority: parsedResponse.priority || 'low',
        ai_assessment: parsedResponse.ai_assessment || 'Community report under review',
        recommended_actions: Array.isArray(parsedResponse.recommended_actions) 
          ? parsedResponse.recommended_actions 
          : ['Monitor situation', 'Verify with local authorities']
      };
    }
  } catch (parseError) {
    console.error('Error parsing validation response:', parseError);
  }

  throw new Error('Could not parse AI validation response');
}

function generateFallbackValidation(report: CommunityReportRequest): ReportValidation {
  const severityMap = {
    low: 'low',
    medium: 'medium', 
    high: 'high'
  };

  const typeMap = {
    water_discoloration: 'algal_bloom',
    unusual_waves: 'storm_surge',
    erosion: 'erosion',
    pollution: 'pollution',
    debris: 'pollution',
    other: undefined
  };

  return {
    is_valid: true,
    confidence_score: 0.6,
    threat_type: typeMap[report.observation_type as keyof typeof typeMap],
    priority: severityMap[report.severity_estimate as keyof typeof severityMap] as any,
    ai_assessment: "Report received and flagged for manual review",
    recommended_actions: [
      "Verify report with local authorities",
      "Monitor area for additional signs",
      "Document with photos if safe to do so"
    ]
  };
}

async function createThreatFromReport(report: CommunityReportRequest, validation: ReportValidation, reportId: number) {
  if (!validation.threat_type) return;

  await threatDB.exec`
    INSERT INTO threats (
      type, severity, latitude, longitude, radius_km, description, 
      confidence_score, source, source_id, active
    ) VALUES (
      ${validation.threat_type}, ${validation.priority}, 
      ${report.location.latitude}, ${report.location.longitude}, 5.0,
      ${'Community-reported: ' + report.description},
      ${validation.confidence_score}, 'community_report', ${reportId}, true
    )
  `;
}
