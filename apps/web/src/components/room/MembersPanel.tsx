import { useTranslation } from 'react-i18next';
import { getAvatarPalette } from '../../lib/identity';
import type { RoomMember } from '../../lib/room';
import { CrownIcon, UsersIcon } from '../icons';

interface MembersPanelProps {
  members: RoomMember[];
  currentUserId: string;
  maxMembers: number;
}

export function MembersPanel({ members, currentUserId, maxMembers }: MembersPanelProps) {
  const { t } = useTranslation();

  return (
    <section
      className="rounded-xl border border-white/[0.07] bg-[#0e1a2e]/90 p-2.5 shadow-[0_18px_44px_-22px_rgba(0,0,0,0.9)] backdrop-blur-md"
      aria-label={t('room.members.aria')}
    >
      <div className="flex items-center gap-2">
        <UsersIcon className="h-4 w-4 text-gold-400" />
        <h2 className="text-[13px] font-bold text-white">
          {t('room.members.title', { n: members.length })}
        </h2>
        <span
          className="text-[11px] text-cream-500"
          title={t('room.members.limitTitle', { n: members.length, max: maxMembers })}
        >
          / {maxMembers}
        </span>
      </div>

      <ul className="room-scroll mt-2 flex max-h-[168px] flex-col gap-2 overflow-y-auto pr-0.5">
        {members.map((member) => {
          const isSelf = member.userId === currentUserId;
          const isHost = member.role === 'host';
          const online = member.status === 'online';
          const palette = getAvatarPalette(member.nickname);

          return (
            <li key={member.userId} className="flex items-center gap-2.5">
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]">
                <span
                  className="absolute inset-0 rounded-full"
                  style={{
                    backgroundImage: `linear-gradient(140deg, ${palette.from}, ${palette.to})`,
                  }}
                  aria-hidden="true"
                />
                <span className="relative">{member.avatar || 'R'}</span>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0e1a2e] ${
                    online ? 'bg-emerald-400' : 'bg-cream-500/70'
                  }`}
                  aria-hidden="true"
                />
                <span className="sr-only">
                  {online ? t('room.members.online') : t('room.members.offline')}
                </span>
              </span>

              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-cream-100">
                    {isSelf ? t('common.you') : member.nickname}
                  </span>
                  {isHost && <CrownIcon className="h-3.5 w-3.5 shrink-0 text-gold-300" />}
                </p>
                {isHost && (
                  <p className="mt-0.5 text-[10.5px] text-gold-300/90">{t('common.host')}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
