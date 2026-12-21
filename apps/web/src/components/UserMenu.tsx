import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  getAvatarPalette,
  normalizeNickname,
  validateNickname,
} from '../lib/identity';
import type { GuestIdentity } from '../lib/identity';
import type { ToastType } from '../hooks/useToast';
import { ChevronDownIcon } from './icons';

interface UserMenuProps {
  identity: GuestIdentity;
  onRename: (nickname: string) => void;
  onNotify: (type: ToastType, message: string) => void;
}

export function UserMenu({ identity, onRename, onNotify }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(identity.nickname);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const palette = getAvatarPalette(identity.nickname);
  const avatarText = identity.avatar.text || 'R';

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [open]);

  const toggleOpen = () => {
    if (!open) {
      setDraft(identity.nickname);
      setError(null);
    }
    setOpen((value) => !value);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validationError = validateNickname(draft);
    if (validationError) {
      setError(validationError);
      return;
    }

    const nickname = normalizeNickname(draft);
    if (nickname === identity.nickname) {
      setOpen(false);
      return;
    }

    onRename(nickname);
    onNotify('success', '昵称已更新');
    setOpen(false);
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
        aria-label={`当前游客 ${identity.nickname}，点击编辑昵称`}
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
          aria-label="游客资料"
          className="absolute right-0 top-[calc(100%+12px)] w-[min(300px,calc(100vw-2rem))] origin-top-right rounded-2xl border border-gold-400/20 bg-night-800/95 p-4 shadow-[0_28px_60px_-16px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl animate-menu-in"
        >
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
              style={avatarStyle}
              aria-hidden="true"
            >
              {avatarText}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-cream-100">
                {identity.nickname}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-cream-400">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                游客模式 · 无需注册
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-4 border-t border-white/[0.07] pt-4"
            noValidate
          >
            <label htmlFor="nickname-input" className="text-xs font-medium text-cream-300">
              修改昵称
            </label>
            <input
              ref={inputRef}
              id="nickname-input"
              type="text"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                if (error) setError(null);
              }}
              maxLength={24}
              autoComplete="off"
              spellCheck={false}
              placeholder="输入新昵称"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'nickname-error' : 'nickname-hint'}
              className="mt-2 h-10 w-full rounded-lg border border-white/10 bg-white/[0.05] px-3 text-sm text-cream-100 outline-none transition placeholder:text-cream-500 focus:border-gold-400/60 focus:bg-white/[0.08]"
            />
            {error ? (
              <p id="nickname-error" role="alert" className="mt-2 text-xs text-[#ffa48f]">
                {error}
              </p>
            ) : (
              <p id="nickname-hint" className="mt-2 text-[11px] text-cream-500">
                2–20 个字符，保存后立即生效
              </p>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-9 rounded-lg px-3.5 text-sm font-medium text-cream-300 transition hover:bg-white/[0.06] hover:text-cream-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50"
              >
                取消
              </button>
              <button
                type="submit"
                className="h-9 rounded-lg bg-linear-to-b from-gold-300 to-gold-500 px-4 text-sm font-bold text-[#231406] shadow-[0_8px_18px_-8px_rgba(242,184,102,0.7),inset_0_1px_0_rgba(255,255,255,0.45)] transition hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-night-800"
              >
                保存
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
