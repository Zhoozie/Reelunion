import { AppError } from '../../utils/errors.js';
import type { SourceType } from '../../types/domain.js';

export interface ResolvedSource {
  sourceUrl: string;
  sourceType: SourceType;
  title: string;
}

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

function isPrivateHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === 'localhost' || host === '0.0.0.0' || host === '::1' || host.endsWith('.local')) {
    return true;
  }
  if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host)) return true;
  const match = host.match(/^172\.(\d+)\./);
  if (match) {
    const second = Number(match[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

function extractYouTubeId(url: URL): string | null {
  if (url.hostname === 'youtu.be' || url.hostname === 'www.youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id || null;
  }
  if (url.pathname === '/watch') {
    return url.searchParams.get('v');
  }
  const embedMatch = url.pathname.match(/^\/embed\/([^/]+)/);
  if (embedMatch) return embedMatch[1];
  const shortsMatch = url.pathname.match(/^\/shorts\/([^/]+)/);
  if (shortsMatch) return shortsMatch[1];
  return null;
}

function deriveTitle(url: URL, sourceType: SourceType): string {
  const segments = url.pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1];
  if (last) {
    try {
      const decoded = decodeURIComponent(last).replace(/\.(mp4|webm|m3u8)$/i, '');
      if (decoded.trim()) return decoded.trim().slice(0, 120);
    } catch {
      // 忽略解码失败，使用兜底标题
    }
  }
  return sourceType === 'embed' ? 'Embedded video' : `${sourceType.toUpperCase()} video`;
}

/** 播放源管理与校验：仅做 URL 格式、类型识别与基础 SSRF 防护，不由服务端请求目标地址 */
export class SourceService {
  analyze(input: { sourceUrl: string; title?: string }): ResolvedSource {
    const raw = input.sourceUrl.trim();
    // 内置演示视频（前端 Try demo video 使用），无需真实网络视频源
    if (raw === 'demo://frozen') {
      return {
        sourceUrl: 'demo://frozen',
        sourceType: 'embed',
        title: input.title?.trim() || 'Frozen',
      };
    }
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      throw new AppError('SOURCE_INVALID', 'Invalid video URL');
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new AppError('SOURCE_INVALID', 'Only http and https video URLs are supported');
    }
    if (url.username || url.password) {
      throw new AppError('SOURCE_INVALID', 'Video URL must not contain credentials');
    }
    if (isPrivateHostname(url.hostname)) {
      throw new AppError('SOURCE_INVALID', 'Private or local network video URLs are not allowed');
    }

    const customTitle = input.title?.trim();
    if (customTitle && customTitle.length > 120) {
      throw new AppError('SOURCE_INVALID', 'Video title must be at most 120 characters');
    }

    if (YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) {
      const videoId = extractYouTubeId(url);
      if (!videoId) {
        throw new AppError('SOURCE_INVALID', 'Invalid YouTube video URL');
      }
      return {
        sourceUrl: `https://www.youtube.com/embed/${videoId}`,
        sourceType: 'embed',
        title: customTitle || `YouTube video ${videoId}`,
      };
    }

    const pathname = url.pathname.toLowerCase();
    let sourceType: SourceType | null = null;
    if (pathname.endsWith('.mp4')) sourceType = 'mp4';
    else if (pathname.endsWith('.webm')) sourceType = 'webm';
    else if (pathname.endsWith('.m3u8')) sourceType = 'hls';
    if (!sourceType) {
      throw new AppError(
        'SOURCE_INVALID',
        'Unsupported video source. Use MP4, WebM, HLS (.m3u8), or YouTube URLs.',
      );
    }

    return {
      sourceUrl: url.toString(),
      sourceType,
      title: customTitle || deriveTitle(url, sourceType),
    };
  }
}
