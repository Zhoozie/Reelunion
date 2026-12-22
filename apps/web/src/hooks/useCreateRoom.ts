import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  DEFAULT_MAX_MEMBERS,
  ROOM_NAME_MAX_LENGTH,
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
  const { t } = useTranslation();
  // 用户尚未手动修改房间名称时，默认名称跟随界面语言切换
  const [roomNameInput, setRoomNameInput] = useState<string | null>(null);
  const roomName = roomNameInput ?? t('create.roomNamePlaceholder');
  const [roomNameError, setRoomNameError] = useState<string | null>(null);
  const [maxMembers, setMaxMembers] = useState<number>(DEFAULT_MAX_MEMBERS);
  const [isPrivate, setIsPrivate] = useState(true);
  const [creating, setCreating] = useState(false);

  const handleRoomNameChange = useCallback((value: string) => {
    setRoomNameInput(value);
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
      onNotify('success', t('room.toasts.roomCreated', { code: room.roomCode }));
      navigate(`/room/${room.roomCode}`);
    } catch (error) {
      onNotify(
        'error',
        error instanceof RoomError
          ? t(error.message, { max: ROOM_NAME_MAX_LENGTH })
          : t('room.toasts.roomCreateFailed'),
      );
    } finally {
      setCreating(false);
    }
  }, [creating, roomName, maxMembers, isPrivate, identity, onNotify, t]);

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
