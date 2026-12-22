import { useCallback, useEffect, useRef, useState } from 'react';
import i18n from '../i18n';

/** 网络连接状态（PRD 4.10.2） */
export type ConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'reconnecting'
  | 'reconnected'
  | 'failed';

interface UseConnectionStatusOptions {
  /** 重连成功后恢复房间数据（成员、聊天与播放状态） */
  onRestore: () => void | Promise<void>;
  /** 重连成功后的短暂提示 */
  onReconnected: (message: string) => void;
}

/** 进入房间时建立连接的模拟耗时 */
const CONNECT_DELAY_MS = 500;
/** 断线后开始自动重连前的等待时间 */
const RECONNECT_DELAY_MS = 1000;
/** 每次重连尝试的间隔 */
const RECONNECT_INTERVAL_MS = 1600;
/** 连续失败次数达到该值后进入 Connection Failed */
const MAX_RECONNECT_ATTEMPTS = 3;
/** 重连成功提示展示时长 */
const RECONNECTED_TOAST_MS = 2600;

/**
 * 监听浏览器在线状态并模拟房间实时连接的断线重连流程：
 * connecting → connected → disconnected → reconnecting →（reconnected → connected）或 failed。
 */
export function useConnectionStatus({ onRestore, onReconnected }: UseConnectionStatusOptions) {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const statusRef = useRef<ConnectionStatus>('connecting');
  const timersRef = useRef<number[]>([]);
  const attemptsRef = useRef(0);
  const onRestoreRef = useRef(onRestore);
  const onReconnectedRef = useRef(onReconnected);
  const retryRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    onRestoreRef.current = onRestore;
    onReconnectedRef.current = onReconnected;
  }, [onRestore, onReconnected]);

  useEffect(() => {
    const update = (next: ConnectionStatus) => {
      statusRef.current = next;
      setStatus(next);
    };

    const clearTimers = () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };

    const schedule = (callback: () => void, delay: number) => {
      timersRef.current.push(window.setTimeout(callback, delay));
    };

    // 重连成功：先恢复房间数据，再展示 Reconnected 提示，随后回到 Connected
    const restore = async () => {
      clearTimers();
      try {
        await onRestoreRef.current();
      } catch {
        // 恢复失败时仍继续重连流程
      }
      update('reconnected');
      onReconnectedRef.current(i18n.t('room.connection.restoredToast'));
      schedule(() => {
        if (statusRef.current === 'reconnected') update('connected');
      }, RECONNECTED_TOAST_MS);
    };

    const scheduleAttempt = (delay: number) => {
      schedule(() => {
        if (statusRef.current !== 'reconnecting') return;
        if (navigator.onLine !== false) {
          void restore();
          return;
        }
        attemptsRef.current += 1;
        if (attemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
          update('failed');
          return;
        }
        scheduleAttempt(RECONNECT_INTERVAL_MS);
      }, delay);
    };

    const startReconnect = () => {
      clearTimers();
      attemptsRef.current = 0;
      update('reconnecting');
      scheduleAttempt(RECONNECT_INTERVAL_MS);
    };

    retryRef.current = () => {
      if (statusRef.current === 'failed' || statusRef.current === 'disconnected') {
        startReconnect();
      }
    };

    const connectTimer = window.setTimeout(() => {
      if (statusRef.current === 'connecting') update('connected');
    }, CONNECT_DELAY_MS);

    const handleOffline = () => {
      const current = statusRef.current;
      if (current === 'disconnected' || current === 'reconnecting' || current === 'failed') return;
      clearTimers();
      update('disconnected');
      schedule(() => {
        if (statusRef.current === 'disconnected') startReconnect();
      }, RECONNECT_DELAY_MS);
    };

    const handleOnline = () => {
      const current = statusRef.current;
      if (current === 'disconnected' || current === 'reconnecting' || current === 'failed') {
        void restore();
      }
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.clearTimeout(connectTimer);
      clearTimers();
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const retry = useCallback(() => retryRef.current(), []);

  return { status, retry };
}
