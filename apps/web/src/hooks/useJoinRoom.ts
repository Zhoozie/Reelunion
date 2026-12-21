import { useCallback, useState } from 'react';
import {
  RoomError,
  extractRoomCodeFromInviteLink,
  joinRoom,
  normalizeRoomCode,
  validateRoomCode,
} from '../lib/room';
import type { GuestIdentity } from '../lib/identity';
import { navigate } from './useRouter';
import type { ToastType } from './useToast';

interface UseJoinRoomOptions {
  identity: GuestIdentity;
  onNotify: (type: ToastType, message: string) => void;
}

export function useJoinRoom({ identity, onNotify }: UseJoinRoomOptions) {
  const [joining, setJoining] = useState(false);
  const [roomCode, setRoomCodeState] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);

  const setRoomCode = useCallback((value: string) => {
    setRoomCodeState(normalizeRoomCode(value));
    setJoinError(null);
  }, []);

  const runJoin = useCallback(
    async (rawCode: string) => {
      if (joining) return;

      const code = normalizeRoomCode(rawCode);
      const formatError = validateRoomCode(code);
      if (formatError) {
        setJoinError(formatError);
        return;
      }

      setJoining(true);
      setJoinError(null);
      try {
        const { room, alreadyMember } = await joinRoom({
          roomCode: code,
          guest: {
            userId: identity.userId,
            nickname: identity.nickname,
            avatarText: identity.avatar.text,
          },
        });
        onNotify(
          'success',
          alreadyMember
            ? `你已经在该房间中 · ${room.roomCode}`
            : `已加入房间 · ${room.roomCode}`,
        );
        navigate(`/room/${room.roomCode}`);
      } catch (error) {
        setJoinError(
          error instanceof RoomError ? error.message : '网络连接失败，请重试',
        );
      } finally {
        setJoining(false);
      }
    },
    [joining, identity, onNotify],
  );

  const submitJoin = useCallback(() => runJoin(roomCode), [runJoin, roomCode]);

  /** 解析邀请链接并直接发起加入；链接无法识别时返回错误文案 */
  const submitInviteLink = useCallback(
    (link: string): string | null => {
      const code = extractRoomCodeFromInviteLink(link);
      if (!code) return '邀请链接无效，请检查链接是否正确';
      setRoomCodeState(code);
      void runJoin(code);
      return null;
    },
    [runJoin],
  );

  return {
    joining,
    roomCode,
    joinError,
    setRoomCode,
    submitJoin,
    submitInviteLink,
  };
}
