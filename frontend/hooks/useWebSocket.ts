import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/use-toast';
import backend from '~backend/client';

interface WebSocketMessage {
  type: "ping" | "threat_update" | "sensor_update" | "alert_notification" | "dashboard_update";
  payload?: any;
  timestamp: string;
}

export function useWebSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');
  const streamRef = useRef<any | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const connectingRef = useRef(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const connect = async () => {
    if (connectingRef.current) return;
    if (streamRef.current) return;

    connectingRef.current = true;
    setConnectionStatus('connecting');

    try {
      const stream = await backend.websocket.handleWebSocket();
      streamRef.current = stream;
      setIsConnected(true);
      setConnectionStatus('connected');

      // Start ping interval
      pingIntervalRef.current = setInterval(() => {
        try {
          streamRef.current?.send({
            type: 'ping',
            timestamp: new Date().toISOString(),
          } as WebSocketMessage);
        } catch (err) {
          console.error('Failed to send ping:', err);
        }
      }, 30000);

      // Read incoming messages
      (async () => {
        try {
          for await (const message of stream) {
            handleMessage(message as WebSocketMessage);
          }
        } catch (err) {
          console.error('WebSocket stream error:', err);
        } finally {
          // Stream closed
          setIsConnected(false);
          setConnectionStatus('disconnected');
          cleanupStream();
          scheduleReconnect();
        }
      })();
    } catch (err) {
      console.error('Failed to connect WebSocket stream:', err);
      setConnectionStatus('error');
      scheduleReconnect();
    } finally {
      connectingRef.current = false;
    }
  };

  const scheduleReconnect = () => {
    if (reconnectTimeoutRef.current) return;
    reconnectTimeoutRef.current = setTimeout(() => {
      reconnectTimeoutRef.current = null;
      connect();
    }, 5000);
  };

  const cleanupStream = () => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
    if (streamRef.current) {
      try {
        streamRef.current.close?.();
      } catch (e) {
        // ignore
      }
      streamRef.current = null;
    }
  };

  const handleMessage = (message: WebSocketMessage) => {
    switch (message.type) {
      case 'ping':
        // Handle ping/pong
        break;
      case 'threat_update':
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
        queryClient.invalidateQueries({ queryKey: ['threats'] });
        if (message.payload) {
          toast({
            title: "Threat Update",
            description: `${message.payload.type} threat has been updated`,
            variant: message.payload.severity === 'critical' ? 'destructive' : 'default',
          });
        }
        break;
      case 'sensor_update':
        queryClient.invalidateQueries({ queryKey: ['sensorData'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
        break;
      case 'alert_notification':
        if (message.payload) {
          toast({
            title: message.payload.title,
            description: message.payload.message,
            variant: message.payload.alert_type === 'emergency' ? 'destructive' : 'default',
          });
        }
        queryClient.invalidateQueries({ queryKey: ['alerts'] });
        break;
      case 'dashboard_update':
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
        break;
    }
  };

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      cleanupStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    isConnected,
    connectionStatus,
    reconnect: connect,
  };
}
