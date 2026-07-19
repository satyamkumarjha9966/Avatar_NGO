import { useCallback, useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { Notification } from '@avataar/shared-types';
import { appConfig } from '@/config/app';
import { getAccessToken } from '@/services/auth';

interface UseNotificationSocketOptions {
  enabled?: boolean;
  onNotification?: (notification: Notification) => void;
}

export function useNotificationSocket({ enabled = true, onNotification }: UseNotificationSocketOptions = {}) {
  const socketRef = useRef<Socket | null>(null);
  const handlerRef = useRef(onNotification);

  handlerRef.current = onNotification;

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      disconnect();
      return;
    }

    const token = getAccessToken();
    if (!token) {
      disconnect();
      return;
    }

    const socket = io(appConfig.socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
    });

    socket.on('notification', (notification: Notification) => {
      handlerRef.current?.(notification);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [enabled, disconnect]);

  return { disconnect };
}
