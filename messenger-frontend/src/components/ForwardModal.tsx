import { useEffect, useState } from 'react';
import { chatApi } from '../api/client';
import { useAuthStore } from '../store/authStore';

interface Chat {
  id: string;
  title?: string;
  type: string;
  avatarUrl?: string;
}

interface ForwardModalProps {
  isOpen: boolean;
  onClose: () => void;
  messageText: string;
  messageId: string;
  onForward: (chatId: string, messageId: string) => Promise<void>;
}

export function ForwardModal({ isOpen, onClose, messageText, messageId, onForward }: ForwardModalProps) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const token = useAuthStore((state) => state.token);

  useEffect(() => {
    if (!isOpen || !token) return;
    const fetchChats = async () => {
      setLoading(true);
      try {
        const response = await chatApi.getMyChats();
        setChats(response.data);
      } catch (error) {
        console.error('Ошибка загрузки чатов:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchChats();
  }, [isOpen, token]);

  if (!isOpen) return null;

  const filteredChats = chats.filter(chat =>
    chat.title?.toLowerCase().includes(search.toLowerCase())
  );

  const handleForward = (chatId: string) => {
    onForward(chatId, messageId);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="rounded-lg w-96 max-h-96 p-4 border" style={{ background: 'var(--bg-modal)', borderColor: 'var(--border-color)' }}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Переслать сообщение</h2>
          <button onClick={onClose} className="hover:opacity-70" style={{ color: 'var(--text-secondary)' }}>✕</button>
        </div>

        <div className="mb-3 p-2 rounded border" style={{ background: 'var(--bg-input)', borderColor: 'var(--border-color)' }}>
          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Сообщение</div>
          <div className="text-sm" style={{ color: 'var(--text-primary)' }}>"{messageText}"</div>
        </div>

        <input
          type="text"
          placeholder="Поиск чатов..."
          className="w-full p-2 mb-3 rounded border focus:outline-none"
          style={{ background: 'var(--bg-input)', color: 'var(--text-primary)', borderColor: 'var(--border-color)' }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="overflow-y-auto max-h-52">
          {loading ? (
            <div className="text-center" style={{ color: 'var(--text-secondary)' }}>Загрузка...</div>
          ) : filteredChats.length === 0 ? (
            <div className="text-center" style={{ color: 'var(--text-secondary)' }}>Нет чатов</div>
          ) : (
            filteredChats.map((chat) => (
              <div
                key={chat.id}
                className="flex items-center p-2 rounded cursor-pointer hover:opacity-70 transition"
                style={{ background: 'var(--bg-hover)' }}
                onClick={() => handleForward(chat.id)}
              >
                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold mr-3" style={{ background: 'var(--accent)', color: '#fff' }}>
                  {chat.title?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="text-sm" style={{ color: 'var(--text-primary)' }}>{chat.title || 'Чат'}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}