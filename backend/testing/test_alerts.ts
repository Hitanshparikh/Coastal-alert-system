import { api } from "encore.dev/api";
import { threatDB } from "../threat/db";

export interface TestAlertRequest {
  alert_type: "sms" | "email" | "push";
  test_message: string;
  recipient_phones?: string[];
  recipient_emails?: string[];
}

export interface TestAlertResponse {
  test_id: number;
  total_sent: number;
  success_count: number;
  failure_count: number;
  results: {
    recipient: string;
    status: "success" | "failed";
    error_message?: string;
  }[];
}

// Send test alerts to verify delivery systems
export const sendTestAlert = api<TestAlertRequest, TestAlertResponse>(
  { expose: true, method: "POST", path: "/test-alerts/send" },
  async ({ alert_type, test_message, recipient_phones = [], recipient_emails = [] }) => {
    const results: any[] = [];
    let successCount = 0;
    let failureCount = 0;

    // Create test alert record
    const testRecord = await threatDB.queryRow`
      INSERT INTO test_alerts (alert_type, test_message, recipient_count, created_by)
      VALUES (${alert_type}, ${test_message}, ${recipient_phones.length + recipient_emails.length}, 'admin')
      RETURNING id
    `;

    const testId = testRecord?.id;

    try {
      if (alert_type === "sms" && recipient_phones.length > 0) {
        for (const phone of recipient_phones) {
          try {
            // Simulate SMS sending (replace with actual SMS service)
            const success = await sendTestSMS(phone, test_message);
            if (success) {
              successCount++;
              results.push({ recipient: phone, status: "success" });
            } else {
              failureCount++;
              results.push({ recipient: phone, status: "failed", error_message: "SMS delivery failed" });
            }
          } catch (error) {
            failureCount++;
            results.push({ 
              recipient: phone, 
              status: "failed", 
              error_message: error instanceof Error ? error.message : "Unknown error"
            });
          }
        }
      }

      if (alert_type === "email" && recipient_emails.length > 0) {
        for (const email of recipient_emails) {
          try {
            const success = await sendTestEmail(email, test_message);
            if (success) {
              successCount++;
              results.push({ recipient: email, status: "success" });
            } else {
              failureCount++;
              results.push({ recipient: email, status: "failed", error_message: "Email delivery failed" });
            }
          } catch (error) {
            failureCount++;
            results.push({ 
              recipient: email, 
              status: "failed", 
              error_message: error instanceof Error ? error.message : "Unknown error"
            });
          }
        }
      }

      // Update test record with results
      await threatDB.exec`
        UPDATE test_alerts 
        SET success_count = ${successCount}, 
            failure_count = ${failureCount},
            results = ${JSON.stringify(results)}
        WHERE id = ${testId}
      `;

      return {
        test_id: testId,
        total_sent: results.length,
        success_count: successCount,
        failure_count: failureCount,
        results
      };

    } catch (error) {
      console.error('Test alert failed:', error);
      throw new Error('Failed to send test alerts');
    }
  }
);

async function sendTestSMS(phoneNumber: string, message: string): Promise<boolean> {
  // Simulate SMS sending with 95% success rate
  await new Promise(resolve => setTimeout(resolve, 200));
  
  if (Math.random() > 0.05) {
    console.log(`TEST SMS sent to ${phoneNumber}: ${message}`);
    return true;
  } else {
    throw new Error("Network timeout");
  }
}

async function sendTestEmail(email: string, message: string): Promise<boolean> {
  // Simulate email sending with 98% success rate
  await new Promise(resolve => setTimeout(resolve, 300));
  
  if (Math.random() > 0.02) {
    console.log(`TEST EMAIL sent to ${email}: ${message}`);
    return true;
  } else {
    throw new Error("SMTP server unavailable");
  }
}

// Get test alert history
export const getTestHistory = api<void, { tests: any[] }>(
  { expose: true, method: "GET", path: "/test-alerts/history" },
  async () => {
    const tests = await threatDB.queryAll`
      SELECT * FROM test_alerts
      ORDER BY sent_at DESC
      LIMIT 50
    `;

    return { tests };
  }
);
