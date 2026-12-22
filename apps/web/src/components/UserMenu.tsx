import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  NICKNAME_MAX_LENGTH,
  NICKNAME_MIN_LENGTH,
  getAvatarPalette,
  normalizeNickname,
  validateNickname,
} from '../lib/identity';
import type { GuestIdentity } from '../lib/identity';
import type { ToastType } from '../hooks/useToast';
import { navigate } from '../hooks/useRouter';
import { ChevronDownIcon, ChevronRightIcon, EditIcon, InfoIcon } from './icons';

interface UserMenuProps {
  identity: GuestIdentity;
  onRename: (nickname: string) => void;
  onNotify: (type: ToastType, message: string) => void;
}

const FIELD_LABEL_CLASS =
  'text-[9.5px] font-semibold uppercase tracking-[0.14em] text-cream-500';
const FOOTER_ITEM_CLASS =
  'flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-xs font-medium text-cream-200 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60';

/**
 * 个人资料下拉面板（Profile Popover）：
 * Profile Header / Edit Profile（点击编辑后进入）/ Footer（Edit Profile、About Reelunion）。
 */
export function UserMenu({ identity, onRename, onNotify }: UserMenuProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(identity.nickname);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const palette = getAvatarPalette(identity.nickname);
  const avatarText = identity.avatar.text || 'R';
  const liveError = validateNickname(draft);
  const liveErrorMessage = liveError
    ? t(liveError, { min: NICKNAME_MIN_LENGTH, max: NICKNAME_MAX_LENGTH })
    : null;

  // 点击面板外部或按 ESC 关闭 / 退出编辑
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setEditing(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (editing) {
        // 编辑中按 ESC 等同于取消，恢复原昵称
        setDraft(identity.nickname);
        setEditing(false);
        return;
      }
      setOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, editing, identity.nickname]);

  // 进入编辑状态时自动聚焦并选中昵称
  useEffect(() => {
    if (!open || !editing) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [open, editing]);

  const toggleOpen = () => {
    if (!open) {
      setDraft(identity.nickname);
      setEditing(false);
    }
    setOpen((value) => !value);
  };

  const startEditing = () => {
    setDraft(identity.nickname);
    setEditing(true);
  };

  const cancelEditing = () => {
    setDraft(identity.nickname);
    setEditing(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (liveError) return;

    const nickname = normalizeNickname(draft);
    if (nickname !== identity.nickname) {
      onRename(nickname);
      onNotify('success', t('userMenu.profileUpdated'));
    }
    setDraft(nickname);
    setEditing(false);
  };

  const handleAbout = () => {
    setOpen(false);
    setEditing(false);
    navigate('/about');
  };

  const avatarStyle = {
    backgroundImage: `linear-gradient(140deg, ${palette.from}, ${palette.to})`,
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={toggleOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="user-menu-panel"
        aria-label={t('userMenu.openProfile', { nickname: identity.nickname })}
        className="flex items-center gap-2.5 rounded-full border border-white/[0.06] bg-white/[0.04] py-1 pl-1 pr-2.5 transition hover:border-gold-400/35 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
      >
        <span
          className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_10px_rgba(0,0,0,0.35)]"
          style={avatarStyle}
          aria-hidden="true"
        >
          {avatarText}
        </span>
        <span className="hidden max-w-[120px] truncate text-sm font-medium text-cream-100 sm:block">
          {identity.nickname}
        </span>
        <ChevronDownIcon
          className={`h-4 w-4 text-cream-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          id="user-menu-panel"
          role="dialog"
          aria-label={t('userMenu.profile')}
          className="room-scroll absolute right-0 top-[calc(100%+12px)] max-h-[calc(100svh-84px)] w-[min(320px,calc(100vw-2rem))] origin-top-right overflow-y-auto rounded-2xl border border-white/10 bg-[#0d1729]/95 shadow-[0_28px_60px_-16px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl animate-menu-in"
        >
          {/* 1. Profile Header：身份信息 */}
          <div className="px-4 pb-3.5 pt-4">
            <div className="flex items-center gap-3">
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_16px_rgba(0,0,0,0.4)]"
                style={avatarStyle}
                aria-hidden="true"
              >
                {avatarText}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-bold text-white">{identity.nickname}</p>
                <p className="mt-1 flex items-center gap-1.5 text-[11px] text-cream-300">
                  <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  {t('userMenu.guestStatus')}
                </p>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-cream-400">
              {t('userMenu.welcome')}
            </p>
          </div>

          {/* 2. Edit Profile：点击 Edit Profile 后才进入编辑状态 */}
          {editing && (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="border-t border-white/[0.07] px-4 py-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-cream-100">{t('userMenu.editProfile')}</p>
                <span className="rounded-full bg-gold-400/15 px-2 py-0.5 text-[9.5px] font-semibold text-gold-200">
                  {t('userMenu.editing')}
                </span>
              </div>

              <label htmlFor="nickname-input" className={`mt-2.5 block ${FIELD_LABEL_CLASS}`}>
                {t('userMenu.displayName')}
              </label>
              <input
                ref={inputRef}
                id="nickname-input"
                type="text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={24}
                autoComplete="off"
                spellCheck={false}
                placeholder={t('userMenu.displayNamePlaceholder')}
                aria-invalid={Boolean(liveError)}
                aria-describedby={liveError ? 'nickname-error' : 'nickname-hint'}
                className="mt-1.5 h-9 w-full rounded-lg border border-white/10 bg-white/[0.05] px-3 text-sm text-cream-100 outline-none transition placeholder:text-cream-500 focus:border-gold-400/60 focus:bg-white/[0.08]"
              />
              {liveErrorMessage ? (
                <p id="nickname-error" role="alert" className="mt-1.5 text-[11px] text-[#ffa48f]">
                  {liveErrorMessage}
                </p>
              ) : (
                <p id="nickname-hint" className="mt-1.5 text-[10.5px] leading-relaxed text-cream-500">
                  {t('userMenu.nicknameHint')}
                </p>
              )}

              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={cancelEditing}
                  className="h-8 rounded-lg px-3 text-xs font-medium text-cream-300 transition hover:bg-white/[0.06] hover:text-cream-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={Boolean(liveError)}
                  className="h-8 rounded-lg bg-linear-to-b from-gold-300 to-gold-500 px-3.5 text-xs font-bold text-[#231406] shadow-[0_8px_18px_-8px_rgba(242,184,102,0.7),inset_0_1px_0_rgba(255,255,255,0.45)] transition hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-night-800 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:brightness-100 disabled:active:scale-100"
                >
                  {t('common.saveChanges')}
                </button>
              </div>
            </form>
          )}

          {/* 3. Footer：辅助功能 */}
          <div className="border-t border-white/[0.07] p-1.5">
            <button
              type="button"
              onClick={startEditing}
              aria-pressed={editing}
              className={FOOTER_ITEM_CLASS}
            >
              <EditIcon className="h-3.5 w-3.5 shrink-0 text-gold-300" />
              {t('userMenu.editProfile')}
            </button>
            <button type="button" onClick={handleAbout} className={FOOTER_ITEM_CLASS}>
              <InfoIcon className="h-3.5 w-3.5 shrink-0 text-gold-300" />
              {t('userMenu.aboutReelunion')}
              <ChevronRightIcon className="ml-auto h-3.5 w-3.5 text-cream-500" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
