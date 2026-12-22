import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatTime } from '../../lib/format';
import {
  DEMO_VIDEO_META,
  DEMO_VIDEO_URL,
  deriveVideoTitle,
  getVideoFormat,
  validateVideoUrl,
} from '../../lib/room';
import {
  AlertIcon,
  BroadcastIcon,
  CheckIcon,
  ClapperIcon,
  ClockIcon,
  CloseIcon,
  FilmIcon,
  InfoIcon,
  LinkIcon,
  MonitorIcon,
  Spinner,
  YoutubeIcon,
} from '../icons';

interface AddVideoDialogProps {
  isReplacing: boolean;
  onClose: () => void;
  /** 提交视频地址；成功返回 null，失败返回错误文案 */
  onSubmit: (url: string) => Promise<string | null>;
}

interface PreviewMeta {
  isDemo: boolean;
  title: string;
  format: 'MP4' | 'WebM';
  /** 视频总时长（秒），0 表示未知 */
  duration: number;
  width: number;
  height: number;
  description: string;
}

type ProbeResult =
  | { url: string; status: 'ready'; meta: PreviewMeta }
  | { url: string; status: 'error'; message: string };

type ProbeView =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'ready'; meta: PreviewMeta }
  | { status: 'error'; message: string };

const DEMO_PREVIEW: Omit<PreviewMeta, 'description'> = {
  isDemo: true,
  title: DEMO_VIDEO_META.title,
  format: 'MP4',
  duration: DEMO_VIDEO_META.duration,
  width: 1920,
  height: 1080,
};

const PROBE_DEBOUNCE_MS = 350;
const PROBE_TIMEOUT_MS = 8000;
const LOAD_FAILED_MESSAGE = 'room.addVideo.loadFailed';

const SOURCE_OPTIONS = [
  {
    key: 'url',
    labelKey: 'room.addVideo.sources.url.label',
    hintKey: 'room.addVideo.sources.url.hint',
    badgeKey: 'room.addVideo.sources.url.badge',
    available: true,
  },
  {
    key: 'youtube',
    labelKey: 'room.addVideo.sources.youtube.label',
    hintKey: 'room.addVideo.sources.youtube.hint',
    badgeKey: 'room.addVideo.sources.youtube.badge',
    available: false,
  },
  {
    key: 'hls',
    labelKey: 'room.addVideo.sources.hls.label',
    hintKey: 'room.addVideo.sources.hls.hint',
    badgeKey: 'room.addVideo.sources.hls.badge',
    available: false,
  },
  {
    key: 'screen',
    labelKey: 'room.addVideo.sources.screen.label',
    hintKey: 'room.addVideo.sources.screen.hint',
    badgeKey: 'room.addVideo.sources.screen.badge',
    available: false,
  },
] as const;

function SourceIcon({ sourceKey }: { sourceKey: (typeof SOURCE_OPTIONS)[number]['key'] }) {
  if (sourceKey === 'url') return <LinkIcon className="h-5 w-5 text-gold-300" />;
  if (sourceKey === 'youtube') return <YoutubeIcon className="h-5 w-5" />;
  if (sourceKey === 'hls') return <BroadcastIcon className="h-5 w-5 text-cream-300" />;
  return <MonitorIcon className="h-5 w-5 text-cream-300" />;
}

