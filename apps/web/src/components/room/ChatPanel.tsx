import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { getAvatarPalette } from '../../lib/identity';
import { formatMessageTime } from '../../lib/format';
import { CHAT_MESSAGE_MAX_LENGTH } from '../../lib/room';
import type { ChatMessage } from '../../lib/room';
import { ChatIcon, EmojiIcon, SendIcon, Spinner } from '../icons';

interface ChatPanelProps {
  messages: ChatMessage[];
  currentUserId: string;
  onSend: (text: string) => Promise<boolean>;
}

export function ChatPanel({ messages, currentUserId, onSend }: ChatPanelProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  // 新消息到达时滚动到底部
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    setSending(true);
    const success = await onSend(text);
    setSending(false);
    // 发送失败时保留输入内容，便于用户重试
    if (success) setDraft('');
  };

  return (
    <section
      className="flex h-[320px] min-h-0 flex-col rounded-xl border border-white/[0.07] bg-[#0e1a2e]/90 p-2.5 shadow-[0_18px_44px_-22px_rgba(0,0,0,0.9)] backdrop-blur-md lg:h-auto lg:flex-1"
      aria-label={t('room.chat.aria')}
    >
      <div className="flex items-center gap-2">
        <ChatIcon className="h-4 w-4 text-gold-400" />
        <h2 className="text-[13px] font-bold text-white">{t('room.chat.title')}</h2>
      </div>

      <div
        ref={listRef}
        className="room-scroll mt-2 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-1"
        role="log"
        aria-live="polite"
        aria-label={t('room.chat.logAria')}
      >
        {messages.length === 0 ? (
          <p className="m-auto text-center text-[11.5px] leading-relaxed text-cream-500">
            {t('room.chat.emptyLine1')}
            <br />
            {t('room.chat.emptyLine2')}
          </p>
        ) : (
          messages.map((message) => {
            const isOwn = message.userId === currentUserId;
            const palette = getAvatarPalette(message.nickname);

            return (
              <div key={message.id} className="flex items-start gap-2">
                <span
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
                  style={{
                    backgroundImage: `linear-gradient(140deg, ${palette.from}, ${palette.to})`,
                  }}
                  aria-hidden="true"
                >
                  {message.avatar || 'R'}
                </span>
                <div className="flex min-w-0 max-w-[82%] flex-col items-start">
                  <p className="flex items-center gap-1.5 text-[10.5px]">
                    <span className={`font-semibold ${isOwn ? 'text-gold-100' : 'text-cream-100'}`}>
                      {isOwn ? t('common.you') : message.nickname}
                    </span>
                    <span className="text-cream-500">{formatMessageTime(message.sentAt)}</span>
                  </p>
                  <p
                    className={`mt-1 rounded-2xl rounded-tl-md border px-3 py-1.5 text-xs leading-relaxed break-words ${
                      isOwn
                        ? 'border-gold-400/25 bg-gold-400/15 text-gold-100'
                        : 'border-white/[0.06] bg-white/[0.06] text-cream-100'
                    }`}
                  >
                    {message.text}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-2 flex items-center gap-2" noValidate>
        <label htmlFor="chat-message" className="sr-only">
          {t('room.chat.inputLabel')}
        </label>
        <div className="relative min-w-0 flex-1">
          <input
            id="chat-message"
            name="message"
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t('room.chat.placeholder')}
            maxLength={CHAT_MESSAGE_MAX_LENGTH}
            autoComplete="off"
            className="h-9 w-full rounded-lg border border-white/10 bg-white/[0.05] pl-3 pr-9 text-xs text-cream-100 outline-none transition placeholder:text-cream-500 focus:border-gold-400/60 focus:bg-white/[0.08]"
          />
          <button
            type="button"
            onClick={() => setDraft((value) => `${value}😊`.slice(0, CHAT_MESSAGE_MAX_LENGTH))}
            aria-label={t('room.chat.insertEmoji')}
            title={t('room.chat.insertEmoji')}
            className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-cream-400 transition hover:bg-white/[0.08] hover:text-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
          >
            <EmojiIcon className="h-4 w-4" />
          </button>
        </div>
        <button
          type="submit"
          disabled={sending || draft.trim().length === 0}
          aria-label={t('room.chat.send')}
          title={t('room.chat.send')}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-gold-300 to-gold-500 text-[#231406] shadow-[0_8px_18px_-8px_rgba(242,184,102,0.7),inset_0_1px_0_rgba(255,255,255,0.45)] transition hover:brightness-105 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-night-900 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {sending ? <Spinner className="h-4 w-4 animate-spin" /> : <SendIcon className="h-4 w-4" />}
        </button>
      </form>
    </section>
  );
}
