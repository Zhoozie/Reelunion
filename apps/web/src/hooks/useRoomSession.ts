import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { connectRoomSocket, disconnectRoomSocket } from '../lib/backend';
import {
  CHAT_MESSAGE_MAX_LENGTH,
  RoomError,
  addRoomVideo,
  closeRoom,
  getRoom,
  joinRoom,
  leaveRoom,
  removeRoomVideo,
  selectRoomVideo,
  sendChatMessage,
  updatePlayback,
} from '../lib/room';
import type { AddVideoMode, PlaybackStatus, RoomSummary } from '../lib/room';
import type { GuestIdentity } from '../lib/identity';
import type { ToastType } from './useToast';

export type SessionPhase = 'loading' | 'ready' | 'error';

export interface RoomExitResult {
  /** 房主主动关闭房间 */
  closedRoom: boolean;
  /** 所有成员离开后房间进入 Inactive，等待 30 分钟后自动清理 */
  roomInactive?: boolean;
  /** 房主退出且仍有成员时，新的房主昵称 */
  newHostNickname?: string;
}

interface UseRoomSessionOptions {
  roomCode: string;
  identity: GuestIdentity;
  onNotify: (type: ToastType, message: string) => void;
  onExited: (result: RoomExitResult) => void;
}

export function useRoomSession({ roomCode, identity, onNotify, onExited }: UseRoomSessionOptions) {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<SessionPhase>('loading');
  const [room, setRoom] = useState<RoomSummary | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  // 进入房间：校验房间状态 / 人数上限 / 是否已是成员（ROOM-06），并恢复房间数据
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const result = await joinRoom({
          roomCode,
          guest: {
            userId: identity.userId,
            nickname: identity.nickname,
            avatarText: identity.avatar.text,
          },
        });
        if (cancelled) return;
        setRoom(result.room);
        setErrorMessage(null);
        setPhase('ready');
      } catch (error) {
        if (cancelled) return;
        setRoom(null);
        setErrorMessage(
          error instanceof RoomError ? error.message : 'room.toasts.joinFailed',
        );
        setPhase('error');
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [roomCode, identity, reloadToken]);

  const retry = useCallback(() => {
    setPhase('loading');
    setErrorMessage(null);
    setReloadToken((token) => token + 1);
  }, []);

  /** 断线重连 / 其他标签页状态变化后重新拉取房间快照，恢复成员、聊天与播放状态 */
  const refresh = useCallback(async () => {
    try {
      const updated = await getRoom(roomCode);
      setRoom(updated);
    } catch (error) {
      if (error instanceof RoomError && error.code === 'ROOM_CLOSED') {
        // 房间已关闭或已过期清理：同步展示错误页
        setRoom(null);
        setErrorMessage(error.message);
        setPhase('error');
      }
      // 其他刷新失败保留当前房间数据，等待下一次重连
    }
  }, [roomCode]);

  // 实时同步：通过 Socket.IO 接收成员、播放列表、播放状态、聊天与房间关闭事件
  const activeRoomId = room?.roomId ?? null;
  useEffect(() => {
    if (phase !== 'ready' || !activeRoomId) return;
    let cancelled = false;
    let refreshTimer: number | null = null;

    const scheduleRefresh = () => {
      if (cancelled || refreshTimer !== null) return;
      refreshTimer = window.setTimeout(() => {
        refreshTimer = null;
        void refresh();
      }, 60);
    };

    const handleRoomClosed = () => {
      if (cancelled) return;
      setRoom(null);
      setErrorMessage('room.errors.ROOM_CLOSED');
      setPhase('error');
    };

    const setup = async () => {
      try {
        const socket = await connectRoomSocket(roomCode);
        if (cancelled) {
          disconnectRoomSocket();
          return;
        }
        const syncEvents = [
          'room:state:sync',
          'room:member:joined',
          'room:member:left',
          'room:member:updated',
          'room:presence',
          'playback:state',
          'playlist:item:added',
          'playlist:item:removed',
          'playlist:item:updated',
          'playlist:reordered',
          'playlist:current:changed',
          'chat:message',
          'connection:reconnected',
        ];
        syncEvents.forEach((eventName) => socket.on(eventName, scheduleRefresh));
        socket.on('room:closed', handleRoomClosed);
        socket.on('room:error', (payload: { code?: string }) => {
          if (payload?.code === 'ROOM_CLOSED') handleRoomClosed();
        });
      } catch {
        // Socket 连接失败不阻塞房间显示；REST 刷新与自动重连仍可恢复
      }
    };

    void setup();
    return () => {
      cancelled = true;
      if (refreshTimer !== null) window.clearTimeout(refreshTimer);
      disconnectRoomSocket();
    };
  }, [roomCode, phase, activeRoomId, refresh]);

  const runRoomAction = useCallback(
    async (action: () => Promise<RoomSummary>, fallbackKey: string) => {
      try {
        const updated = await action();
        setRoom(updated);
        return true;
      } catch (error) {
        onNotify('error', t(error instanceof RoomError ? error.message : fallbackKey));
        return false;
      }
    },
    [onNotify, t],
  );

  const play = useCallback(
    (currentTime: number, duration?: number) => {
      void runRoomAction(
        () =>
          updatePlayback({
            roomCode,
            userId: identity.userId,
            status: 'playing',
            currentTime,
            duration,
          }),
        'room.toasts.playSyncFailed',
      );
    },
    [roomCode, identity.userId, runRoomAction],
  );

  const pause = useCallback(
    (currentTime: number, duration?: number) => {
      void runRoomAction(
        () =>
          updatePlayback({
            roomCode,
            userId: identity.userId,
            status: 'paused',
            currentTime,
            duration,
          }),
        'room.toasts.pauseSyncFailed',
      );
    },
    [roomCode, identity.userId, runRoomAction],
  );

  const seek = useCallback(
    (currentTime: number, duration?: number) => {
      const status: PlaybackStatus = room?.playback.status ?? 'paused';
      void runRoomAction(
        () =>
          updatePlayback({
            roomCode,
            userId: identity.userId,
            status,
            currentTime,
            duration,
          }),
        'room.toasts.playSyncFailed',
      );
    },
    [room?.playback.status, roomCode, identity.userId, runRoomAction],
  );

  /**
   * 添加 / 更换视频；成功返回 null，失败返回错误文案 key 供弹窗内联展示
   * mode = 'add' 追加到播放列表，mode = 'replace' 替换列表中的指定视频（缺省为当前视频）
   */
  const addVideo = useCallback(
    async (url: string, mode: AddVideoMode, targetIndex?: number): Promise<string | null> => {
      try {
        const updated = await addRoomVideo({
          roomCode,
          userId: identity.userId,
          url,
          mode,
          targetIndex,
        });
        setRoom(updated);
        onNotify(
          'success',
          mode === 'add' ? t('room.toasts.videoAdded') : t('room.toasts.videoReplaced'),
        );
        return null;
      } catch (error) {
        return error instanceof RoomError ? error.message : 'room.toasts.videoAddFailed';
      }
    },
    [roomCode, identity.userId, onNotify, t],
  );

  /** 切换播放列表中的视频（仅房主可操作） */
  const selectVideo = useCallback(
    (index: number) => {
      void runRoomAction(
        () => selectRoomVideo({ roomCode, userId: identity.userId, index }),
        'room.toasts.videoSelectedFailed',
      );
    },
    [roomCode, identity.userId, runRoomAction],
  );

  /** 从播放列表移除视频（仅房主可操作） */
  const removeVideo = useCallback(
    (index: number) => {
      void runRoomAction(
        async () => {
          const updated = await removeRoomVideo({ roomCode, userId: identity.userId, index });
          onNotify('success', t('room.toasts.videoRemoved'));
          return updated;
        },
        'room.toasts.videoRemoveFailed',
      );
    },
    [roomCode, identity.userId, runRoomAction, onNotify, t],
  );

  /** 发送聊天消息；成功返回 true，失败保留输入内容并提示 */
  const sendMessage = useCallback(
    async (text: string, clientMessageId?: string): Promise<boolean> => {
      try {
        const updated = await sendChatMessage({
          roomCode,
          guest: {
            userId: identity.userId,
            nickname: identity.nickname,
            avatarText: identity.avatar.text,
          },
          text,
          clientMessageId,
        });
        setRoom(updated);
        return true;
      } catch (error) {
        onNotify(
          'error',
          error instanceof RoomError
            ? t(error.message, { max: CHAT_MESSAGE_MAX_LENGTH })
            : t('room.toasts.messageSendFailed'),
        );
        return false;
      }
    },
    [roomCode, identity, onNotify, t],
  );

  const leave = useCallback(async () => {
    try {
      const result = await leaveRoom({ roomCode, userId: identity.userId });
      onExited({
        closedRoom: result.closed,
        roomInactive: result.inactive,
        newHostNickname: result.newHostNickname,
      });
    } catch (error) {
      onNotify(
        'error',
        error instanceof RoomError ? t(error.message) : t('room.toasts.leaveFailed'),
      );
    }
  }, [roomCode, identity.userId, onExited, onNotify, t]);

  /** 房主主动关闭房间：立即关闭并清理临时运行数据 */
  const closeRoomNow = useCallback(async () => {
    try {
      await closeRoom({ roomCode, userId: identity.userId });
      onExited({ closedRoom: true });
    } catch (error) {
      onNotify(
        'error',
        error instanceof RoomError ? t(error.message) : t('room.toasts.closeRoomFailed'),
      );
    }
  }, [roomCode, identity.userId, onExited, onNotify, t]);

  return {
    phase,
    room,
    errorMessage,
    retry,
    refresh,
    play,
    pause,
    seek,
    addVideo,
    selectVideo,
    removeVideo,
    sendMessage,
    leave,
    closeRoom: closeRoomNow,
  };
}
