import { useCallback, useEffect, useState } from 'react';
import {
  IDENTITY_UPDATED_EVENT,
  ensureBackendSession,
  updateBackendProfile,
} from '../lib/backend';
import {
  getAvatarInitial,
  getOrCreateGuestIdentity,
  saveGuestIdentity,
} from '../lib/identity';
import type { GuestIdentity } from '../lib/identity';

export function useGuestIdentity() {
  const [identity, setIdentity] = useState<GuestIdentity>(getOrCreateGuestIdentity);

  useEffect(() => {
    saveGuestIdentity(identity);
  }, [identity]);

  // 应用启动时与后端同步游客会话：复用 Token；Token 失效时由后端重建并同步 userId
  useEffect(() => {
    let cancelled = false;
    const handleIdentityUpdated = (event: Event) => {
      const detail = (event as CustomEvent<GuestIdentity>).detail;
      if (detail && !cancelled) setIdentity(detail);
    };
    window.addEventListener(IDENTITY_UPDATED_EVENT, handleIdentityUpdated);
    void ensureBackendSession().catch(() => {
      // 后端暂时不可用时继续使用本地身份，房间操作时会再次尝试连接
    });
    return () => {
      cancelled = true;
      window.removeEventListener(IDENTITY_UPDATED_EVENT, handleIdentityUpdated);
    };
  }, []);

  const rename = useCallback(
    (nickname: string) => {
      const avatarText = getAvatarInitial(nickname);
      const next: GuestIdentity = {
        ...identity,
        nickname,
        avatar: { type: 'initial', text: avatarText },
      };
      setIdentity(next);
      saveGuestIdentity(next);
      void updateBackendProfile({ nickname, avatar: avatarText });
    },
    [identity],
  );

  return { identity, rename };
}
