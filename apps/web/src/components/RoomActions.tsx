import { useRef } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertIcon,
  ArrowRightIcon,
  FilmIcon,
  JoinIcon,
  PlusIcon,
  Spinner,
} from './icons';

interface RoomActionsProps {
  joining: boolean;
  roomCode: string;
  joinError: string | null;
  onRoomCodeChange: (value: string) => void;
  onCreateRoom: () => void;
  onOpenJoinPage: () => void;
  onSubmitJoin: () => void;
}

export function RoomActions({
  joining,
  roomCode,
  joinError,
  onRoomCodeChange,
  onCreateRoom,
  onOpenJoinPage,
  onSubmitJoin,
}: RoomActionsProps) {
  const { t } = useTranslation();
  const joinInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmitJoin();
  };

  return (
    <section
      className="mt-[clamp(20px,5vh,44px)] flex w-full max-w-[300px] flex-col gap-4 sm:max-w-[640px] sm:flex-row sm:items-center sm:justify-center sm:gap-6"
      aria-label={t('home.actions.aria')}
    >
      {/* 入口一：创建房间（主按钮，进入创建房间页面） */}
      <button
        type="button"
        onClick={onCreateRoom}
        className="group relative flex w-full items-center gap-4 rounded-2xl bg-linear-to-br from-[#ffe1a6] via-[#f5bd68] to-[#e19b40] px-5 py-4 text-left text-[#2a1806] shadow-[0_22px_46px_-14px_rgba(227,160,74,0.62),inset_0_1px_0_rgba(255,255,255,0.6)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_28px_56px_-14px_rgba(227,160,74,0.75),inset_0_1px_0_rgba(255,255,255,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-night-950 active:translate-y-0 sm:w-[300px] sm:shrink-0"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1e1204] text-gold-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
          <PlusIcon className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[19px] font-extrabold leading-tight tracking-tight">
            {t('home.actions.createTitle')}
          </span>
          <span className="mt-0.5 block truncate text-xs font-medium text-[#6a4415]">
            {t('home.actions.createDesc')}
          </span>
        </span>
        <ArrowRightIcon className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
      </button>

      {/* 入口二：加入房间（次要按钮，标题区进入加入房间页面，输入框支持首页快捷加入） */}
      <div className="w-full rounded-2xl border border-gold-400/25 bg-[#0a1424]/75 px-5 py-4 shadow-[0_24px_50px_-20px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md transition duration-200 focus-within:border-gold-400/55 sm:w-[300px] sm:shrink-0">
        <button
          type="button"
          onClick={onOpenJoinPage}
          className="group flex w-full items-center gap-4 text-left focus-visible:outline-none"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-400/30 bg-white/[0.05] text-gold-300">
            <JoinIcon className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[19px] font-extrabold leading-tight tracking-tight text-white">
              {t('home.actions.joinTitle')}
            </span>
            <span className="mt-0.5 block text-xs font-medium text-cream-400">
              {t('home.actions.joinDesc')}
            </span>
          </span>
          <ArrowRightIcon className="h-5 w-5 shrink-0 text-cream-100/85 transition-transform duration-200 group-hover:translate-x-1" />
        </button>

        <form onSubmit={handleSubmit} className="mt-3.5" noValidate>
          <div className="flex items-center gap-2.5">
            <label htmlFor="room-code" className="sr-only">
              {t('home.actions.roomCodeLabel')}
            </label>
            <div className="relative min-w-0 flex-1">
              <FilmIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gold-400" />
              <input
                ref={joinInputRef}
                id="room-code"
                name="roomCode"
                type="text"
                value={roomCode}
                onChange={(event) => onRoomCodeChange(event.target.value)}
                placeholder={t('home.actions.roomCodePlaceholder')}
                maxLength={5}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-invalid={Boolean(joinError)}
                aria-describedby={joinError ? 'room-code-error' : undefined}
                className="h-10 w-full rounded-lg border border-white/10 bg-white/[0.05] pl-9 pr-3 text-sm font-semibold uppercase tracking-[0.2em] text-white outline-none transition placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-cream-500 focus:border-gold-400/60 focus:bg-white/[0.08]"
              />
            </div>
            <button
              type="submit"
              disabled={joining}
              aria-busy={joining}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-linear-to-b from-gold-300 to-gold-500 px-5 text-sm font-bold text-[#231406] shadow-[0_10px_22px_-8px_rgba(242,184,102,0.65),inset_0_1px_0_rgba(255,255,255,0.45)] transition hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-night-900 disabled:cursor-wait disabled:opacity-70"
            >
              {joining && <Spinner className="h-3.5 w-3.5 animate-spin" />}
              {joining ? t('home.actions.joining') : t('home.actions.join')}
            </button>
          </div>
          {joinError && (
            <p
              id="room-code-error"
              role="alert"
              className="mt-2 flex items-center gap-1.5 text-xs text-[#ffa48f]"
            >
              <AlertIcon className="h-3.5 w-3.5 shrink-0" />
              {t(joinError)}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
