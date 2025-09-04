import { api, StreamInOut } from "encore.dev/api";
import { threatDB } from "../threat/db";

const activeConnections: Set<StreamInOut<WebSocketMessage, WebSocketMessage>> = new Set();

export interface WebSocketMessage {
  type: "ping" | "threat_update" | "sensor_update" | "alert_notification" | "dashboard_update";
  payload?: any;
  timestamp: string;
}

// WebSocket handler for real-time updates
export const handleWebSocket = api.streamInOut<WebSocketMessage, WebSocketMessage>(
  { expose: true, path: "/ws" },
  async (stream) => {
    const connectionId = generateConnectionId();
    
    // Store connection in database
    await threatDB.exec`
      INSERT INTO websocket_connections (connection_id, connected_at, active)
      VALUES (${connectionId}, NOW(), true)
    `;

    activeConnections.add(stream);
    console.log(`WebSocket connected: ${connectionId}`);

    try {
      // Send initial connection confirmation
      await stream.send({
        type: "ping",
        payload: { connectionId, message: "Connected successfully" },
        timestamp: new Date().toISOString()
      });

      // Handle incoming messages
      for await (const message of stream) {
        if (message.type === "ping") {
          // Update last ping time
          await threatDB.exec`
            UPDATE websocket_connections 
            SET last_ping = NOW() 
            WHERE connection_id = ${connectionId}
          `;

          // Send pong response
          await stream.send({
            type: "ping",
            payload: { message: "pong" },
            timestamp: new Date().toISOString()
          });
        }
      }
    } catch (error) {
      console.error(`WebSocket error for ${connectionId}:`, error);
    } finally {
      // Clean up connection
      activeConnections.delete(stream);
      await threatDB.exec`
        UPDATE websocket_connections 
        SET active = false 
        WHERE connection_id = ${connectionId}
      `;
      console.log(`WebSocket disconnected: ${connectionId}`);
    }
  }
);

// Broadcast message to all connected clients
export async function broadcastToAllClients(message: WebSocketMessage) {
  const disconnectedStreams: StreamInOut<WebSocketMessage, WebSocketMessage>[] = [];

  for (const stream of activeConnections) {
    try {
      await stream.send(message);
    } catch (error) {
      console.error('Failed to send message to client:', error);
      disconnectedStreams.push(stream);
    }
  }

  // Remove disconnected streams
  disconnectedStreams.forEach(stream => activeConnections.delete(stream));
}

// Broadcast specific updates
export async function broadcastThreatUpdate(threat: any) {
  await broadcastToAllClients({
    type: "threat_update",
    payload: threat,
    timestamp: new Date().toISOString()
  });
}

export async function broadcastSensorUpdate(sensorData: any) {
  await broadcastToAllClients({
    type: "sensor_update",
    payload: sensorData,
    timestamp: new Date().toISOString()
  });
}

export async function broadcastAlert(alert: any) {
  await broadcastToAllClients({
    type: "alert_notification",
    payload: alert,
    timestamp: new Date().toISOString()
  });
}

export async function broadcastDashboardUpdate(dashboardData: any) {
  await broadcastToAllClients({
    type: "dashboard_update",
    payload: dashboardData,
    timestamp: new Date().toISOString()
  });
}

function generateConnectionId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}
