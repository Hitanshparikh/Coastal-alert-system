import { api } from "encore.dev/api";
import { threatDB } from "./db";

export interface SendAlertRequest {
  threat_id: number;
  alert_type: "warning" | "watch" | "emergency";
  custom_message?: string;
}

export interface AlertResponse {
  alert_id: number;
  message: string;
  recipients_notified: number;
}

// Sends emergency alerts to relevant authorities and communities.
export const sendAlert = api<SendAlertRequest, AlertResponse>(
  { expose: true, method: "POST", path: "/alert" },
  async ({ threat_id, alert_type, custom_message }) => {
    // Get threat details
    const threat = await threatDB.queryRow`
      SELECT * FROM threats WHERE id = ${threat_id} AND active = true
    `;

    if (!threat) {
      throw new Error("Active threat not found");
    }

    // Generate alert message
    const alertMessage = custom_message || generateAlertMessage(threat, alert_type);
    const title = generateAlertTitle(threat, alert_type);

    // Create alert record
    const alertResult = await threatDB.queryRow`
      INSERT INTO alerts (threat_id, title, message, alert_type)
      VALUES (${threat_id}, ${title}, ${alertMessage}, ${alert_type})
      RETURNING id
    `;

    const alertId = alertResult?.id;

    // Simulate sending notifications (in real implementation, integrate with SMS/email services)
    const recipientsCount = await simulateNotificationSending(threat, alert_type, alertMessage);

    // Update alert with recipient count
    await threatDB.exec`
      UPDATE alerts SET recipients_count = ${recipientsCount} WHERE id = ${alertId}
    `;

    return {
      alert_id: alertId,
      message: `Alert sent successfully to ${recipientsCount} recipients`,
      recipients_notified: recipientsCount
    };
  }
);

function generateAlertTitle(threat: any, alertType: string): string {
  const typeMap = {
    warning: "⚠️ COASTAL WARNING",
    watch: "👁️ COASTAL WATCH",
    emergency: "🚨 COASTAL EMERGENCY"
  };

  return `${typeMap[alertType as keyof typeof typeMap]} - ${threat.type.toUpperCase()}`;
}

function generateAlertMessage(threat: any, alertType: string): string {
  const severityText = threat.severity.toUpperCase();
  const location = `${threat.latitude.toFixed(4)}, ${threat.longitude.toFixed(4)}`;
  
  return `${severityText} ${threat.type.replace('_', ' ').toUpperCase()} DETECTED
  
Location: ${location}
Radius: ${threat.radius_km}km
Confidence: ${Math.round(threat.confidence_score * 100)}%

Description: ${threat.description}

${threat.recommendations ? `Recommendations: ${threat.recommendations}` : ''}

Stay alert and follow official guidance. Monitor updates at coastal-alert.system`;
}

async function simulateNotificationSending(threat: any, alertType: string, message: string): Promise<number> {
  // Simulate different recipient counts based on severity and type
  const baseRecipients = {
    warning: 50,
    watch: 25,
    emergency: 100
  };

  const severityMultiplier = {
    low: 0.5,
    medium: 1.0,
    high: 1.5,
    critical: 2.0
  };

  const base = baseRecipients[alertType as keyof typeof baseRecipients];
  const multiplier = severityMultiplier[threat.severity as keyof typeof severityMultiplier] || 1.0;
  
  return Math.round(base * multiplier * (0.8 + Math.random() * 0.4));
}
