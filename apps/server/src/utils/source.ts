/** 纯 Emoji 消息识别：只包含 Emoji、变体选择符、零宽连接符与空白 */
const EMOJI_ONLY_RE =
  /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\uFE0F|\u200D|\s)+$/u;

export function detectMessageType(content: string): 'text' | 'emoji' {
  const compact = content.replace(/\s+/g, '');
  if (!compact) return 'text';
  return EMOJI_ONLY_RE.test(compact) ? 'emoji' : 'text';
}

export function normalizeMessageContent(raw: string): string {
  return raw.replace(/\r\n?/g, '\n').trim();
}
