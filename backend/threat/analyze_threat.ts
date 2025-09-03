import { api } from "encore.dev/api";
import { threatDB } from "./db";
import { secret } from "encore.dev/config";

const geminiAPIKey = secret("GeminiAPIKey");

export interface AnalyzeThreatRequest {
  threat_id: number;
}

export interface ThreatAnalysis {
  summary: string;
  recommendations: string[];
  severity_assessment: string;
  immediate_actions: string[];
}

// Analyzes a threat using AI/ML models and provides actionable insights.
export const analyzeThreat = api<AnalyzeThreatRequest, ThreatAnalysis>(
  { expose: true, method: "POST", path: "/analyze/:threat_id" },
  async ({ threat_id }) => {
    // Get threat details
    const threat = await threatDB.queryRow`
      SELECT * FROM threats WHERE id = ${threat_id}
    `;

    if (!threat) {
      throw new Error("Threat not found");
    }

    // Get related sensor data (simplified distance calculation without PostGIS)
    const sensorData = await threatDB.queryAll`
      SELECT sr.reading_type, sr.value, sr.unit, sr.timestamp, s.name as sensor_name,
             s.latitude, s.longitude
      FROM sensor_readings sr
      JOIN sensors s ON sr.sensor_id = s.id
      WHERE sr.timestamp > NOW() - INTERVAL '24 hours'
      ORDER BY sr.timestamp DESC
      LIMIT 50
    `;

    // Filter sensors by approximate distance (simplified)
    const filteredSensorData = sensorData.filter(sensor => {
      const latDiff = Math.abs(sensor.latitude - threat.latitude);
      const lngDiff = Math.abs(sensor.longitude - threat.longitude);
      const approxDistance = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);
      return approxDistance < (threat.radius_km * 0.01); // Rough approximation
    });

    // Generate AI analysis
    const analysis = await generateAIAnalysis(threat, filteredSensorData);

    // Update threat with analysis
    await threatDB.exec`
      UPDATE threats 
      SET ai_analysis = ${analysis.summary}, 
          recommendations = ${analysis.recommendations.join('; ')}
      WHERE id = ${threat_id}
    `;

    return analysis;
  }
);

async function generateAIAnalysis(threat: any, sensorData: any[]): Promise<ThreatAnalysis> {
  const prompt = `
    Analyze this coastal threat:
    
    Threat Type: ${threat.type}
    Severity: ${threat.severity}
    Location: ${threat.latitude}, ${threat.longitude}
    Description: ${threat.description}
    Confidence: ${threat.confidence_score}
    
    Recent Sensor Data:
    ${sensorData.map(d => `${d.sensor_name}: ${d.reading_type} = ${d.value} ${d.unit}`).join('\n')}
    
    Provide:
    1. A brief threat summary
    2. Specific recommendations for authorities
    3. Severity assessment justification
    4. Immediate actions required
    
    Format as JSON with keys: summary, recommendations (array), severity_assessment, immediate_actions (array)
  `;

  try {
    // Use Gemini API for analysis
    const analysis = await callGeminiAPI(prompt);
    return analysis;
  } catch (error) {
    console.error('Gemini API error:', error);
    // Fallback analysis
    return generateMockAnalysis(threat.type, threat.severity);
  }
}

async function callGeminiAPI(prompt: string): Promise<ThreatAnalysis> {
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
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 1024,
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
    // Try to parse JSON response
    const jsonMatch = generatedText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsedResponse = JSON.parse(jsonMatch[0]);
      return {
        summary: parsedResponse.summary || 'AI analysis completed',
        recommendations: Array.isArray(parsedResponse.recommendations) ? parsedResponse.recommendations : ['Monitor situation closely'],
        severity_assessment: parsedResponse.severity_assessment || 'Assessment pending',
        immediate_actions: Array.isArray(parsedResponse.immediate_actions) ? parsedResponse.immediate_actions : ['Alert authorities']
      };
    }
  } catch (parseError) {
    console.error('Error parsing Gemini response:', parseError);
  }

  // If JSON parsing fails, extract information from text
  return parseTextResponse(generatedText);
}

function parseTextResponse(text: string): ThreatAnalysis {
  const lines = text.split('\n').filter(line => line.trim());
  
  return {
    summary: lines.find(line => line.toLowerCase().includes('summary')) || 'Coastal threat detected requiring assessment',
    recommendations: lines.filter(line => line.toLowerCase().includes('recommend') || line.includes('•') || line.includes('-')).slice(0, 4),
    severity_assessment: lines.find(line => line.toLowerCase().includes('severity')) || 'Severity assessment in progress',
    immediate_actions: lines.filter(line => line.toLowerCase().includes('action') || line.toLowerCase().includes('immediate')).slice(0, 3)
  };
}

function generateMockAnalysis(threatType: string, severity: string): ThreatAnalysis {
  const analyses = {
    storm_surge: {
      summary: "Storm surge threat detected with elevated sea levels and strong wind patterns. Coastal flooding risk is elevated for low-lying areas.",
      recommendations: [
        "Issue evacuation advisories for vulnerable coastal communities",
        "Deploy emergency response teams to high-risk zones",
        "Activate flood barriers and pumping systems",
        "Coordinate with maritime authorities for vessel safety"
      ],
      severity_assessment: "High severity due to combination of meteorological factors and vulnerable coastal infrastructure",
      immediate_actions: [
        "Alert emergency services",
        "Notify coastal residents",
        "Monitor tide gauge readings",
        "Prepare evacuation routes"
      ]
    },
    algal_bloom: {
      summary: "Harmful algal bloom formation detected based on water quality parameters. Potential threat to marine ecosystem and human health.",
      recommendations: [
        "Issue water quality advisories",
        "Restrict fishing and recreational activities",
        "Monitor dissolved oxygen levels",
        "Investigate nutrient pollution sources"
      ],
      severity_assessment: "Medium severity with potential for ecosystem disruption and economic impact",
      immediate_actions: [
        "Sample water for toxin analysis",
        "Notify fishing communities",
        "Monitor marine life health",
        "Issue public health warnings"
      ]
    },
    erosion: {
      summary: "Accelerated coastal erosion detected through satellite imagery analysis. Infrastructure and habitat loss risk identified.",
      recommendations: [
        "Assess structural integrity of coastal infrastructure",
        "Implement erosion control measures",
        "Relocate critical assets if necessary",
        "Monitor erosion progression"
      ],
      severity_assessment: "Medium to long-term threat requiring strategic intervention",
      immediate_actions: [
        "Conduct site inspection",
        "Document erosion extent",
        "Evaluate protection options",
        "Engage coastal engineers"
      ]
    }
  };

  return analyses[threatType as keyof typeof analyses] || {
    summary: "Unspecified coastal threat detected requiring immediate assessment",
    recommendations: ["Conduct detailed threat assessment", "Deploy monitoring resources"],
    severity_assessment: "Requires further analysis",
    immediate_actions: ["Investigate threat parameters", "Activate monitoring protocols"]
  };
}