function StepTitle({ step, children }: { step: number; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-gold-400 text-[10px] font-extrabold text-[#2a1806]">
        {step}
      </span>
      <span className="text-[13px] font-semibold text-white">{children}</span>
    </div>
  );
}

export function AddVideoDialog({ isReplacing, onClose, onSubmit }: AddVideoDialogProps) {
  const { t } = useTranslation();
  const demoPreview: PreviewMeta = {
    ...DEMO_PREVIEW,
    description: t('room.addVideo.demoDescription'),
  };
  const [url, setUrl] = useState('');
  const [probeResult, setProbeResult] = useState<ProbeResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const trimmedUrl = url.trim();
  const isDemoUrl = trimmedUrl === DEMO_VIDEO_URL;
  const validation = trimmedUrl && !isDemoUrl ? validateVideoUrl(trimmedUrl) : null;
  const formatError = validation && 'error' in validation ? validation.error : null;
  const fieldError = formatError ?? submitError;

  // 预览状态完全由当前输入推导，避免输入变化时出现短暂的旧预览
  let probeView: ProbeView;
  if (!trimmedUrl || formatError) {
    probeView = { status: 'idle' };
  } else if (isDemoUrl) {
    probeView = { status: 'ready', meta: demoPreview };
  } else if (probeResult && probeResult.url === trimmedUrl) {
    probeView =
      probeResult.status === 'ready'
        ? { status: 'ready', meta: probeResult.meta }
        : { status: 'error', message: probeResult.message };
  } else {
    probeView = { status: 'checking' };
  }

  // 探测真实视频元数据（时长 / 分辨率），用于「Preview & Confirm」步骤
  useEffect(() => {
    if (!trimmedUrl || isDemoUrl) return;
    const result = validateVideoUrl(trimmedUrl);
    if ('error' in result) return;

    let cancelled = false;
    let debounceTimer = 0;
    let timeoutTimer = 0;
    const element = document.createElement('video');
    element.preload = 'metadata';
    element.muted = true;

    const cleanup = () => {
      window.clearTimeout(debounceTimer);
      window.clearTimeout(timeoutTimer);
      element.onloadedmetadata = null;
      element.onerror = null;
      element.removeAttribute('src');
      element.load();
    };

    const finish = (next: ProbeResult) => {
      if (cancelled) return;
      cleanup();
      setProbeResult(next);
    };

    const fail = () =>
      finish({ url: trimmedUrl, status: 'error', message: LOAD_FAILED_MESSAGE });

    element.onloadedmetadata = () => {
      const duration = Number.isFinite(element.duration) ? element.duration : 0;
      finish({
        url: trimmedUrl,
        status: 'ready',
        meta: {
          isDemo: false,
          title: deriveVideoTitle(result.url),
          format: getVideoFormat(result.url),
          duration,
          width: element.videoWidth,
          height: element.videoHeight,
          description: t('room.addVideo.directLinkDesc', {
            hostname: new URL(result.url).hostname,
          }),
        },
      });
    };
    element.onerror = fail;

    debounceTimer = window.setTimeout(() => {
      timeoutTimer = window.setTimeout(fail, PROBE_TIMEOUT_MS);
      element.src = result.url;
    }, PROBE_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [trimmedUrl, isDemoUrl, t]);

  const canAdd = probeView.status === 'ready' && !submitting;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canAdd) return;
    setSubmitting(true);
    setSubmitError(null);
    void onSubmit(trimmedUrl).then((message) => {
      setSubmitting(false);
      if (message) {
        setSubmitError(message);
        return;
      }
      onClose();
    });
  };

  const handleUseDemo = () => {
    setSubmitError(null);
    setUrl(DEMO_VIDEO_URL);
    inputRef.current?.focus();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-video-title"
    >
      <button
        type="button"
        aria-label={t('common.closeDialog')}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm"
      />

      <div className="room-scroll relative max-h-[calc(100svh-24px)] w-full max-w-[620px] overflow-y-auto rounded-2xl border border-white/10 bg-[#0e1a2e] shadow-[0_40px_90px_-24px_rgba(0,0,0,0.95)]">
        <form onSubmit={handleSubmit} noValidate className="px-5 pb-4 pt-4">
          {/* 弹窗头部 */}
          <div className="flex items-start gap-3 border-b border-white/[0.07] pb-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-400/30 bg-gold-400/15 text-gold-300">
              <ClapperIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="add-video-title" className="text-lg font-bold leading-tight text-white">
                {isReplacing ? t('room.addVideo.changeTitle') : t('room.addVideo.addTitle')}
              </h2>
              <p className="mt-0.5 text-[11.5px] text-cream-400">
                {t('room.addVideo.subtitle')}
              </p>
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

          {/* 1. 选择来源 */}
          <div className="mt-3.5">
            <StepTitle step={1}>{t('room.addVideo.step1')}</StepTitle>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SOURCE_OPTIONS.map((option) => {
                const selected = option.key === 'url';
                return (
                  <button
                    key={option.key}
                    type="button"
                    disabled={!option.available}
                    aria-pressed={selected}
                    title={
                      option.available
                        ? t(option.labelKey)
                        : t('room.addVideo.comingSoon')
                    }
                    className={`relative flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 ${
                      selected
                        ? 'border-gold-400/70 bg-gold-400/[0.08] shadow-[inset_0_0_0_1px_rgba(242,184,102,0.2)]'
                        : 'cursor-not-allowed border-white/[0.08] bg-white/[0.03]'
                    }`}
                  >
                    {selected && (
                      <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-gold-400 text-[#2a1806]">
                        <CheckIcon className="h-2.5 w-2.5" />
                      </span>
                    )}
                    <SourceIcon sourceKey={option.key} />
                    <span
                      className={`mt-0.5 text-xs font-bold ${selected ? 'text-white' : 'text-cream-300'}`}
                    >
                      {t(option.labelKey)}
                    </span>
                    <span
                      className={`text-[10px] ${selected ? 'text-cream-400' : 'text-cream-500'}`}
                    >
                      {t(option.hintKey)}
                    </span>
                    <span
                      className={`mt-0.5 rounded-full px-2 py-0.5 text-[9.5px] font-bold ${
                        selected
                          ? 'bg-gold-400 text-[#2a1806]'
                          : 'bg-white/[0.07] text-cream-400'
                      }`}
                    >
                      {t(option.badgeKey)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. 输入视频地址 */}
          <div className="mt-3.5">
            <StepTitle step={2}>{t('room.addVideo.step2')}</StepTitle>
            <div className="relative mt-2">
              <LinkIcon
                className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                  fieldError ? 'text-[#ff9d8f]' : 'text-cream-500'
                }`}
              />
              <input
                ref={inputRef}
                id="video-url"
                name="videoUrl"
                type="text"
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value);
                  if (submitError) setSubmitError(null);
                }}
                autoFocus
                autoComplete="off"
                spellCheck={false}
                placeholder="https://example.com/movie.mp4"
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? 'video-url-error' : 'video-url-hint'}
                className={`h-10 w-full rounded-lg border bg-white/[0.04] pl-9 pr-3 text-sm text-cream-100 outline-none transition placeholder:text-cream-500 focus:bg-white/[0.06] ${
                  fieldError
                    ? 'border-[#ff7a6b]/60 focus:border-[#ff7a6b]/80'
                    : 'border-white/10 focus:border-gold-400/60'
                }`}
              />
            </div>
            {fieldError ? (
              <p
                id="video-url-error"
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#ffa48f]"
              >
                <AlertIcon className="h-3.5 w-3.5 shrink-0" />
                {t(fieldError)}
              </p>
            ) : (
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <p id="video-url-hint" className="text-[11px] text-cream-500">
                  {t('room.addVideo.urlHint')}
                </p>
                <button
                  type="button"
                  onClick={handleUseDemo}
                  className="rounded text-[11px] font-medium text-gold-300/90 underline-offset-2 transition hover:text-gold-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
                >
                  {t('room.addVideo.tryDemo')}
                </button>
              </div>
            )}
          </div>

          {/* 3. 预览并确认 */}
          <div className="mt-3.5">
            <StepTitle step={3}>{t('room.addVideo.step3')}</StepTitle>
            <div className="mt-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5">
              {probeView.status === 'idle' && (
                <div className="flex min-h-[68px] items-center justify-center gap-2 px-3 text-center text-[11.5px] text-cream-500">
                  <FilmIcon className="h-4 w-4 shrink-0" />
                  {formatError
                    ? t('room.addVideo.previewInvalid')
                    : t('room.addVideo.previewPrompt')}
                </div>
              )}

              {probeView.status === 'checking' && (
                <div className="flex min-h-[68px] items-center justify-center gap-2 text-[11.5px] text-cream-400">
                  <Spinner className="h-4 w-4 animate-spin text-gold-300" />
                  {t('room.addVideo.checking')}
                </div>
              )}

              {probeView.status === 'error' && (
                <div
                  role="alert"
                  className="flex min-h-[68px] items-center justify-center gap-2 px-3 text-center text-[11.5px] leading-relaxed text-[#ffa48f]"
                >
                  <AlertIcon className="h-4 w-4 shrink-0" />
                  {t(probeView.message)}
                </div>
              )}

              {probeView.status === 'ready' && <PreviewCard meta={probeView.meta} />}
            </div>
          </div>

          {/* 底部操作 */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3">
            <p className="flex items-center gap-1.5 text-[11px] text-cream-500">
              <InfoIcon className="h-3.5 w-3.5 shrink-0" />
              {t('room.addVideo.hostOnlyHint')}
            </p>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg border border-white/10 bg-white/[0.04] px-4 text-xs font-medium text-cream-100 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={!canAdd}
                className="inline-flex h-9 min-w-[108px] items-center justify-center gap-1.5 rounded-lg bg-linear-to-b from-gold-300 to-gold-500 px-4 text-xs font-bold text-[#231406] shadow-[0_8px_18px_-8px_rgba(242,184,102,0.7),inset_0_1px_0_rgba(255,255,255,0.45)] transition hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e1a2e] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:brightness-100 disabled:active:scale-100"
              >
                {submitting && <Spinner className="h-3.5 w-3.5 animate-spin" />}
                {submitting
                  ? t('room.addVideo.adding')
                  : isReplacing
                    ? t('room.addVideo.replace')
                    : t('room.addVideo.addToRoom')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/** 预览卡片：海报缩略图 + 标题 + 格式 / 时长 / 分辨率 + 就绪状态 + 简介 */
function PreviewCard({ meta }: { meta: PreviewMeta }) {
  const { t } = useTranslation();
  const resolution =
    meta.width > 0 && meta.height > 0
      ? `${meta.width} × ${meta.height}`
      : t('room.addVideo.resolutionUnknown');

  return (
    <div className="flex items-center gap-3">
      <PreviewPoster isDemo={meta.isDemo} />

      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold text-white">{meta.title}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-cream-400">
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <ClapperIcon className="h-3.5 w-3.5" />
            {meta.format}
          </span>
          <span aria-hidden="true" className="h-3 w-px bg-white/15" />
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <ClockIcon className="h-3.5 w-3.5" />
            {meta.duration > 0 ? formatTime(meta.duration) : '--:--'}
          </span>
          <span aria-hidden="true" className="h-3 w-px bg-white/15" />
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <MonitorIcon className="h-3.5 w-3.5" />
            {resolution}
          </span>
        </p>
        <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-[#06251a]">
            <CheckIcon className="h-2.5 w-2.5" />
          </span>
          {t('room.addVideo.ready')}
        </p>
      </div>

      <span aria-hidden="true" className="hidden h-12 w-px shrink-0 bg-white/10 sm:block" />
      <p className="hidden w-[132px] shrink-0 font-serif text-[11px] italic leading-relaxed text-cream-400 sm:block">
        {meta.description}
      </p>
    </div>
  );
}

/** 预览海报：演示视频为冰雪城堡插画，真实视频为渐变占位 */
function PreviewPoster({ isDemo }: { isDemo: boolean }) {
  if (!isDemo) {
    return (
      <div className="flex h-[72px] w-[112px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-linear-to-br from-[#2a3a70] via-[#3b3270] to-[#8a4a3a] text-white/80 shadow-[0_8px_20px_-8px_rgba(0,0,0,0.8)]">
        <FilmIcon className="h-6 w-6" />
      </div>
    );
  }

  return (
    <div className="h-[72px] w-[112px] shrink-0 overflow-hidden rounded-lg border border-white/10 shadow-[0_8px_20px_-8px_rgba(0,0,0,0.8)]">
      <svg viewBox="0 0 112 72" className="h-full w-full" role="presentation" aria-hidden="true">
        <defs>
          <linearGradient id="preview-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#17337a" />
            <stop offset="0.5" stopColor="#3f7fd0" />
            <stop offset="0.82" stopColor="#9fc8f2" />
            <stop offset="1" stopColor="#e3f1ff" />
          </linearGradient>
          <linearGradient id="preview-castle" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a6fbe" />
            <stop offset="1" stopColor="#16295f" />
          </linearGradient>
        </defs>
        <rect width="112" height="72" fill="url(#preview-sky)" />
        <g fill="#ffffff" opacity="0.85">
          <circle cx="14" cy="12" r="1.2" />
          <circle cx="28" cy="22" r="0.9" />
          <circle cx="98" cy="14" r="1.1" />
          <circle cx="88" cy="28" r="0.8" />
          <circle cx="20" cy="36" r="0.8" />
          <circle cx="104" cy="38" r="1" />
        </g>
        <path
          d="M0 60 C 16 52 30 56 46 58 C 60 60 74 52 92 54 C 100 55 106 57 112 56 V72 H0 Z"
          fill="#0d1f4d"
        />
        <g fill="url(#preview-castle)">
          <rect x="44" y="34" width="26" height="24" />
          <rect x="38" y="28" width="8" height="30" />
          <rect x="68" y="28" width="8" height="30" />
          <rect x="51" y="20" width="12" height="38" />
        </g>
        <path d="M38 28 42 16 46 28 Z" fill="#5a82d4" />
        <path d="M68 28 72 16 76 28 Z" fill="#5a82d4" />
        <path d="M51 20 57 6 63 20 Z" fill="#6b93e2" />
        <path d="M57 6 V0.5" stroke="#dbe9ff" strokeWidth="1.2" />
        <g fill="#ffd98a">
          <rect x="55.5" y="28" width="3" height="4.5" rx="1" />
          <rect x="55.5" y="38" width="3" height="4.5" rx="1" opacity="0.8" />
          <rect x="47" y="40" width="2.5" height="4" rx="1" opacity="0.85" />
          <rect x="64.5" y="40" width="2.5" height="4" rx="1" opacity="0.85" />
        </g>
      </svg>
    </div>
  );
}
