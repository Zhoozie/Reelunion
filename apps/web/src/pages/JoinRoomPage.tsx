import { useEffect, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AppNavbar } from '../components/AppNavbar';
import { CinemaBackdrop } from '../components/CinemaBackdrop';
import { RoomPageHero } from '../components/RoomPageHero';
import {
  AlertIcon,
  ArrowLeftIcon,
  ChevronRightIcon,
  LinkIcon,
  LoginIcon,
  SearchIcon,
  Spinner,
  TicketIcon,
} from '../components/icons';
import { useJoinRoom } from '../hooks/useJoinRoom';
import type { ToastType } from '../hooks/useToast';
import { ROOM_CODE_LENGTH } from '../lib/room';
import type { GuestIdentity } from '../lib/identity';

interface JoinRoomPageProps {
  identity: GuestIdentity;
  onRename: (nickname: string) => void;
  onNotify: (type: ToastType, message: string) => void;
  onNavigateHome: () => void;
  onNavigateCreate: () => void;
  onNavigateJoin: () => void;
}

export function JoinRoomPage({
  identity,
  onRename,
  onNotify,
  onNavigateHome,
  onNavigateCreate,
  onNavigateJoin,
}: JoinRoomPageProps) {
  const { t } = useTranslation();
  const { joining, roomCode, joinError, setRoomCode, submitJoin, submitInviteLink } =
    useJoinRoom({ identity, onNotify });

  const [linkPanelOpen, setLinkPanelOpen] = useState(false);
  const [inviteLink, setInviteLink] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    document.title = t('meta.joinRoom');
  }, [t]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitJoin();
  };

  const handleInviteSubmit = () => {
    if (joining) return;
    const error = submitInviteLink(inviteLink);
    if (error) {
      setLinkError(error);
      return;
    }
    setLinkError(null);
    setLinkPanelOpen(false);
  };

  const handleInviteKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    handleInviteSubmit();
  };

  const toggleLinkPanel = () => {
    setLinkPanelOpen((open) => !open);
    setLinkError(null);
  };

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip">
      <CinemaBackdrop />

      <AppNavbar
        identity={identity}
        active="join-room"
        onNavigateHome={onNavigateHome}
        onNavigateCreate={onNavigateCreate}
        onNavigateJoin={onNavigateJoin}
        onRename={onRename}
        onNotify={onNotify}
      />

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-[clamp(12px,2.5vh,32px)] pt-[clamp(76px,13vh,112px)]">
        {/* 页面标题区 */}
        <RoomPageHero
          title={t('join.title')}
          tagline={t('join.tagline')}
          subtitle={t('join.subtitle')}
        />

        {/* 房间号输入区 */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-[clamp(10px,2.2vh,22px)] w-full max-w-[484px] rounded-2xl border border-white/10 bg-[#0b1424]/80 px-5 py-4 shadow-[0_30px_70px_-24px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl sm:px-6"
        >
          <label
            htmlFor="join-room-code"
            className="flex items-center gap-2.5 text-sm font-semibold text-white"
          >
            <TicketIcon className="h-[18px] w-[18px] text-gold-400" />
            {t('join.roomCode')}
          </label>

          <div className="relative mt-2">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cream-400" />
            <input
              id="join-room-code"
              name="roomCode"
              type="text"
              value={roomCode}
              onChange={(event) => setRoomCode(event.target.value)}
              placeholder={t('join.roomCodePlaceholder')}
              maxLength={ROOM_CODE_LENGTH}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              autoFocus
              aria-invalid={Boolean(joinError)}
              aria-describedby={joinError ? 'join-room-code-error' : undefined}
              className="h-10 w-full rounded-lg border border-white/10 bg-white/[0.05] pl-9 pr-3 text-[13px] font-semibold uppercase tracking-[0.2em] text-white outline-none transition placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-cream-500 focus:border-gold-400/60 focus:bg-white/[0.08]"
            />
          </div>

          {joinError && (
            <p
              id="join-room-code-error"
              role="alert"
              className="mt-2 flex items-center gap-1.5 text-xs text-[#ffa48f]"
            >
              <AlertIcon className="h-3.5 w-3.5 shrink-0" />
              {t(joinError)}
            </p>
          )}

          <button
            type="submit"
            disabled={joining}
            aria-busy={joining}
            className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#ffe1a6] via-[#f5bd68] to-[#e19b40] text-[15px] font-extrabold tracking-tight text-[#2a1806] shadow-[0_18px_38px_-14px_rgba(227,160,74,0.7),inset_0_1px_0_rgba(255,255,255,0.6)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[0_24px_46px_-14px_rgba(227,160,74,0.8),inset_0_1px_0_rgba(255,255,255,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-night-950 active:translate-y-0 disabled:cursor-wait disabled:opacity-80 disabled:hover:translate-y-0"
          >
            {joining ? (
              <Spinner className="h-4 w-4 animate-spin" />
            ) : (
              <LoginIcon className="h-[18px] w-[18px]" />
            )}
            {joining ? t('join.joining') : t('join.join')}
          </button>

          <div className="my-3 flex items-center gap-3">
            <span className="h-px flex-1 bg-white/[0.08]" />
            <span className="text-[11px] text-cream-500">{t('join.or')}</span>
            <span className="h-px flex-1 bg-white/[0.08]" />
          </div>

          {/* 邀请链接加入 */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={toggleLinkPanel}
              aria-expanded={linkPanelOpen}
              aria-controls="invite-link-panel"
              className="inline-flex h-9 items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 text-xs font-medium text-cream-100 transition hover:border-gold-400/40 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
            >
              <LinkIcon className="h-3.5 w-3.5 text-gold-300" />
              {t('join.viaInviteLink')}
              <ChevronRightIcon
                className={`h-3.5 w-3.5 text-cream-400 transition-transform duration-200 ${linkPanelOpen ? 'rotate-90' : ''}`}
              />
            </button>
          </div>

          {linkPanelOpen && (
            <div
              id="invite-link-panel"
              className="mt-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3"
            >
              <label htmlFor="invite-link" className="sr-only">
                {t('join.inviteLinkLabel')}
              </label>
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <LinkIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gold-400/80" />
                  <input
                    id="invite-link"
                    type="text"
                    value={inviteLink}
                    onChange={(event) => {
                      setInviteLink(event.target.value);
                      if (linkError) setLinkError(null);
                    }}
                    onKeyDown={handleInviteKeyDown}
                    placeholder={t('join.inviteLinkPlaceholder')}
                    autoComplete="off"
                    spellCheck={false}
                    aria-invalid={Boolean(linkError)}
                    aria-describedby={linkError ? 'invite-link-error' : 'invite-link-hint'}
                    className="h-9 w-full rounded-lg border border-white/10 bg-white/[0.05] pl-9 pr-3 text-xs text-cream-100 outline-none transition placeholder:text-cream-500 focus:border-gold-400/60 focus:bg-white/[0.08]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleInviteSubmit}
                  disabled={joining}
                  className="h-9 shrink-0 rounded-lg bg-linear-to-b from-gold-300 to-gold-500 px-3.5 text-xs font-bold text-[#231406] shadow-[0_8px_18px_-8px_rgba(242,184,102,0.7),inset_0_1px_0_rgba(255,255,255,0.45)] transition hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-night-900 disabled:cursor-wait disabled:opacity-70"
                >
                  {t('join.useLink')}
                </button>
              </div>
              {linkError ? (
                <p
                  id="invite-link-error"
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-[11px] text-[#ffa48f]"
                >
                  <AlertIcon className="h-3.5 w-3.5 shrink-0" />
                  {t(linkError)}
                </p>
              ) : (
                <p id="invite-link-hint" className="mt-2 text-[11px] text-cream-500">
                  {t('join.inviteLinkHint')}
                </p>
              )}
            </div>
          )}
        </form>

        {/* 页面辅助区 */}
        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-cream-400 transition hover:text-cream-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            {t('common.backToHome')}
          </button>
        </div>
      </main>
    </div>
  );
}
