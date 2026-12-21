import { useCallback, useEffect, useState } from 'react';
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

  const rename = useCallback((nickname: string) => {
    setIdentity((current) => ({
      ...current,
      nickname,
      avatar: { type: 'initial', text: getAvatarInitial(nickname) },
    }));
  }, []);

  return { identity, rename };
}
