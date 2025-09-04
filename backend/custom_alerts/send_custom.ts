import { api } from "encore.dev/api";
import { threatDB } from "../threat/db";

export interface CustomAlertRequest {
  title: string;
  message: string;
  alert_type: "warning" | "watch" | "emergency";
  target_subscribers?: number[]; // Specific subscriber IDs
  location_filter?: {
    latitude: number;
    longitude: number;
    radius_km: number;
  };
  language_overrides?: {
    [subscriber_id: number]: string;
  };
  scheduled_at?: Date;
}

export interface CustomAlertResponse {
  campaign_id: number;
  status: string;
  target_count: number;
  sent_count?: number;
  scheduled_for?: Date;
}

// Send custom alerts to selected subscribers
export const sendCustomAlert = api<CustomAlertRequest, CustomAlertResponse>(
  { expose: true, method: "POST", path: "/custom-alerts/send" },
  async (request) => {
    // Create campaign record
    const campaignResult = await threatDB.queryRow`
      INSERT INTO custom_alert_campaigns (
        title, message, alert_type, target_subscribers, location_filter,
        language_overrides, scheduled_at, status, created_by
      ) VALUES (
        ${request.title}, ${request.message}, ${request.alert_type},
        ${JSON.stringify(request.target_subscribers || [])},
        ${JSON.stringify(request.location_filter)},
        ${JSON.stringify(request.language_overrides || {})},
        ${request.scheduled_at || null}, 
        ${request.scheduled_at ? 'scheduled' : 'sending'}, 'admin'
      ) RETURNING id
    `;

    const campaignId = campaignResult?.id;

    // Get target subscribers
    const subscribers = await getTargetSubscribers(request);

    if (request.scheduled_at && request.scheduled_at > new Date()) {
      // Schedule for later
      return {
        campaign_id: campaignId,
        status: 'scheduled',
        target_count: subscribers.length,
        scheduled_for: request.scheduled_at
      };
    } else {
      // Send immediately
      const results = await sendToSubscribers(subscribers, request, campaignId);
      
      // Update campaign with results
      await threatDB.exec`
        UPDATE custom_alert_campaigns 
        SET status = 'sent', success_count = ${results.success_count}, 
            failure_count = ${results.failure_count}, sent_at = NOW()
        WHERE id = ${campaignId}
      `;

      return {
        campaign_id: campaignId,
        status: 'sent',
        target_count: subscribers.length,
        sent_count: results.success_count
      };
    }
  }
);

async function getTargetSubscribers(request: CustomAlertRequest) {
  let query = `SELECT * FROM alert_subscribers WHERE active = true`;
  const params: any[] = [];

  if (request.target_subscribers && request.target_subscribers.length > 0) {
    // Send to specific subscribers
    const placeholders = request.target_subscribers.map((_, i) => `$${i + 1}`).join(',');
    query += ` AND id IN (${placeholders})`;
    params.push(...request.target_subscribers);
  } else if (request.location_filter) {
    // Send to subscribers in location radius
    const { latitude, longitude, radius_km } = request.location_filter;
    const latRange = radius_km / 111;
    const lngRange = radius_km / (111 * Math.cos(latitude * Math.PI / 180));
    
    query += ` AND latitude BETWEEN $${params.length + 1} AND $${params.length + 2}
               AND longitude BETWEEN $${params.length + 3} AND $${params.length + 4}`;
    params.push(latitude - latRange, latitude + latRange, longitude - lngRange, longitude + lngRange);
  }

  return await threatDB.rawQueryAll(query, ...params);
}

