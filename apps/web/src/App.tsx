import { useCallback } from 'react';
import { ToastRegion } from './components/ToastRegion';
import { useGuestIdentity } from './hooks/useGuestIdentity';
import { navigate, useRoute } from './hooks/useRouter';
import { useToast } from './hooks/useToast';
import { AboutPage } from './pages/AboutPage';
import { CreateRoomPage } from './pages/CreateRoomPage';
import { FAQPage } from './pages/FAQ/FAQPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { HomePage } from './pages/HomePage';
import { JoinRoomPage } from './pages/JoinRoomPage';
import { RoomPage } from './pages/RoomPage';

function App() {
  const route = useRoute();
  const { identity, rename } = useGuestIdentity();
  const { toasts, pushToast, dismissToast } = useToast();

  const goHome = useCallback(() => {
    if (route.name === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigate('/');
  }, [route.name]);

  const goCreateRoom = useCallback(() => {
    navigate('/room/create');
  }, []);

  const goJoinRoom = useCallback(() => {
    navigate('/room/join');
  }, []);

  return (
    <>
      {route.name === 'about' && (
        <AboutPage
          identity={identity}
          onRename={rename}
          onNotify={pushToast}
          onNavigateHome={goHome}
          onNavigateCreate={goCreateRoom}
          onNavigateJoin={goJoinRoom}
        />
      )}

      {route.name === 'privacy' && (
        <PrivacyPage
          identity={identity}
          onRename={rename}
          onNotify={pushToast}
          onNavigateHome={goHome}
          onNavigateCreate={goCreateRoom}
          onNavigateJoin={goJoinRoom}
        />
      )}

      {route.name === 'faq' && (
        <FAQPage
          identity={identity}
          onRename={rename}
          onNotify={pushToast}
          onNavigateHome={goHome}
          onNavigateCreate={goCreateRoom}
          onNavigateJoin={goJoinRoom}
        />
      )}

      {route.name === 'create-room' && (
        <CreateRoomPage
          identity={identity}
          onRename={rename}
          onNotify={pushToast}
          onNavigateHome={goHome}
          onNavigateCreate={goCreateRoom}
          onNavigateJoin={goJoinRoom}
        />
      )}

      {route.name === 'join-room' && (
        <JoinRoomPage
          identity={identity}
          onRename={rename}
          onNotify={pushToast}
          onNavigateHome={goHome}
          onNavigateCreate={goCreateRoom}
          onNavigateJoin={goJoinRoom}
        />
      )}

      {route.name === 'room' && (
        <RoomPage
          roomCode={route.roomCode}
          identity={identity}
          onRename={rename}
          onNotify={pushToast}
          onNavigateHome={goHome}
        />
      )}

      {route.name === 'home' && (
        <HomePage
          identity={identity}
          onRename={rename}
          onNotify={pushToast}
          onNavigateHome={goHome}
          onNavigateCreate={goCreateRoom}
          onNavigateJoin={goJoinRoom}
        />
      )}

      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default App;
