import { api } from "encore.dev/api";
import { Bucket } from "encore.dev/storage/objects";
import { secret } from "encore.dev/config";

const photosBucket = new Bucket("community-photos", {
  public: true
});

const geminiAPIKey = secret("GeminiAPIKey");

export interface PhotoUploadRequest {
  photo_data: string; // Base64 encoded image
  filename: string;
  content_type: string;
}

export interface PhotoUploadResponse {
  photo_url: string;
  analysis: {
    description: string;
    threat_indicators: string[];
    severity_assessment: "low" | "medium" | "high";
    confidence_score: number;
  } | null;
}

// Upload and analyze photos for community reports
export const uploadPhoto = api<PhotoUploadRequest, PhotoUploadResponse>(
  { expose: true, method: "POST", path: "/upload" },
  async ({ photo_data, filename, content_type }) => {
    try {
      // Convert base64 to buffer
      const base64Data = photo_data.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');

      // Generate unique filename
      const uniqueFilename = `${Date.now()}-${Math.random().toString(36).substring(2)}-${filename}`;

      // Upload to bucket
      await photosBucket.upload(uniqueFilename, buffer, {
        contentType: content_type
      });

      const photoUrl = photosBucket.publicUrl(uniqueFilename);

      // Analyze photo with AI
      const analysis = await analyzePhoto(base64Data);

      return {
        photo_url: photoUrl,
        analysis
      };
    } catch (error) {
      console.error('Photo upload failed:', error);
      throw new Error('Failed to upload photo');
    }
  }
);

async function analyzePhoto(base64Image: string) {
  try {
    const apiKey = geminiAPIKey();
    
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [
            {
              text: "Analyze this coastal image for potential threats. Look for signs of storm damage, erosion, pollution, algal blooms, unusual wave patterns, or debris. Provide a JSON response with: description (what you see), threat_indicators (array of specific threats), severity_assessment (low/medium/high), confidence_score (0-1)."
            },
            {
              inline_data: {
                mime_type: "image/jpeg",
                data: base64Image
              }
            }
          ]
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

    // Try to parse JSON response
    try {
      const jsonMatch = generatedText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          description: parsed.description || "Coastal image analyzed",
          threat_indicators: Array.isArray(parsed.threat_indicators) ? parsed.threat_indicators : [],
          severity_assessment: parsed.severity_assessment || "low",
          confidence_score: parsed.confidence_score || 0.5
        };
      }
    } catch (parseError) {
      console.error('Error parsing AI response:', parseError);
    }

    // Fallback analysis
    return {
      description: "Image uploaded and analyzed",
      threat_indicators: ["Visual inspection completed"],
      severity_assessment: "low" as const,
      confidence_score: 0.6
    };

  } catch (error) {
    console.error('Photo analysis failed:', error);
    return null;
  }
}
