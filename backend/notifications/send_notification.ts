import { api } from "encore.dev/api";
import { secret } from "encore.dev/config";
import { threatDB } from "../threat/db";

const twilioAccountSid = secret("TwilioAccountSid");
const twilioAuthToken = secret("TwilioAuthToken");
const twilioPhoneNumber = secret("TwilioPhoneNumber");
const firebaseServerKey = secret("FirebaseServerKey");

export interface NotificationRequest {
  message: string;
  title: string;
  alert_type: "warning" | "watch" | "emergency";
  channels: ("sms" | "push" | "email")[];
  recipients?: {
    phone_numbers?: string[];
    device_tokens?: string[];
    emails?: string[];
  };
  location_filter?: {
    latitude: number;
    longitude: number;
    radius_km: number;
  };
}

export interface NotificationResponse {
  notification_id: number;
  sent_count: {
    sms: number;
    push: number;
    email: number;
  };
  failed_count: {
    sms: number;
    push: number;
    email: number;
  };
  total_recipients: number;
}

// Sends notifications via SMS, push notifications, and email.
export const sendNotification = api<NotificationRequest, NotificationResponse>(
  { expose: true, method: "POST", path: "/notifications/send" },
  async (request) => {
    // Store notification record
    const notificationResult = await threatDB.queryRow`
      INSERT INTO notifications (title, message, alert_type, channels, location_filter, status, created_at)
      VALUES (${request.title}, ${request.message}, ${request.alert_type}, 
              ${JSON.stringify(request.channels)}, ${JSON.stringify(request.location_filter)}, 
              'sending', NOW())
      RETURNING id
    `;

    const notificationId = notificationResult?.id;

    try {
      // Get recipients based on location filter or direct list
      const recipients = await getRecipients(request);

      // Send notifications
      const results = {
        sms: { sent: 0, failed: 0 },
        push: { sent: 0, failed: 0 },
        email: { sent: 0, failed: 0 }
      };

      if (request.channels.includes('sms')) {
        const smsResults = await sendSMSNotifications(recipients.phone_numbers, request.message);
        results.sms = smsResults;
      }

      if (request.channels.includes('push')) {
        const pushResults = await sendPushNotifications(recipients.device_tokens, request.title, request.message);
        results.push = pushResults;
      }

      if (request.channels.includes('email')) {
        const emailResults = await sendEmailNotifications(recipients.emails, request.title, request.message);
        results.email = emailResults;
      }

      // Update notification record
      await threatDB.exec`
        UPDATE notifications 
        SET status = 'sent', sent_count = ${JSON.stringify(results)}, completed_at = NOW()
        WHERE id = ${notificationId}
      `;

      return {
        notification_id: notificationId,
        sent_count: {
          sms: results.sms.sent,
          push: results.push.sent,
          email: results.email.sent
        },
        failed_count: {
          sms: results.sms.failed,
          push: results.push.failed,
          email: results.email.failed
        },
        total_recipients: recipients.phone_numbers.length + recipients.device_tokens.length + recipients.emails.length
      };

    } catch (error: any) {
      console.error('Notification sending failed:', error);
      
      await threatDB.exec`
        UPDATE notifications 
        SET status = 'failed', error_message = ${error.message}
        WHERE id = ${notificationId}
      `;

      throw error;
    }
  }
);

async function getRecipients(request: NotificationRequest) {
  let phoneNumbers: string[] = [];
  let deviceTokens: string[] = [];
  let emails: string[] = [];

  if (request.recipients) {
    phoneNumbers = request.recipients.phone_numbers || [];
    deviceTokens = request.recipients.device_tokens || [];
    emails = request.recipients.emails || [];
  }

  // If location filter is provided, get subscribers in that area (simplified distance calculation)
  if (request.location_filter) {
    const { latitude, longitude, radius_km } = request.location_filter;
    
    // Simple bounding box calculation instead of PostGIS
    const latRange = radius_km / 111; // Approximate degrees per km for latitude
    const lngRange = radius_km / (111 * Math.cos(latitude * Math.PI / 180)); // Approximate degrees per km for longitude
    
    const subscribers = await threatDB.queryAll`
      SELECT phone_number, device_token, email FROM alert_subscribers
      WHERE active = true
      AND latitude BETWEEN ${latitude - latRange} AND ${latitude + latRange}
      AND longitude BETWEEN ${longitude - lngRange} AND ${longitude + lngRange}
    `;

    for (const subscriber of subscribers) {
      if (subscriber.phone_number && !phoneNumbers.includes(subscriber.phone_number)) {
        phoneNumbers.push(subscriber.phone_number);
      }
      if (subscriber.device_token && !deviceTokens.includes(subscriber.device_token)) {
        deviceTokens.push(subscriber.device_token);
      }
      if (subscriber.email && !emails.includes(subscriber.email)) {
        emails.push(subscriber.email);
      }
    }
  }

  return {
    phone_numbers: phoneNumbers,
    device_tokens: deviceTokens,
    emails: emails
  };
}

async function sendSMSNotifications(phoneNumbers: string[], message: string) {
  let sent = 0;
  let failed = 0;

  const accountSid = twilioAccountSid();
  const authToken = twilioAuthToken();
  const fromNumber = twilioPhoneNumber();

  for (const phoneNumber of phoneNumbers) {
    try {
      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          From: fromNumber,
          To: phoneNumber,
          Body: message
        })
      });

      if (response.ok) {
        sent++;
      } else {
        failed++;
        console.error(`SMS failed for ${phoneNumber}:`, await response.text());
      }
    } catch (error) {
      failed++;
      console.error(`SMS error for ${phoneNumber}:`, error);
    }
  }

  return { sent, failed };
}

async function sendPushNotifications(deviceTokens: string[], title: string, message: string) {
  let sent = 0;
  let failed = 0;

  const serverKey = firebaseServerKey();

  for (const token of deviceTokens) {
    try {
      const response = await fetch('https://fcm.googleapis.com/fcm/send', {
        method: 'POST',
        headers: {
          'Authorization': `key=${serverKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: token,
          notification: {
            title: title,
            body: message,
            icon: 'notification-icon'
          },
          data: {
            type: 'coastal_alert',
            timestamp: new Date().toISOString()
          }
        })
      });

      if (response.ok) {
        sent++;
      } else {
        failed++;
        console.error(`Push notification failed for ${token}:`, await response.text());
      }
    } catch (error) {
      failed++;
      console.error(`Push notification error for ${token}:`, error);
    }
  }

  return { sent, failed };
}

async function sendEmailNotifications(emails: string[], title: string, message: string) {
  let sent = 0;
  let failed = 0;

  // For demo purposes, we'll simulate email sending
  // In a real implementation, you'd integrate with an email service like SendGrid, AWS SES, etc.
  
  for (const email of emails) {
    try {
      // Simulate email sending delay
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Simulate 95% success rate
      if (Math.random() > 0.05) {
        sent++;
        console.log(`Email sent to ${email}: ${title}`);
      } else {
        failed++;
        console.error(`Email failed for ${email}`);
      }
    } catch (error) {
      failed++;
      console.error(`Email error for ${email}:`, error);
    }
  }

  return { sent, failed };
}
