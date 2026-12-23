import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { ConnectionStatus } from '../../hooks/useConnectionStatus';
import { getAvatarPalette } from '../../lib/identity';
import { formatMessageTime } from '../../lib/format';
import { CHAT_MESSAGE_MAX_LENGTH } from '../../lib/room';
import type { ChatMessage } from '../../lib/room';
import {
  ChatIcon,
  EmojiIcon,
  FilmIcon,
  SendIcon,
  Spinner,
  SyncIcon,
  UsersIcon,
} from '../icons';
import { EmojiPicker } from './EmojiPicker';

/** 进入房间默认加载最近 50 条，向上滚动每次加载更早 50 条（PRD 4.11.4） */
const HISTORY_PAGE_SIZE = 50;
/** 同一用户连续消息合并窗口：60 秒（PRD 4.11.4） */
const GROUP_WINDOW_MS = 60_000;
/** 距离底部多少像素内视为「处于最新消息位置」 */
const BOTTOM_THRESHOLD_PX = 36;
const URL_PATTERN = /(https?:\/\/[^\s]+)/g;

interface ChatPanelProps {
  messages: ChatMessage[];
  currentUserId: string;
  currentUserNickname: string;
  currentUserAvatar: string;
  connectionStatus: ConnectionStatus;
  onSend: (text: string, clientMessageId?: string) => Promise<boolean>;
  /** 从右侧 Chat 入口展开时自动聚焦输入框 */
  focusInput?: boolean;
}

function sortMessages(list: ChatMessage[]): ChatMessage[] {
  return [...list].sort((a, b) => Date.parse(a.sentAt) - Date.parse(b.sentAt));
}

