import { useState } from 'react';
import { useTranslation } from 'react-i18next';

type EmojiCategoryId = 'smileys' | 'people' | 'nature' | 'food' | 'activities' | 'symbols';

const EMOJI_CATEGORIES: { id: EmojiCategoryId; emojis: string[] }[] = [
  {
    id: 'smileys',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰',
      '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🥳', '😏', '😒',
    ],
  },
  {
    id: 'people',
    emojis: [
      '👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆',
      '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '💪', '🫶',
    ],
  },
  {
    id: 'nature',
    emojis: [
      '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔',
      '🐧', '🐦', '🐤', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞',
    ],
  },
  {
    id: 'food',
    emojis: [
      '🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥',
      '🥝', '🍅', '🍆', '🥑', '🥦', '🥬', '🥒', '🌶️', '🌽', '🥕', '🧄', '🧅', '🥔', '🍠', '🍿', '🥤',
    ],
  },
  {
    id: 'activities',
    emojis: [
      '⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🪀', '🏓', '🏸', '🏒', '🏑', '🥍',
      '🏏', '🥅', '⛳', '🪁', '🏹', '🎣', '🤿', '🥊', '🥋', '🎽', '🛹', '🛼', '🛷', '⛸️', '🎬', '🎮',
    ],
  },
  {
    id: 'symbols',
    emojis: [
      '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖',
      '💘', '💝', '💟', '✨', '⭐', '🌟', '💫', '💥', '💯', '🔥', '🎉', '🎊', '🎈', '🍿', '👏', '🙌',
    ],
  },
];

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
}

/** 聊天输入框上方的 Emoji 选择器：分类切换 + 点击插入，支持连续选择 */
export function EmojiPicker({ onSelect }: EmojiPickerProps) {
  const { t } = useTranslation();
  const [activeCategory, setActiveCategory] = useState<EmojiCategoryId>('smileys');
  const current =
    EMOJI_CATEGORIES.find((category) => category.id === activeCategory) ?? EMOJI_CATEGORIES[0];

  return (
    <div
      role="dialog"
      aria-label={t('room.chat.emojiPickerAria')}
      className="absolute bottom-full left-0 right-0 z-30 mb-2 rounded-xl border border-white/10 bg-[#0d1729] p-2 shadow-[0_24px_50px_-16px_rgba(0,0,0,0.95)]"
    >
      <div className="room-scroll flex items-center gap-1 overflow-x-auto pb-1.5">
        {EMOJI_CATEGORIES.map((category) => {
          const active = category.id === activeCategory;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => setActiveCategory(category.id)}
              aria-pressed={active}
              className={`h-6 shrink-0 rounded-md px-2 text-[10px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60 ${
                active
                  ? 'bg-gold-400/20 text-gold-100'
                  : 'text-cream-400 hover:bg-white/[0.06] hover:text-cream-100'
              }`}
            >
              {t(`room.chat.emojiCategories.${category.id}`)}
            </button>
          );
        })}
      </div>
      <div className="mt-1 grid max-h-[168px] grid-cols-7 gap-0.5 overflow-y-auto room-scroll">
        {current.emojis.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onSelect(emoji)}
            aria-label={emoji}
            className="flex h-7 w-7 items-center justify-center rounded-md text-base transition hover:scale-110 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/60"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
