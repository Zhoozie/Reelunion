export type FAQCategoryId =
  | 'getting-started'
  | 'rooms-invitations'
  | 'video-playback'
  | 'playlist'
  | 'playback-sync'
  | 'chat-members'
  | 'privacy-security'
  | 'troubleshooting';

export interface FAQCategory {
  id: FAQCategoryId;
  /** i18n key：faq.categories.<id> */
  labelKey: string;
}

export interface FAQEntry {
  id: string;
  category: FAQCategoryId;
  question: string;
  /** 回答段落，按顺序渲染 */
  answer: string[];
  /** 额外的搜索关键词 */
  keywords?: string[];
}

/** 仅保留分类与条目结构，文案来自 locales 下的 faq.* 翻译资源 */
export const FAQ_CATEGORIES: FAQCategory[] = [
  { id: 'getting-started', labelKey: 'faq.categories.getting-started' },
  { id: 'rooms-invitations', labelKey: 'faq.categories.rooms-invitations' },
  { id: 'video-playback', labelKey: 'faq.categories.video-playback' },
  { id: 'playlist', labelKey: 'faq.categories.playlist' },
  { id: 'playback-sync', labelKey: 'faq.categories.playback-sync' },
  { id: 'chat-members', labelKey: 'faq.categories.chat-members' },
  { id: 'privacy-security', labelKey: 'faq.categories.privacy-security' },
  { id: 'troubleshooting', labelKey: 'faq.categories.troubleshooting' },
];

export const FAQ_ITEMS: ReadonlyArray<{ id: string; category: FAQCategoryId }> = [
  // Getting Started
  { id: 'need-account', category: 'getting-started' },
  { id: 'create-room', category: 'getting-started' },
  { id: 'room-overview', category: 'getting-started' },
  // Rooms & Invitations
  { id: 'invite-friends', category: 'rooms-invitations' },
  { id: 'join-room', category: 'rooms-invitations' },
  { id: 'room-capacity', category: 'rooms-invitations' },
  { id: 'leave-room', category: 'rooms-invitations' },
  // Video Playback
  { id: 'video-sources', category: 'video-playback' },
  { id: 'video-not-playing', category: 'video-playback' },
  { id: 'who-controls-playback', category: 'video-playback' },
  { id: 'player-controls', category: 'video-playback' },
  // Playlist
  { id: 'add-vs-change', category: 'playlist' },
  { id: 'playlist-actions', category: 'playlist' },
  { id: 'collapse-playlist', category: 'playlist' },
  // Playback Sync
  { id: 'sync-how', category: 'playback-sync' },
  { id: 'out-of-sync', category: 'playback-sync' },
  // Chat & Members
  { id: 'send-chat', category: 'chat-members' },
  { id: 'member-status', category: 'chat-members' },
  { id: 'change-nickname', category: 'chat-members' },
  // Privacy & Security
  { id: 'data-privacy', category: 'privacy-security' },
  { id: 'stored-info', category: 'privacy-security' },
  { id: 'clear-local-data', category: 'privacy-security' },
  // Troubleshooting
  { id: 'connection-lost', category: 'troubleshooting' },
  { id: 'video-unavailable', category: 'troubleshooting' },
  { id: 'stuck-loading', category: 'troubleshooting' },
];

export function getFAQCategoryLabelKey(category: FAQCategoryId): string {
  return `faq.categories.${category}`;
}
