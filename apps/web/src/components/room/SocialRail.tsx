import { useTranslation } from 'react-i18next';
import { getAvatarPalette } from '../../lib/identity';
import type { RoomMember } from '../../lib/room';
import { MembersIcon, MessageBubbleIcon } from '../icons';
import { RailTooltip } from './RailTooltip';

interface SocialRailProps {
  members: RoomMember[];
  currentUserId: string;
  unreadCount: number;
  onExpandMembers: () => void;
  onExpandChat: () => void;
}

/** 右栏收起态：成员头像轨道 + 底部聊天入口与未读角标 */
export function SocialRail({
  members,
  currentUserId,
  unreadCount,
  onExpandMembers,
  onExpandChat,
}: SocialRailProps) {
  const { t } = useTranslation();
  const onlineCount = members.filter((member) => member.status === 'online').length;
  const visibleMembers = members.slice(0, 4);
  const moreCount = members.length - visibleMembers.length;
  const membersTip = t('room.rail.membersTip', { online: onlineCount });
  const chatLabel =
    unreadCount > 0 ? t('room.rail.chatUnreadTip', { n: unreadCount }) : t('room.rail.chatTip');

  return (
    <aside
      className="relative z-20 flex w-[68px] shrink-0 flex-col items-center rounded-2xl border border-gold-400/25 bg-linear-to-b from-[#101e36]/95 via-[#0b1628]/95 to-[#081221]/95 px-2 py-3 shadow-[0_22px_54px_-26px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.06),0_0_28px_-14px_rgba(242,184,102,0.4)] backdrop-blur-md lg:h-full"
      aria-label={t('room.page.asideAria')}
    >
      {/* 顶部暖金氛围光 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2 top-0 h-20 rounded-full bg-gold-400/10 blur-2xl"
      />

      {/* 展开成员区域 */}
      <button
        type="button"
        onClick={onExpandMembers}
        aria-label={membersTip}
        title={membersTip}
        className="group relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-gold-400/40 bg-linear-to-br from-gold-400/25 to-gold-400/[0.06] text-gold-200 shadow-[0_8px_20px_-12px_rgba(242,184,102,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-gold-300/70 hover:text-gold-100 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
      >
        <MembersIcon className="h-[18px] w-[18px]" />
        {onlineCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0b1628] bg-emerald-400"
          />
        )}
        <RailTooltip side="left" label={membersTip} />
      </button>

      {/* 成员头像快速预览 */}
      <div className="mt-2.5 flex flex-col items-center gap-1.5">
        {visibleMembers.map((member) => {
          const isSelf = member.userId === currentUserId;
          const isHost = member.role === 'host';
          const online = member.status === 'online';
          const palette = getAvatarPalette(member.nickname);
          const label = `${isSelf ? t('common.you') : member.nickname}${
            isHost ? ` · ${t('common.host')}` : ''
          }`;

          return (
            <button
              key={member.userId}
              type="button"
              onClick={onExpandMembers}
              aria-label={label}
              title={label}
              className="group relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
            >
              <span className="relative flex h-9 w-9 items-center justify-center rounded-full text-[12px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_16px_-10px_rgba(0,0,0,0.9)] ring-2 ring-[#0b1628] transition duration-200 group-hover:scale-105 group-hover:ring-gold-400/55">
                <span
                  className="absolute inset-0 rounded-full"
                  style={{
                    backgroundImage: `linear-gradient(140deg, ${palette.from}, ${palette.to})`,
                  }}
                  aria-hidden="true"
                />
                <span className="relative">{member.avatar || 'R'}</span>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0b1628] ${
                    online ? 'bg-emerald-400' : 'bg-cream-500/70'
                  }`}
                  aria-hidden="true"
                />
              </span>
              <RailTooltip side="left" label={label} />
            </button>
          );
        })}
        {moreCount > 0 && (
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[10px] font-semibold text-cream-300">
            +{moreCount}
          </span>
        )}
      </div>

      {/* 底部聊天入口 + 未读角标 */}
      <div className="mt-auto flex flex-col items-center gap-2.5">
        <span
          aria-hidden="true"
          className="h-px w-7 shrink-0 bg-linear-to-r from-transparent via-white/15 to-transparent"
        />
        <button
          type="button"
          onClick={onExpandChat}
          aria-label={chatLabel}
          title={chatLabel}
          className="group relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.045] text-cream-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition hover:border-gold-400/45 hover:bg-gold-400/10 hover:text-gold-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
        >
          <MessageBubbleIcon className="h-[18px] w-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-[#0b1628] bg-[#e2574c] px-1 text-[9px] font-bold leading-none text-white shadow-[0_0_12px_rgba(226,87,76,0.55)]">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
          <RailTooltip side="left" label={chatLabel} />
        </button>
      </div>
    </aside>
  );
}
