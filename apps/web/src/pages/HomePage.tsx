import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppNavbar } from '../components/AppNavbar';
import { CinemaBackdrop } from '../components/CinemaBackdrop';
import { Hero } from '../components/Hero';
import { HomeFooter } from '../components/HomeFooter';
import { RoomActions } from '../components/RoomActions';
import { useJoinRoom } from '../hooks/useJoinRoom';
import type { ToastType } from '../hooks/useToast';
import type { GuestIdentity } from '../lib/identity';

interface HomePageProps {
  identity: GuestIdentity;
  onRename: (nickname: string) => void;
  onNotify: (type: ToastType, message: string) => void;
  onNavigateHome: () => void;
  onNavigateCreate: () => void;
  onNavigateJoin: () => void;
}

export function HomePage({
  identity,
  onRename,
  onNotify,
  onNavigateHome,
  onNavigateCreate,
  onNavigateJoin,
}: HomePageProps) {
  const { t } = useTranslation();
  const { joining, roomCode, joinError, setRoomCode, submitJoin } = useJoinRoom({
    identity,
    onNotify,
  });

  useEffect(() => {
    document.title = t('meta.home');
  }, [t]);

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip">
      <CinemaBackdrop />

      <AppNavbar
        identity={identity}
        active="home"
        onNavigateHome={onNavigateHome}
        onNavigateCreate={onNavigateCreate}
        onNavigateJoin={onNavigateJoin}
        onRename={onRename}
        onNotify={onNotify}
      />

      <main className="relative z-10 flex flex-1 flex-col items-center px-5 pb-[clamp(24px,4vh,40px)] pt-[clamp(84px,14vh,128px)]">
        <Hero />
        <RoomActions
          joining={joining}
          roomCode={roomCode}
          joinError={joinError}
          onRoomCodeChange={setRoomCode}
          onCreateRoom={onNavigateCreate}
          onOpenJoinPage={onNavigateJoin}
          onSubmitJoin={submitJoin}
        />
      </main>

      <HomeFooter />
    </div>
  );
}
