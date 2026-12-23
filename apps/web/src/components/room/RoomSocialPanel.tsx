import { useTranslation } from 'react-i18next';
import type { ConnectionStatus } from '../../hooks/useConnectionStatus';
import type { ChatMessage, RoomMember } from '../../lib/room';
import { ChevronRightIcon, UsersIcon } from '../icons';
import { ChatPanel } from './ChatPanel';
import { MembersPanel } from './MembersPanel';

interface RoomSocialPanelProps {
  members: RoomMember[];
  maxMembers: number;
  messages: ChatMessage[];
  currentUserId: string;
  currentUserNickname: string;
  currentUserAvatar: string;
  connectionStatus: ConnectionStatus;
  /** 从右侧 Chat 入口展开时聚焦聊天输入框 */
  focusChat?: boolean;
  onCollapse: () => void;
  onInvite: () => void;
  onSend: (text: string) => Promise<boolean>;
}

/**
 * 右栏「Members & Social」统一面板：上方成员列表与邀请入口，
 * 分隔线下方为 Room Chat 消息列表与输入框；点击折叠按钮收起为右侧图标轨道。
 */
export function RoomSocialPanel({
  members,
  maxMembers,
  messages,
  currentUserId,
  currentUserNickname,
  currentUserAvatar,
  connectionStatus,
  focusChat = false,
  onCollapse,
  onInvite,
  onSend,
}: RoomSocialPanelProps) {
  const { t } = useTranslation();

  return (
    <aside
      className="flex h-[460px] min-h-0 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b1628]/85 shadow-[0_22px_54px_-26px_rgba(0,0,0,0.95)] backdrop-blur-md lg:h-full"
      aria-label={t('room.page.asideAria')}
    >
      <header className="flex items-center gap-2.5 border-b border-white/[0.07] px-3.5 py-2.5">
        <button
          type="button"
          onClick={onCollapse}
          aria-label={t('room.social.collapse')}
          aria-expanded="true"
          title={t('room.social.collapse')}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-cream-300 transition hover:border-gold-400/40 hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
        >
          <ChevronRightIcon className="h-3.5 w-3.5" />
        </button>
        <div className="ml-auto flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-400/25 bg-gold-400/10 text-gold-300">
            <UsersIcon className="h-4 w-4" />
          </span>
          <h2 className="min-w-0 truncate text-[13px] font-bold text-white">
            {t('room.social.title')}
          </h2>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col">
        <MembersPanel
          members={members}
          currentUserId={currentUserId}
          maxMembers={maxMembers}
          onInvite={onInvite}
        />
        <div className="mx-3.5 h-px shrink-0 bg-white/[0.07]" />
        <ChatPanel
          messages={messages}
          currentUserId={currentUserId}
          currentUserNickname={currentUserNickname}
          currentUserAvatar={currentUserAvatar}
          connectionStatus={connectionStatus}
          onSend={onSend}
          focusInput={focusChat}
        />
      </div>
    </aside>
  );
}