function createClientMessageId(): string {
  return `client_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function detectEmojiOnly(text: string): boolean {
  const compact = text.replace(/\s+/g, '');
  if (!compact) return false;
  return /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\uFE0F|\u200D)+$/u.test(compact);
}

/** 渲染消息正文：支持自动换行、纯 Emoji 放大与安全的外部链接 */
function renderMessageContent(text: string) {
  const parts = text.split(URL_PATTERN);
  return parts.map((part, index) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="underline decoration-current/60 underline-offset-2 transition hover:text-white"
        >
          {part}
        </a>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

function SystemEventIcon({ eventType }: { eventType?: string }) {
  const className = 'h-3 w-3 shrink-0';
  if (eventType === 'videoChanged') return <FilmIcon className={className} />;
  if (eventType === 'playbackSynced') return <SyncIcon className={className} />;
  return <UsersIcon className={className} />;
}

/** 右栏下半部分：房间聊天消息列表、Emoji 选择器与多行输入框 */
export function ChatPanel({
  messages,
  currentUserId,
  currentUserNickname,
  currentUserAvatar,
  connectionStatus,
  onSend,
  focusInput = false,
}: ChatPanelProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [outbox, setOutbox] = useState<ChatMessage[]>([]);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(HISTORY_PAGE_SIZE);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [lastReadMessageId, setLastReadMessageId] = useState<string | null>(
    () => messages[messages.length - 1]?.id ?? null,
  );

  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const emojiPanelRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const pendingScrollRef = useRef<{ height: number; top: number } | null>(null);

  const offline =
    connectionStatus === 'connecting' ||
    connectionStatus === 'disconnected' ||
    connectionStatus === 'reconnecting' ||
    connectionStatus === 'failed';

  const sortedServerMessages = useMemo(() => sortMessages(messages), [messages]);

  // 合并服务端消息与本地发送中/失败消息；服务端已确认的 clientMessageId 不重复展示
  const allMessages = useMemo(() => {
    const serverClientIds = new Set(
      sortedServerMessages
        .map((message) => message.clientMessageId)
        .filter((id): id is string => Boolean(id)),
    );
    const pending = outbox.filter(
      (message) => !message.clientMessageId || !serverClientIds.has(message.clientMessageId),
    );
    return sortMessages([...sortedServerMessages, ...pending]);
  }, [sortedServerMessages, outbox]);

  const visibleMessages = allMessages.slice(-visibleCount);
  const hasEarlier = allMessages.length > visibleCount;
  const latestMessageId = allMessages[allMessages.length - 1]?.id ?? null;

  // 计算未读新消息：仅他人发送的非系统消息；用户回到最新位置后清零（PRD 4.11.5）
  const foundLastReadIndex = lastReadMessageId
    ? allMessages.findIndex((message) => message.id === lastReadMessageId)
    : -1;
  const lastReadIndex =
    foundLastReadIndex >= 0 ? foundLastReadIndex : allMessages.length - 1;
  const newMessages = allMessages.slice(lastReadIndex + 1);
  const unreadIncomingCount = newMessages.filter(
    (message) => message.userId !== currentUserId && message.type !== 'system',
  ).length;
  const showNewMessages = !atBottom && unreadIncomingCount > 0;

  const draftLength = Array.from(draft).length;

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const list = listRef.current;
    if (!list) return;
    list.scrollTo({ top: list.scrollHeight, behavior });
  }, []);

  const markLatestRead = () => {
    if (latestMessageId) setLastReadMessageId(latestMessageId);
  };

  // 进入房间 / 消息追加时，若处于底部则自动滚动；查看历史时不强制滚动
  useEffect(() => {
    if (!nearBottomRef.current) return;
    scrollToBottom();
  }, [allMessages.length, visibleCount, scrollToBottom]);

  // 从 Chat 入口展开时聚焦输入框并定位到最新消息
  useEffect(() => {
    if (!focusInput) return;
    textareaRef.current?.focus();
    scrollToBottom();
  }, [focusInput, scrollToBottom]);

  // 多行输入框自适应高度，最多 4 行
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = '0px';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 96)}px`;
  }, [draft]);

  // 点击外部或按 Escape 关闭 Emoji 选择器
  useEffect(() => {
    if (!emojiOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (emojiPanelRef.current?.contains(target)) return;
      if (emojiButtonRef.current?.contains(target)) return;
      setEmojiOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setEmojiOpen(false);
        textareaRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [emojiOpen]);

  // 加载更早消息后保持当前滚动位置
  useEffect(() => {
    const pending = pendingScrollRef.current;
    if (!pending) return;
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight - pending.height + pending.top;
    pendingScrollRef.current = null;
  }, [visibleCount]);

  const loadEarlier = () => {
    if (!hasEarlier || loadingEarlier) return;
    const list = listRef.current;
    if (list) {
      pendingScrollRef.current = { height: list.scrollHeight, top: list.scrollTop };
    }
    setLoadingEarlier(true);
    window.setTimeout(() => {
      setVisibleCount((count) => count + HISTORY_PAGE_SIZE);
      setLoadingEarlier(false);
    }, 160);
  };

  const handleScroll = () => {
    const list = listRef.current;
    if (!list) return;
    const distance = list.scrollHeight - list.scrollTop - list.clientHeight;
    const near = distance <= BOTTOM_THRESHOLD_PX;
    nearBottomRef.current = near;
    setAtBottom(near);
    if (near) markLatestRead();
    if (list.scrollTop <= 8 && hasEarlier && !loadingEarlier) loadEarlier();
  };

  const handleJumpToLatest = () => {
    nearBottomRef.current = true;
    setAtBottom(true);
    markLatestRead();
    scrollToBottom();
  };

  const insertEmoji = (emoji: string) => {
    const textarea = textareaRef.current;
    const start = textarea?.selectionStart ?? draft.length;
    const end = textarea?.selectionEnd ?? draft.length;
    const next = `${draft.slice(0, start)}${emoji}${draft.slice(end)}`;
    const clamped = Array.from(next).slice(0, CHAT_MESSAGE_MAX_LENGTH).join('');
    setDraft(clamped);
    const emojiChars = Array.from(emoji).length;
    const caretChars = Math.min(
      Array.from(draft.slice(0, start)).length + emojiChars,
      Array.from(clamped).length,
    );
    const caretIndex = Array.from(clamped).slice(0, caretChars).join('').length;
    window.requestAnimationFrame(() => {
      if (!textarea) return;
      textarea.focus();
      textarea.setSelectionRange(caretIndex, caretIndex);
    });
  };

  const sendWithClientId = async (text: string, clientMessageId: string) => {
    setSending(true);
    const success = await onSend(text, clientMessageId);
    if (success) {
      setOutbox((list) => list.filter((message) => message.clientMessageId !== clientMessageId));
    } else {
      setOutbox((list) =>
        list.map((message) =>
          message.clientMessageId === clientMessageId
            ? { ...message, status: 'failed' }
            : message,
        ),
      );
    }
    setSending(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (offline || sending) return;
    const text = draft.replace(/\r\n?/g, '\n').trim();
    if (!text) return;

    const clientMessageId = createClientMessageId();
    const localMessage: ChatMessage = {
      id: clientMessageId,
      clientMessageId,
      userId: currentUserId,
      nickname: currentUserNickname,
      avatar: currentUserAvatar,
      text,
      sentAt: new Date().toISOString(),
      type: detectEmojiOnly(text) ? 'emoji' : 'text',
      status: 'sending',
    };

    setDraft('');
    setEmojiOpen(false);
    setOutbox((list) => [...list, localMessage]);
    nearBottomRef.current = true;
    setAtBottom(true);
    markLatestRead();
    window.requestAnimationFrame(() => scrollToBottom());

    await sendWithClientId(text, clientMessageId);
  };

  const retryMessage = async (message: ChatMessage) => {
    if (!message.clientMessageId || offline || sending) return;
    setOutbox((list) =>
      list.map((item) =>
        item.clientMessageId === message.clientMessageId
          ? { ...item, status: 'sending', sentAt: new Date().toISOString() }
          : item,
      ),
    );
    await sendWithClientId(message.text, message.clientMessageId);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey) return;
    // 中文输入法组合期间按 Enter 不发送
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  };

  const handleDraftChange = (value: string) => {
    setDraft(Array.from(value).slice(0, CHAT_MESSAGE_MAX_LENGTH).join(''));
  };

  // 预先计算消息分组，避免在 JSX 中重复判断
  let previousUserMessage: ChatMessage | null = null;
  const renderedMessages = visibleMessages.map((message) => {
    if (message.type === 'system') {
      previousUserMessage = null;
      return { message, grouped: false };
    }
    const grouped = Boolean(
      previousUserMessage &&
        previousUserMessage.userId === message.userId &&
        previousUserMessage.status !== 'failed' &&
        message.status !== 'failed' &&
        Date.parse(message.sentAt) - Date.parse(previousUserMessage.sentAt) <= GROUP_WINDOW_MS,
    );
    previousUserMessage = message;
    return { message, grouped };
  });

  return (
    <section
      className="flex min-h-0 flex-1 flex-col px-3.5 pb-3 pt-3"
      aria-label={t('room.chat.aria')}
    >
      <div className="flex items-center gap-2">
        <ChatIcon className="h-4 w-4 text-gold-400" />
        <h2 className="text-[12px] font-bold text-white">{t('room.chat.title')}</h2>
      </div>

      <div className="relative mt-2.5 flex min-h-[80px] flex-1 flex-col lg:min-h-0">
        <div
          ref={listRef}
          onScroll={handleScroll}
          className="room-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1"
          role="log"
          aria-live="polite"
          aria-label={t('room.chat.logAria')}
        >
          {hasEarlier && (
            <button
              type="button"
              onClick={loadEarlier}
              disabled={loadingEarlier}
              className="mx-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-medium text-cream-300 transition hover:border-gold-400/40 hover:text-gold-200 disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
            >
              {loadingEarlier && <Spinner className="h-3 w-3 animate-spin" />}
              {loadingEarlier ? t('room.chat.loadingEarlier') : t('room.chat.loadEarlier')}
            </button>
          )}

          {visibleMessages.length === 0 ? (
            <div className="m-auto flex flex-col items-center gap-1 text-center">
              <ChatIcon className="h-6 w-6 text-cream-500/60" />
              <p className="text-[11.5px] font-semibold text-cream-300">
                {t('room.chat.emptyLine1')}
              </p>
              <p className="text-[10.5px] text-cream-500">{t('room.chat.emptyLine2')}</p>
            </div>
          ) : (
            renderedMessages.map(({ message, grouped }) => {
              if (message.type === 'system') {
                const eventType = message.metadata?.eventType;
                const eventData = message.metadata?.eventData ?? {};
                const content = eventType
                  ? t(`room.chat.system.${eventType}`, {
                      name: eventData.name,
                      title: eventData.title,
                      defaultValue: message.text,
                    })
                  : message.text;
                return (
                  <div
                    key={message.id}
                    className="my-0.5 flex items-center justify-center gap-1.5 px-2 text-center text-[10px] leading-relaxed text-cream-500"
                  >
                    <span className="text-gold-400/60">
                      <SystemEventIcon eventType={eventType} />
                    </span>
                    <span>{content}</span>
                  </div>
                );
              }

              const isOwn = message.userId === currentUserId;
              const isEmojiOnly = message.type === 'emoji';
              const isSending = message.status === 'sending';
              const isFailed = message.status === 'failed';
              const palette = getAvatarPalette(message.nickname || currentUserNickname);

              return (
                <div
                  key={message.id}
                  className={`flex items-start gap-2 ${isOwn ? 'flex-row-reverse' : ''} ${
                    grouped ? 'mt-0.5' : ''
                  }`}
                >
                  {grouped ? (
                    <span className="h-7 w-7 shrink-0" aria-hidden="true" />
                  ) : (
                    <span
                      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
                      style={{
                        backgroundImage: `linear-gradient(140deg, ${palette.from}, ${palette.to})`,
                      }}
                      aria-hidden="true"
                    >
                      {message.avatar || 'R'}
                    </span>
                  )}

                  <div
                    className={`flex min-w-0 max-w-[82%] flex-col ${
                      isOwn ? 'items-end' : 'items-start'
                    }`}
                  >
                    {!grouped && (
                      <p
                        className={`flex items-center gap-1.5 text-[10px] ${
                          isOwn ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span
                          className={`font-semibold ${
                            isOwn ? 'text-gold-100' : 'text-cream-100'
                          }`}
                        >
                          {isOwn ? t('common.you') : message.nickname}
                        </span>
                        <span className="text-cream-500">
                          {formatMessageTime(message.sentAt)}
                        </span>
                      </p>
                    )}

                    <p
                      className={`mt-1 max-w-full whitespace-pre-wrap break-words text-[11.5px] leading-relaxed ${
                        isEmojiOnly
                          ? 'border-0 bg-transparent px-1 py-0.5 text-[21px] leading-tight'
                          : `rounded-2xl border px-2.5 py-1.5 ${
                              isFailed
                                ? 'border-[#ff7a6b]/40 bg-[#3a1218]/65 text-[#ffb8ad]'
                                : isOwn
                                  ? 'rounded-tr-md border-gold-400/30 bg-gold-400/20 text-gold-50'
                                  : 'rounded-tl-md border-white/[0.06] bg-white/[0.06] text-cream-100'
                            }`
                      } ${isSending ? 'opacity-60' : ''}`}
                    >
                      {renderMessageContent(message.text)}
                    </p>

                    {isSending && (
                      <span className="mt-0.5 flex items-center gap-1 text-[9.5px] text-cream-500">
                        <Spinner className="h-2.5 w-2.5 animate-spin" />
                        {t('room.chat.messageSending')}
                      </span>
                    )}

                    {isFailed && (
                      <span
                        className={`mt-1 flex items-center gap-1.5 text-[10px] text-[#ff9d8f] ${
                          isOwn ? 'justify-end' : ''
                        }`}
                      >
                        <span>{t('room.chat.messageFailed')}</span>
                        <button
                          type="button"
                          onClick={() => void retryMessage(message)}
                          disabled={offline || sending}
                          className="rounded px-1 py-0.5 font-semibold underline decoration-[#ff9d8f]/60 underline-offset-2 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
                        >
                          {t('room.chat.retry')}
                        </button>
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {showNewMessages && (
          <button
            type="button"
            onClick={handleJumpToLatest}
            className="absolute bottom-2 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-gold-400/40 bg-[#12213a]/95 px-3 py-1 text-[10px] font-semibold text-gold-100 shadow-[0_10px_24px_-10px_rgba(0,0,0,0.9)] backdrop-blur-md transition hover:border-gold-300/70 hover:bg-[#182b49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
          >
            {t('room.chat.newMessages', { n: unreadIncomingCount })}
            <span aria-hidden="true">↓</span>
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="relative mt-2.5" noValidate>
        {emojiOpen && (
          <div ref={emojiPanelRef}>
            <EmojiPicker onSelect={insertEmoji} />
          </div>
        )}

        {offline && (
          <p className="mb-2 flex items-center gap-1.5 rounded-lg border border-[#ff9d8a]/25 bg-[#ff9d8a]/10 px-2.5 py-1.5 text-[10px] text-[#ffb8ad]">
            {(connectionStatus === 'reconnecting' || connectionStatus === 'connecting') && (
              <Spinner className="h-3 w-3 shrink-0 animate-spin" />
            )}
            {connectionStatus === 'reconnecting' || connectionStatus === 'connecting'
              ? t('room.chat.reconnecting')
              : t('room.chat.connectionLost')}
          </p>
        )}

        <div className="flex items-end gap-1.5">
          <button
            ref={emojiButtonRef}
            type="button"
            onClick={() => setEmojiOpen((open) => !open)}
            disabled={offline}
            aria-label={t('room.chat.insertEmoji')}
            aria-expanded={emojiOpen}
            aria-haspopup="dialog"
            title={t('room.chat.insertEmoji')}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 disabled:cursor-not-allowed disabled:opacity-45 ${
              emojiOpen
                ? 'border-gold-400/50 bg-gold-400/15 text-gold-200'
                : 'border-white/10 bg-white/[0.04] text-cream-300 hover:border-gold-400/35 hover:text-gold-200'
            }`}
          >
            <EmojiIcon className="h-4 w-4" />
          </button>

          <label htmlFor="chat-message" className="sr-only">
            {t('room.chat.inputLabel')}
          </label>
          <textarea
            ref={textareaRef}
            id="chat-message"
            name="message"
            rows={1}
            value={draft}
            onChange={(event) => handleDraftChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('room.chat.placeholder')}
            disabled={offline}
            autoComplete="off"
            className="room-scroll block max-h-24 min-h-9 w-full min-w-0 resize-none rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-xs leading-5 text-cream-100 outline-none transition placeholder:text-cream-500 focus:border-gold-400/60 focus:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-55"
          />

          <button
            type="submit"
            disabled={offline || sending || draft.trim().length === 0}
            aria-label={t('room.chat.send')}
            title={t('room.chat.send')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-gold-300 to-gold-500 text-[#231406] shadow-[0_8px_18px_-8px_rgba(242,184,102,0.7),inset_0_1px_0_rgba(255,255,255,0.45)] transition hover:brightness-105 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-night-900 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {sending ? <Spinner className="h-4 w-4 animate-spin" /> : <SendIcon className="h-4 w-4" />}
          </button>
        </div>

        {draftLength >= 450 && (
          <p className="mt-1 text-right text-[9px] tabular-nums text-cream-500">
            {draftLength}/{CHAT_MESSAGE_MAX_LENGTH}
          </p>
        )}
      </form>
    </section>
  );
}
