import { useTranslation } from 'react-i18next';
import type { GuestIdentity } from '../lib/identity';
import type { ToastType } from '../hooks/useToast';
import { HomeIcon, JoinIcon, PlayIcon, ReelIcon } from './icons';
import { LanguageMenu } from './LanguageMenu';
import { UserMenu } from './UserMenu';

export type NavKey = 'home' | 'create-room' | 'join-room';

interface AppNavbarProps {
  identity: GuestIdentity;
  /** 当前高亮的导航项；观影房间页不传，三项均不高亮 */
  active?: NavKey;
  onNavigateHome: () => void;
  onNavigateCreate: () => void;
  onNavigateJoin: () => void;
  onRename: (nickname: string) => void;
  onNotify: (type: ToastType, message: string) => void;
}

const navItemClass =
  'relative flex h-16 items-center gap-2 px-3.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-400/60';
const activeItemClass =
  'font-semibold text-gold-400 after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-full after:bg-linear-to-r after:from-transparent after:via-gold-400 after:to-transparent after:shadow-[0_0_14px_2px_rgba(242,184,102,0.5)]';
const inactiveItemClass = 'text-cream-400 hover:text-cream-100';

export function AppNavbar({
  identity,
  active,
  onNavigateHome,
  onNavigateCreate,
  onNavigateJoin,
  onRename,
  onNotify,
}: AppNavbarProps) {
  const { t } = useTranslation();

  return (
    <header className="fixed inset-x-0 top-0 z-30">
      <div className="border-b border-white/[0.06] bg-night-900/85 shadow-[0_12px_40px_-14px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:rounded-b-[22px]">
        <nav
          className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 sm:gap-6 sm:px-7"
          aria-label={t('nav.aria')}
        >
          <a
            href="/"
            onClick={(event) => {
              event.preventDefault();
              onNavigateHome();
            }}
            className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
          >
            <ReelIcon className="h-8 w-8 text-gold-400 drop-shadow-[0_0_10px_rgba(242,184,102,0.35)]" />
            <span className="text-[22px] font-extrabold tracking-tight text-white">
              Reelunion
            </span>
          </a>

          <div className="hidden items-center md:flex">
            <a
              href="/"
              onClick={(event) => {
                event.preventDefault();
                onNavigateHome();
              }}
              aria-current={active === 'home' ? 'page' : undefined}
              className={`${navItemClass} ${active === 'home' ? activeItemClass : inactiveItemClass}`}
            >
              <HomeIcon className="h-[18px] w-[18px]" />
              {t('nav.home')}
            </a>
            <a
              href="/room/create"
              onClick={(event) => {
                event.preventDefault();
                onNavigateCreate();
              }}
              aria-current={active === 'create-room' ? 'page' : undefined}
              className={`${navItemClass} ${active === 'create-room' ? activeItemClass : inactiveItemClass}`}
            >
              <PlayIcon className="h-[18px] w-[18px]" />
              {t('nav.createRoom')}
            </a>
            <a
              href="/room/join"
              onClick={(event) => {
                event.preventDefault();
                onNavigateJoin();
              }}
              aria-current={active === 'join-room' ? 'page' : undefined}
              className={`${navItemClass} ${active === 'join-room' ? activeItemClass : inactiveItemClass}`}
            >
              <JoinIcon className="h-[18px] w-[18px]" />
              {t('nav.joinRoom')}
            </a>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <LanguageMenu />
            <UserMenu identity={identity} onRename={onRename} onNotify={onNotify} />
          </div>
        </nav>
      </div>
    </header>
  );
}
