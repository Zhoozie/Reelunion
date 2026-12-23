import { useTranslation } from 'react-i18next';
import { getAvatarPalette } from '../../lib/identity';
import type { RoomMember } from '../../lib/room';
import { UserPlusIcon } from '../icons';

interface MembersPanelProps {
  members: RoomMember[];
  currentUserId: string;
  maxMembers: number;
  onInvite: () => void;
}

/** 右栏上半部分：正在观看人数、成员列表与邀请入口 */
export function MembersPanel({
  members,
  currentUserId,
  maxMembers,
  onInvite,
}: MembersPanelProps) {
  const { t } = useTranslation();

  return (
    <section className="flex flex-col px-3.5 pb-3 pt-3" aria-label={t('room.members.aria')}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11.5px] font-medium text-cream-300">
          {t('room.social.watching', { n: members.length })}
        </p>
        <span
          className="text-[10px] tabular-nums text-cream-500"
          title={t('room.members.limitTitle', { n: members.length, max: maxMembers })}
        >
          {members.length}/{maxMembers}
        </span>
      </div>

      <ul className="room-scroll mt-2.5 flex max-h-[176px] flex-col gap-2.5 overflow-y-auto pr-0.5">
        {members.map((member) => {
          const isSelf = member.userId === currentUserId;
          const isHost = member.role === 'host';
          const online = member.status === 'online';
          const palette = getAvatarPalette(member.nickname);

          return (
            <li key={member.userId} className="flex items-center gap-2.5">
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]">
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

              <div className="min-w-0 flex-1">
                <p className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-cream-100">
                    {isSelf ? t('common.you') : member.nickname}
                  </span>
                  {isHost && (
                    <span className="inline-flex h-[17px] shrink-0 items-center rounded-md border border-gold-400/35 bg-gold-400/15 px-1.5 text-[9px] font-semibold text-gold-200">
                      {t('common.host')}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[10px] text-cream-500">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      online ? 'bg-emerald-400' : 'bg-cream-500/70'
                    }`}
                    aria-hidden="true"
                  />
                  {online ? t('room.members.online') : t('room.members.offline')}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={onInvite}
        className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-gold-400/35 bg-gold-400/[0.07] text-[11.5px] font-semibold text-gold-200 transition hover:border-gold-300/60 hover:bg-gold-400/[0.15] hover:text-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
      >
        <UserPlusIcon className="h-4 w-4" />
        {t('room.members.invite')}
      </button>
    </section>
  );
}
