import { useCallback, useEffect, useState } from 'react';
import {
  RoomError,
  addRoomVideo,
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

interface UseRoomSessionOptions {
  roomCode: string;
  identity: GuestIdentity;
  onNotify: (type: ToastType, message: string) => void;
  onExited: (result: { closedRoom: boolean }) => void;
}

export function useRoomSession({ roomCode, identity, onNotify, onExited }: UseRoomSessionOptions) {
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
        setErrorMessage(error instanceof RoomError ? error.message : '网络连接失败，请重试');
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

  const runRoomAction = useCallback(
    async (action: () => Promise<RoomSummary>, fallbackMessage: string) => {
      try {
        const updated = await action();
        setRoom(updated);
        return true;
      } catch (error) {
        onNotify('error', error instanceof RoomError ? error.message : fallbackMessage);
        return false;
      }
    },
    [onNotify],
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
        '播放同步失败，请重试',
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
        '暂停同步失败，请重试',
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
        '播放同步失败，请重试',
      );
    },
    [room?.playback.status, roomCode, identity.userId, runRoomAction],
  );

  /**
   * 添加 / 更换视频；成功返回 null，失败返回错误文案供弹窗内联展示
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
          mode === 'add'
            ? '视频已添加到列表，房间成员将同步加载新视频'
            : '视频已更新，房间成员将同步加载新视频',
        );
        return null;
      } catch (error) {
        return error instanceof RoomError ? error.message : '视频添加失败，请稍后重试';
      }
    },
    [roomCode, identity.userId, onNotify],
  );

  /** 切换播放列表中的视频（仅房主可操作） */
  const selectVideo = useCallback(
    (index: number) => {
      void runRoomAction(
        () => selectRoomVideo({ roomCode, userId: identity.userId, index }),
        '切换视频失败，请重试',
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
          onNotify('success', '视频已从播放列表移除');
          return updated;
        },
        '移除视频失败，请重试',
      );
    },
    [roomCode, identity.userId, runRoomAction, onNotify],
  );

  /** 发送聊天消息；成功返回 true，失败保留输入内容并提示 */
  const sendMessage = useCallback(
    async (text: string): Promise<boolean> => {
      try {
        const updated = await sendChatMessage({
          roomCode,
          guest: {
            userId: identity.userId,
            nickname: identity.nickname,
            avatarText: identity.avatar.text,
          },
          text,
        });
        setRoom(updated);
        return true;
      } catch (error) {
        onNotify('error', error instanceof RoomError ? error.message : '消息发送失败，请重试');
        return false;
      }
    },
    [roomCode, identity, onNotify],
  );

  const leave = useCallback(async () => {
    try {
      const result = await leaveRoom({ roomCode, userId: identity.userId });
      onExited({ closedRoom: result.closed });
    } catch (error) {
      onNotify('error', error instanceof RoomError ? error.message : '退出房间失败，请重试');
    }
  }, [roomCode, identity.userId, onExited, onNotify]);

  return {
    phase,
    room,
    errorMessage,
    retry,
    play,
    pause,
    seek,
    addVideo,
    selectVideo,
    removeVideo,
    sendMessage,
    leave,
  };
}
