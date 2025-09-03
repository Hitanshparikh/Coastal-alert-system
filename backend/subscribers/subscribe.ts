import { api } from "encore.dev/api";
import { threatDB } from "../threat/db";

export interface SubscribeRequest {
  name: string;
  phone_number?: string;
  email?: string;
  device_token?: string;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  preferences: {
    sms_alerts: boolean;
    email_alerts: boolean;
    push_alerts: boolean;
    alert_types: ("warning" | "watch" | "emergency")[];
  };
}

export interface SubscribeResponse {
  subscriber_id: number;
  message: string;
  verification_required: boolean;
}

// Allows users to subscribe to coastal threat alerts.
export const subscribe = api<SubscribeRequest, SubscribeResponse>(
  { expose: true, method: "POST", path: "/subscribe" },
  async (request) => {
    // Validate required contact information
    if (!request.phone_number && !request.email && !request.device_token) {
      throw new Error("At least one contact method (phone, email, or device token) is required");
    }

    // Check if subscriber already exists
    const existingSubscriber = await threatDB.queryRow`
      SELECT id FROM alert_subscribers 
      WHERE (phone_number = ${request.phone_number || null} AND phone_number IS NOT NULL)
         OR (email = ${request.email || null} AND email IS NOT NULL)
         OR (device_token = ${request.device_token || null} AND device_token IS NOT NULL)
    `;

    if (existingSubscriber) {
      // Update existing subscriber
      await threatDB.exec`
        UPDATE alert_subscribers 
        SET name = ${request.name},
            phone_number = ${request.phone_number || null},
            email = ${request.email || null},
            device_token = ${request.device_token || null},
            latitude = ${request.location.latitude},
            longitude = ${request.location.longitude},
            address = ${request.location.address || null},
            preferences = ${JSON.stringify(request.preferences)},
            active = true,
            updated_at = NOW()
        WHERE id = ${existingSubscriber.id}
      `;

      return {
        subscriber_id: existingSubscriber.id,
        message: "Subscription updated successfully",
        verification_required: false
      };
    }

    // Create new subscriber
    const result = await threatDB.queryRow`
      INSERT INTO alert_subscribers (
        name, phone_number, email, device_token,
        latitude, longitude, address, preferences,
        active, created_at, updated_at
      ) VALUES (
        ${request.name}, ${request.phone_number || null}, ${request.email || null}, ${request.device_token || null},
        ${request.location.latitude}, ${request.location.longitude}, ${request.location.address || null},
        ${JSON.stringify(request.preferences)}, true, NOW(), NOW()
      ) RETURNING id
    `;

    const subscriberId = result?.id;

    // Send welcome notification if enabled
    if (request.preferences.sms_alerts && request.phone_number) {
      await sendWelcomeSMS(request.phone_number, request.name);
    }

    if (request.preferences.email_alerts && request.email) {
      await sendWelcomeEmail(request.email, request.name);
    }

    return {
      subscriber_id: subscriberId,
      message: "Successfully subscribed to coastal threat alerts",
      verification_required: false
    };
  }
);

async function sendWelcomeSMS(phoneNumber: string, name: string) {
  try {
    console.log(`Welcome SMS sent to ${phoneNumber}: Welcome ${name} to Coastal Alert System!`);
    // In a real implementation, this would use the Twilio service
  } catch (error) {
    console.error('Failed to send welcome SMS:', error);
  }
}

async function sendWelcomeEmail(email: string, name: string) {
  try {
    console.log(`Welcome email sent to ${email}: Welcome ${name} to Coastal Alert System!`);
    // In a real implementation, this would use an email service
  } catch (error) {
    console.error('Failed to send welcome email:', error);
  }
}
