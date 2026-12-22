import { useEffect } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AppNavbar } from '../components/AppNavbar';
import { CinemaBackdrop } from '../components/CinemaBackdrop';
import { RoomPageHero } from '../components/RoomPageHero';
import {
  AlertIcon,
  ArrowLeftIcon,
  ChevronDownIcon,
  ClapperIcon,
  InfoIcon,
  LockIcon,
  PlusCircleIcon,
  Spinner,
  UsersIcon,
} from '../components/icons';
import { useCreateRoom } from '../hooks/useCreateRoom';
import type { ToastType } from '../hooks/useToast';
import { MEMBER_OPTIONS, ROOM_NAME_MAX_LENGTH } from '../lib/room';
import type { GuestIdentity } from '../lib/identity';

interface CreateRoomPageProps {
  identity: GuestIdentity;
  onRename: (nickname: string) => void;
  onNotify: (type: ToastType, message: string) => void;
  onNavigateHome: () => void;
  onNavigateCreate: () => void;
  onNavigateJoin: () => void;
}

export function CreateRoomPage({
  identity,
  onRename,
  onNotify,
  onNavigateHome,
  onNavigateCreate,
  onNavigateJoin,
}: CreateRoomPageProps) {
  const { t } = useTranslation();
  const {
    roomName,
    roomNameError,
    maxMembers,
    isPrivate,
    creating,
    handleRoomNameChange,
    setMaxMembers,
    setIsPrivate,
    submitCreate,
  } = useCreateRoom({ identity, onNotify });

  useEffect(() => {
    document.title = t('meta.createRoom');
  }, [t]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitCreate();
  };

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip">
      <CinemaBackdrop />

      <AppNavbar
        identity={identity}
        active="create-room"
        onNavigateHome={onNavigateHome}
        onNavigateCreate={onNavigateCreate}
        onNavigateJoin={onNavigateJoin}
        onRename={onRename}
        onNotify={onNotify}
      />

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-[clamp(12px,2.5vh,32px)] pt-[clamp(76px,13vh,112px)]">
        {/* 页面标题区 */}
        <RoomPageHero
          title={t('create.title')}
          tagline={t('create.tagline')}
          subtitle={t('create.subtitle')}
        />

        {/* 房间设置区 */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-[clamp(10px,2.2vh,22px)] w-full max-w-[640px] rounded-2xl border border-white/10 bg-[#0b1424]/80 px-5 py-4 shadow-[0_30px_70px_-24px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl sm:px-6"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-gold-400/30 bg-gold-400/10 text-gold-300">
              <ClapperIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-[15px] font-bold leading-tight text-white">
                {t('create.settingsTitle')}
              </h2>
              <p className="mt-0.5 text-[10.5px] text-cream-400">
                {t('create.settingsSubtitle')}
              </p>
            </div>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2 sm:gap-5">
            {/* 房间名称 */}
            <div>
              <label
                htmlFor="room-name"
                className="flex items-center gap-2 text-[12.5px] font-semibold text-cream-100"
              >
                <span
                  aria-hidden="true"
                  className="font-serif text-[15px] font-bold leading-none text-gold-400"
                >
                  T
                </span>
                {t('create.roomName')}
              </label>
              <input
                id="room-name"
                name="roomName"
                type="text"
                value={roomName}
                onChange={(event) => handleRoomNameChange(event.target.value)}
                maxLength={ROOM_NAME_MAX_LENGTH}
                placeholder={t('create.roomNamePlaceholder')}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={Boolean(roomNameError)}
                aria-describedby={roomNameError ? 'room-name-error' : 'room-name-hint'}
                className="mt-1 h-8 w-full rounded-lg border border-white/10 bg-white/[0.05] px-3 text-[12.5px] text-cream-100 outline-none transition placeholder:text-cream-500 focus:border-gold-400/60 focus:bg-white/[0.08]"
              />
              {roomNameError ? (
                <p
                  id="room-name-error"
                  role="alert"
                  className="mt-1 flex items-center gap-1.5 text-[10.5px] text-[#ffa48f]"
                >
                  <AlertIcon className="h-3 w-3 shrink-0" />
                  {t(roomNameError, { max: ROOM_NAME_MAX_LENGTH })}
                </p>
              ) : (
                <p
                  id="room-name-hint"
                  className="mt-1 flex items-center gap-1.5 text-[10.5px] text-cream-500"
                >
                  <InfoIcon className="h-3 w-3 shrink-0 text-gold-400/80" />
                  {t('create.roomNameHint')}
                </p>
              )}
            </div>

            {/* 最大人数 */}
            <div>
              <label
                htmlFor="max-members"
                className="flex items-center gap-2 text-[12.5px] font-semibold text-cream-100"
              >
                <UsersIcon className="h-4 w-4 text-gold-400" />
                {t('create.maxMembers')}
              </label>
              <div className="relative mt-1">
                <UsersIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cream-400" />
                <select
                  id="max-members"
                  name="maxMembers"
                  value={maxMembers}
                  onChange={(event) => setMaxMembers(Number(event.target.value))}
                  className="h-8 w-full appearance-none rounded-lg border border-white/10 bg-white/[0.05] pl-9 pr-9 text-[12.5px] font-medium text-cream-100 outline-none transition focus:border-gold-400/60 focus:bg-white/[0.08]"
                >
                  {MEMBER_OPTIONS.map((count) => (
                    <option key={count} value={count} className="bg-night-800 text-cream-100">
                      {t('create.peopleCount', { n: count })}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cream-400" />
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-[10.5px] text-cream-500">
                <InfoIcon className="h-3 w-3 shrink-0 text-gold-400/80" />
                {t('create.maxMembersHint')}
              </p>
            </div>
          </div>

          <div className="my-2.5 h-px bg-white/[0.07]" />

          {/* 房间类型 */}
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-gold-400/25 bg-gold-400/10 text-gold-300">
              <LockIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p id="private-room-label" className="text-[13px] font-semibold text-white">
                {t('create.privateRoom')}
              </p>
              <p className="mt-0.5 text-[11px] text-cream-400">
                {isPrivate ? t('create.privateDesc') : t('create.publicDesc')}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isPrivate}
              aria-labelledby="private-room-label"
              onClick={() => setIsPrivate((value) => !value)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-night-900 ${
                isPrivate
                  ? 'bg-linear-to-r from-gold-300 to-gold-500 shadow-[0_0_18px_-2px_rgba(242,184,102,0.6)]'
                  : 'bg-white/15'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.4)] transition-all duration-200 ${
                  isPrivate ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          {/* 提交创建 */}
          <button
            type="submit"
            disabled={creating}
            aria-busy={creating}
            className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#ffe1a6] via-[#f5bd68] to-[#e19b40] text-[15px] font-extrabold tracking-tight text-[#2a1806] shadow-[0_18px_38px_-14px_rgba(227,160,74,0.7),inset_0_1px_0_rgba(255,255,255,0.6)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[0_24px_46px_-14px_rgba(227,160,74,0.8),inset_0_1px_0_rgba(255,255,255,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-night-950 active:translate-y-0 disabled:cursor-wait disabled:opacity-80 disabled:hover:translate-y-0"
          >
            {creating ? (
              <Spinner className="h-4 w-4 animate-spin" />
            ) : (
              <PlusCircleIcon className="h-[22px] w-[22px]" />
            )}
            {creating ? t('create.creating') : t('create.submit')}
          </button>

          {/* 返回首页 */}
          <div className="mt-1.5 text-center">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11.5px] font-medium text-cream-400 transition hover:text-cream-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" />
              {t('common.backToHome')}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
