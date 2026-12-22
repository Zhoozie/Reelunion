import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { copyText } from '../../lib/clipboard';
import type { RoomSummary } from '../../lib/room';
import {
  AlertIcon,
  CheckIcon,
  ClapperIcon,
  CloseIcon,
  CopyIcon,
  InfoIcon,
  LinkIcon,
  TicketIcon,
  UsersIcon,
} from '../icons';

interface InviteDialogProps {
  room: RoomSummary;
  onClose: () => void;
}

type CopyTarget = 'link' | 'code';

/** 复制成功反馈的展示时长（毫秒） */
const COPIED_FEEDBACK_MS = 2400;

/**
 * 邀请好友弹窗（PRD 4.9）：房间信息（实时成员数）、邀请链接、房间号、底部提示。
 * 复制成功后显示 Copied 反馈，失败时提示手动复制；房间已关闭 / 已满时给出对应提示。
 */
export function InviteDialog({ room, onClose }: InviteDialogProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState<CopyTarget | null>(null);
  const [failed, setFailed] = useState<CopyTarget | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  const inviteUrl = room.inviteUrl || `${window.location.origin}/room/${room.roomCode}`;
  const memberCount = room.members.length;
  const isClosed = room.status === 'closed';
  const isFull = memberCount >= room.maxMembers;

  // 点击 ESC 关闭弹窗
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // 组件卸载时清理反馈定时器
  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    };
  }, []);

  const handleCopy = async (target: CopyTarget) => {
    if (isClosed) return;
    const text = target === 'link' ? inviteUrl : room.roomCode;
    const ok = await copyText(text);
    if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    if (ok) {
      setCopied(target);
      setFailed(null);
      resetTimerRef.current = window.setTimeout(() => setCopied(null), COPIED_FEEDBACK_MS);
    } else {
      setCopied(null);
      setFailed(target);
    }
  };

  const statusBadge = isClosed
    ? {
        label: t('room.invite.statusClosed'),
        dot: 'bg-[#ff7a6b]',
        cls: 'border-[#ff7a6b]/30 bg-[#ff7a6b]/10 text-[#ff9d8f]',
      }
    : isFull
      ? {
          label: t('room.invite.statusFull'),
          dot: 'bg-amber-400',
          cls: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
        }
      : {
          label: t('room.invite.statusActive'),
          dot: 'bg-emerald-400',
          cls: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
        };

  const reminderText = isClosed
    ? t('room.invite.reminderClosed')
    : isFull
      ? t('room.invite.reminderFull')
      : t('room.invite.reminderActive');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-dialog-title"
    >
      <button
        type="button"
        aria-label={t('common.closeDialog')}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm"
      />

      <div className="room-scroll relative max-h-[calc(100svh-24px)] w-full max-w-[510px] overflow-y-auto rounded-2xl border border-white/10 bg-[#0e1a2e] px-5 pb-4 pt-4 shadow-[0_40px_90px_-24px_rgba(0,0,0,0.95)]">
        {/* 弹窗头部 */}
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold-400/35 bg-gold-400/10 text-gold-300 shadow-[0_0_18px_-6px_rgba(242,184,102,0.5)]">
            <UsersIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="invite-dialog-title" className="text-lg font-bold leading-tight text-white">
              {t('room.invite.title')}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-cream-400">{t('room.invite.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-cream-300 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* 1. 房间信息：名称 + 实时成员数 + 房间状态 */}
        <div className="relative mt-3.5 overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.04] px-3.5 py-2.5">
          <ClapperIcon
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-2 right-4 h-16 w-16 -rotate-6 text-white/[0.05]"
          />
          <div className="relative">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-cream-500">
              {t('room.invite.yourRoom')}
            </p>
            <p className="mt-0.5 truncate text-[15px] font-bold text-white" title={room.roomName}>
              {room.roomName}
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-cream-300">
                <UsersIcon className="h-3.5 w-3.5 text-gold-400/90" />
                {t('room.invite.members', { used: memberCount, max: room.maxMembers })}
              </span>
              <span
                className={`inline-flex h-5 shrink-0 items-center gap-1.5 rounded-full border px-2 text-[10px] font-semibold ${statusBadge.cls}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${statusBadge.dot}`} />
                {statusBadge.label}
              </span>
            </div>
          </div>
        </div>

        {/* 2. 邀请链接 */}
        <div className="mt-3.5">
          <div className="flex items-center gap-1.5">
            <LinkIcon className="h-3.5 w-3.5 shrink-0 text-gold-400" />
            <h3 className="text-xs font-semibold text-cream-100">{t('room.invite.linkTitle')}</h3>
          </div>
          <p className="mt-0.5 text-[10.5px] text-cream-500">{t('room.invite.linkDesc')}</p>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={inviteUrl}
              aria-label={t('room.invite.linkAria')}
              title={inviteUrl}
              onFocus={(event) => event.currentTarget.select()}
              className="h-9 min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0a1424] px-3 text-[11.5px] text-cream-100 outline-none transition focus:border-gold-400/50"
            />
            <button
              type="button"
              onClick={() => void handleCopy('link')}
              disabled={isClosed}
              title={
                isClosed ? t('room.invite.copyLinkDisabledTitle') : t('room.invite.copyLinkTitle')
              }
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-linear-to-r from-[#ffe1a6] via-[#f5bd68] to-[#e19b40] px-4 text-xs font-extrabold text-[#2a1806] shadow-[0_10px_22px_-10px_rgba(242,184,102,0.8),inset_0_1px_0_rgba(255,255,255,0.5)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e1a2e] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:brightness-100"
            >
              {copied === 'link' ? (
                <CheckIcon className="h-3.5 w-3.5" />
              ) : (
                <CopyIcon className="h-3.5 w-3.5" />
              )}
              {t('room.invite.copy')}
            </button>
          </div>
          {copied === 'link' && (
            <p
              role="status"
              className="mt-1.5 flex items-center gap-1 text-[10.5px] font-medium text-emerald-300"
            >
              <CheckIcon className="h-3 w-3 shrink-0" />
              {t('room.invite.copiedToClipboard')}
            </p>
          )}
          {failed === 'link' && (
            <p
              role="alert"
              className="mt-1.5 flex items-center gap-1 text-[10.5px] font-medium text-[#ff9d8f]"
            >
              <AlertIcon className="h-3 w-3 shrink-0" />
              {t('room.invite.copyLinkFailed')}
            </p>
          )}
        </div>

        {/* 3. 房间号 */}
        <div className="mt-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <TicketIcon className="h-3.5 w-3.5 shrink-0 text-gold-400" />
              <h3 className="text-xs font-semibold text-cream-100">{t('room.invite.codeTitle')}</h3>
            </div>
            <span className="text-[10px] text-cream-500">{t('room.invite.enterManually')}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div
              aria-label={t('room.invite.codeAria')}
              className="flex h-10 min-w-0 flex-1 select-all items-center justify-center rounded-lg border border-white/10 bg-[#0a1424] pl-[0.4em] text-[17px] font-extrabold tracking-[0.4em] text-white"
            >
              {room.roomCode}
            </div>
            <button
              type="button"
              onClick={() => void handleCopy('code')}
              disabled={isClosed}
              title={
                isClosed ? t('room.invite.copyCodeDisabledTitle') : t('room.invite.copyCodeTitle')
              }
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3.5 text-[11.5px] font-semibold text-cream-100 transition hover:border-gold-400/40 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/10 disabled:hover:bg-white/[0.05] disabled:hover:text-cream-100"
            >
              {copied === 'code' ? (
                <CheckIcon className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <CopyIcon className="h-3.5 w-3.5" />
              )}
              {copied === 'code' ? t('room.invite.copied') : t('room.invite.copyCode')}
            </button>
          </div>
          {failed === 'code' ? (
            <p
              role="alert"
              className="mt-1.5 flex items-center gap-1 text-[10.5px] font-medium text-[#ff9d8f]"
            >
              <AlertIcon className="h-3 w-3 shrink-0" />
              {t('room.invite.copyCodeFailed')}
            </p>
          ) : (
            <p className="mt-1.5 text-[10.5px] text-cream-500">
              {copied === 'code' ? (
                <span
                  role="status"
                  className="inline-flex items-center gap-1 font-medium text-emerald-300"
                >
                  <CheckIcon className="h-3 w-3 shrink-0" />
                  {t('room.invite.copied')}
                </span>
              ) : (
                t('room.invite.codeDesc')
              )}
            </p>
          )}
        </div>

        {/* 4. 底部提示 + Done */}
        <div className="mt-3.5 flex items-center gap-3 border-t border-white/[0.07] pt-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold-400/30 bg-gold-400/10 text-gold-300">
            <InfoIcon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-cream-100">
              {t('room.invite.reminderTitle')}
            </p>
            <p
              className={`mt-0.5 text-[10px] leading-relaxed ${
                isClosed ? 'text-[#ff9d8f]' : isFull ? 'text-amber-200' : 'text-cream-500'
              }`}
            >
              {reminderText}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 shrink-0 items-center rounded-full bg-linear-to-r from-[#ffe1a6] via-[#f5bd68] to-[#e19b40] px-5 text-xs font-extrabold text-[#2a1806] shadow-[0_10px_22px_-10px_rgba(242,184,102,0.8),inset_0_1px_0_rgba(255,255,255,0.5)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e1a2e]"
          >
            {t('common.done')}
          </button>
        </div>
      </div>
    </div>
  );
}