async function sendToSubscribers(subscribers: any[], request: CustomAlertRequest, campaignId: number) {
  let successCount = 0;
  let failureCount = 0;

  for (const subscriber of subscribers) {
    try {
      const language = request.language_overrides?.[subscriber.id] || subscriber.language_preference || 'en';
      const localizedMessage = localizeMessage(request.message, language);

      // Send SMS if enabled and phone available
      if (subscriber.preferences.sms_alerts && subscriber.phone_number) {
        const smsSuccess = await sendCustomSMS(subscriber.phone_number, localizedMessage);
        if (smsSuccess) successCount++;
        else failureCount++;
      }

      // Send Email if enabled and email available
      if (subscriber.preferences.email_alerts && subscriber.email) {
        const emailSuccess = await sendCustomEmail(subscriber.email, request.title, localizedMessage);
        if (emailSuccess) successCount++;
        else failureCount++;
      }

      // Send Push if enabled and device token available
      if (subscriber.preferences.push_alerts && subscriber.device_token) {
        const pushSuccess = await sendCustomPush(subscriber.device_token, request.title, localizedMessage);
        if (pushSuccess) successCount++;
        else failureCount++;
      }

    } catch (error) {
      console.error(`Failed to send to subscriber ${subscriber.id}:`, error);
      failureCount++;
    }
  }

  return { success_count: successCount, failure_count: failureCount };
}

function localizeMessage(message: string, language: string): string {
  // Basic localization - in a real app, use proper i18n library
  const translations: { [key: string]: { [key: string]: string } } = {
    hi: {
      'Emergency': 'आपातकाल',
      'Warning': 'चेतावनी',
      'Alert': 'अलर्ट',
      'coastal': 'तटीय',
      'threat': 'खतरा'
    },
    ta: {
      'Emergency': 'அவசரநிலை',
      'Warning': 'எச்சரிக்கை',
      'Alert': 'எச்சரிக்கை',
      'coastal': 'கடலோர',
      'threat': 'அச்சுறுத்தல்'
    },
    kn: {
      'Emergency': 'ತುರ್ತುಸ್ಥಿತಿ',
      'Warning': 'ಎಚ್ಚರಿಕೆ',
      'Alert': 'ಎಚ್ಚರಿಕೆ',
      'coastal': 'ಕರಾವಳಿ',
      'threat': 'ಬೆದರಿಕೆ'
    }
  };

  if (language === 'en' || !translations[language]) {
    return message;
  }

  let localizedMessage = message;
  const languageTranslations = translations[language];
  
  Object.entries(languageTranslations).forEach(([english, translated]) => {
    const regex = new RegExp(english, 'gi');
    localizedMessage = localizedMessage.replace(regex, translated);
  });

  return localizedMessage;
}

async function sendCustomSMS(phoneNumber: string, message: string): Promise<boolean> {
  // Simulate SMS sending
  await new Promise(resolve => setTimeout(resolve, 100));
  console.log(`Custom SMS sent to ${phoneNumber}: ${message}`);
  return Math.random() > 0.05; // 95% success rate
}

async function sendCustomEmail(email: string, title: string, message: string): Promise<boolean> {
  // Simulate email sending
  await new Promise(resolve => setTimeout(resolve, 150));
  console.log(`Custom Email sent to ${email}: ${title} - ${message}`);
  return Math.random() > 0.02; // 98% success rate
}

async function sendCustomPush(deviceToken: string, title: string, message: string): Promise<boolean> {
  // Simulate push notification
  await new Promise(resolve => setTimeout(resolve, 80));
  console.log(`Custom Push sent to ${deviceToken}: ${title} - ${message}`);
  return Math.random() > 0.03; // 97% success rate
}

// Get list of subscribers for selection
export const getSubscribersList = api<void, { subscribers: any[] }>(
  { expose: true, method: "GET", path: "/custom-alerts/subscribers" },
  async () => {
    const subscribers = await threatDB.queryAll`
      SELECT id, name, phone_number, email, language_preference, 
             latitude, longitude, preferences
      FROM alert_subscribers
      WHERE active = true
      ORDER BY name
    `;

    return { subscribers };
  }
);

// Get campaign history
export const getCampaignHistory = api<void, { campaigns: any[] }>(
  { expose: true, method: "GET", path: "/custom-alerts/campaigns" },
  async () => {
    const campaigns = await threatDB.queryAll`
      SELECT * FROM custom_alert_campaigns
      ORDER BY created_at DESC
      LIMIT 50
    `;

    return { campaigns };
  }
);
