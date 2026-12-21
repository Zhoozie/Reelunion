import { useCallback, useState } from 'react';
import {
  DEFAULT_MAX_MEMBERS,
  DEFAULT_ROOM_NAME,
  RoomError,
  createRoom,
  normalizeRoomName,
  validateRoomName,
} from '../lib/room';
import type { GuestIdentity } from '../lib/identity';
import { navigate } from './useRouter';
import type { ToastType } from './useToast';

interface UseCreateRoomOptions {
  identity: GuestIdentity;
  onNotify: (type: ToastType, message: string) => void;
}

export function useCreateRoom({ identity, onNotify }: UseCreateRoomOptions) {
  const [roomName, setRoomName] = useState(DEFAULT_ROOM_NAME);
  const [roomNameError, setRoomNameError] = useState<string | null>(null);
  const [maxMembers, setMaxMembers] = useState<number>(DEFAULT_MAX_MEMBERS);
  const [isPrivate, setIsPrivate] = useState(true);
  const [creating, setCreating] = useState(false);

  const handleRoomNameChange = useCallback((value: string) => {
    setRoomName(value);
    setRoomNameError(null);
  }, []);

  const submitCreate = useCallback(async () => {
    if (creating) return;

    const nameError = validateRoomName(roomName);
    if (nameError) {
      setRoomNameError(nameError);
      return;
    }

    setCreating(true);
    try {
      const room = await createRoom({
        roomName: normalizeRoomName(roomName),
        maxMembers,
        isPrivate,
        host: {
          userId: identity.userId,
          nickname: identity.nickname,
          avatarText: identity.avatar.text,
        },
      });
      onNotify('success', `房间创建成功 · 房间号 ${room.roomCode}`);
      navigate(`/room/${room.roomCode}`);
    } catch (error) {
      onNotify(
        'error',
        error instanceof RoomError ? error.message : '创建房间失败，请稍后重试',
      );
    } finally {
      setCreating(false);
    }
  }, [creating, roomName, maxMembers, isPrivate, identity, onNotify]);

  return {
    roomName,
    roomNameError,
    maxMembers,
    isPrivate,
    creating,
    handleRoomNameChange,
    setMaxMembers,
    setIsPrivate,
    submitCreate,
  };
}
