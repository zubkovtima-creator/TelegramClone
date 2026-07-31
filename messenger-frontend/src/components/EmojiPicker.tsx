import React, { useState } from 'react';

// Базовый набор смайлов
const emojis = [
  // Смайлы
  { id: 1, emoji: '😀', name: 'Улыбка', category: 'Смайлы' },
  { id: 2, emoji: '😁', name: 'Широкая улыбка', category: 'Смайлы' },
  { id: 3, emoji: '😂', name: 'Смех', category: 'Смайлы' },
  { id: 4, emoji: '🤣', name: 'Смех до слёз', category: 'Смайлы' },
  { id: 5, emoji: '😊', name: 'Улыбка с румянцем', category: 'Смайлы' },
  { id: 6, emoji: '😍', name: 'Влюблённость', category: 'Смайлы' },
  { id: 7, emoji: '😘', name: 'Поцелуй', category: 'Смайлы' },
  { id: 8, emoji: '🤔', name: 'Задумчивость', category: 'Смайлы' },
  { id: 9, emoji: '🤨', name: 'Скептицизм', category: 'Смайлы' },
  { id: 10, emoji: '😐', name: 'Нейтральность', category: 'Смайлы' },
  { id: 11, emoji: '😑', name: 'Безразличие', category: 'Смайлы' },
  { id: 12, emoji: '😶', name: 'Тишина', category: 'Смайлы' },
  { id: 13, emoji: '😏', name: 'Насмешка', category: 'Смайлы' },
  { id: 14, emoji: '😒', name: 'Разочарование', category: 'Смайлы' },
  { id: 15, emoji: '😔', name: 'Грусть', category: 'Смайлы' },
  { id: 16, emoji: '😢', name: 'Слёзы', category: 'Смайлы' },
  { id: 17, emoji: '😭', name: 'Плач', category: 'Смайлы' },
  { id: 18, emoji: '😤', name: 'Злость', category: 'Смайлы' },
  { id: 19, emoji: '😠', name: 'Гнев', category: 'Смайлы' },
  { id: 20, emoji: '😡', name: 'Ярость', category: 'Смайлы' },
  { id: 21, emoji: '❤️', name: 'Любовь', category: 'Сердца' },
  { id: 22, emoji: '🧡', name: 'Оранжевое сердце', category: 'Сердца' },
  { id: 23, emoji: '💛', name: 'Жёлтое сердце', category: 'Сердца' },
  { id: 24, emoji: '💚', name: 'Зелёное сердце', category: 'Сердца' },
  { id: 25, emoji: '💙', name: 'Синее сердце', category: 'Сердца' },
  { id: 26, emoji: '💜', name: 'Фиолетовое сердце', category: 'Сердца' },
  { id: 27, emoji: '🖤', name: 'Чёрное сердце', category: 'Сердца' },
  { id: 28, emoji: '💔', name: 'Разбитое сердце', category: 'Сердца' },
  { id: 29, emoji: '🔥', name: 'Огонь', category: 'Символы' },
  { id: 30, emoji: '💯', name: 'Идеально', category: 'Символы' },
  { id: 31, emoji: '👍', name: 'Класс', category: 'Жесты' },
  { id: 32, emoji: '👎', name: 'Не класс', category: 'Жесты' },
  { id: 33, emoji: '👏', name: 'Аплодисменты', category: 'Жесты' },
  { id: 34, emoji: '🙌', name: 'Победа', category: 'Жесты' },
  { id: 35, emoji: '👀', name: 'Глаза', category: 'Жесты' },
  { id: 36, emoji: '😈', name: 'Чертенок', category: 'Смайлы' },
  { id: 37, emoji: '👻', name: 'Призрак', category: 'Смайлы' },
  { id: 38, emoji: '🎉', name: 'Праздник', category: 'События' },
  { id: 39, emoji: '🎊', name: 'Тост', category: 'События' },
  { id: 40, emoji: '💪', name: 'Сила', category: 'Жесты' },
];

export function EmojiPicker({ onSelect, onClose }: { onSelect: (emoji: string) => void; onClose: () => void }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Все');

  const categories = ['Все', ...new Set(emojis.map(e => e.category))];

  const filteredEmojis = emojis.filter(e => {
    const matchSearch = e.emoji.includes(search) || e.name.toLowerCase().includes(search.toLowerCase());
    const matchCategory = category === 'Все' || e.category === category;
    return matchSearch && matchCategory;
  });

  return (
    <div className="absolute bottom-full mb-2 left-0 bg-[#17212b] border border-[#2b3b4a] rounded-lg p-3 shadow-lg z-50 w-80 max-h-96 overflow-hidden">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm text-[#e8ebed] font-medium">Смайлы</span>
        <button onClick={onClose} className="text-[#7f8f9f] hover:text-[#e8ebed]">✕</button>
      </div>

      <input
        type="text"
        placeholder="Поиск смайлов..."
        className="w-full p-2 mb-2 bg-[#2b3b4a] text-[#e8ebed] rounded-lg border border-[#2b3b4a] focus:outline-none focus:border-[#5288c1] text-sm"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="flex gap-1 overflow-x-auto pb-2 mb-2 border-b border-[#2b3b4a]">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-2 py-1 rounded text-xs whitespace-nowrap ${
              category === cat
                ? 'bg-[#5288c1] text-white'
                : 'bg-[#2b3b4a] text-[#7f8f9f] hover:bg-[#3b4b5a]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="overflow-y-auto max-h-52">
        <div className="grid grid-cols-7 gap-1">
          {filteredEmojis.map((e) => (
            <button
              key={e.id}
              onClick={() => {
                onSelect(e.emoji);
                onClose();
              }}
              className="text-2xl hover:bg-[#2b3b4a] rounded p-1 transition"
              title={e.name}
            >
              {e.emoji}
            </button>
          ))}
        </div>
        {filteredEmojis.length === 0 && (
          <div className="text-center text-[#7f8f9f] text-sm py-4">Ничего не найдено</div>
        )}
      </div>
    </div>
  );
}