import { useEffect, useState } from 'react';
import { chatApi } from '../api/client';
import { useAuthStore } from '../store/authStore';

interface User {
  id: string;
  username: string;
  avatarUrl?: string;
  isOnline: boolean;
}

export function NewChatModal({ isOpen, onClose, onChatCreated }: { isOpen: boolean; onClose: () => void; onChatCreated: (chatId: string) => void }) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const token = useAuthStore((state) => state.token);

  useEffect(() => {
    if (!isOpen || !token) return;
    const fetchUsers = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await chatApi.getUsers();
        setUsers(response.data);
        if (response.data.length === 0) {
          setError('Нет других пользователей');
        }
      } catch (error: any) {
        console.error('Ошибка загрузки пользователей:', error);
        setError(error.response?.data || 'Ошибка загрузки пользователей');
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [isOpen, token]);

  const createChat = async (userId: string) => {
    try {
      const response = await chatApi.createPersonalChat(userId);
      onChatCreated(response.data.id);
    } catch (error: any) {
      console.error('Ошибка создания чата:', error);
      alert('Не удалось создать чат: ' + (error.response?.data || error.message));
    }
  };

  if (!isOpen) return null;

  const filteredUsers = users.filter(u =>
    u.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-[#17212b] rounded-lg w-96 max-h-96 p-4 border border-[#2b3b4a]">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-[#e8ebed]">Новый чат</h2>
          <button onClick={onClose} className="text-[#7f8f9f] hover:text-[#e8ebed] transition">✕</button>
        </div>
        <input
          type="text"
          placeholder="Поиск пользователей..."
          className="w-full p-2 mb-4 bg-[#2b3b4a] text-[#e8ebed] rounded-lg border border-[#2b3b4a] focus:outline-none focus:border-[#5288c1] transition placeholder-[#7f8f9f]"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="overflow-y-auto max-h-60">
          {loading ? (
            <div className="text-[#7f8f9f] text-center">Загрузка...</div>
          ) : error ? (
            <div className="text-[#e74c3c] text-center">{error}</div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-[#7f8f9f] text-center">Пользователи не найдены</div>
          ) : (
            filteredUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center p-2 hover:bg-[#2b3b4a] rounded cursor-pointer transition"
                onClick={() => createChat(user.id)}
              >
                <div className="w-10 h-10 rounded-full bg-[#5288c1] flex items-center justify-center text-white font-bold mr-3">
                  {user.username[0]?.toUpperCase()}
                </div>
                <div>
                  <div className="text-[#e8ebed]">{user.username}</div>
                  <div className="text-xs text-[#7f8f9f]">
                    {user.isOnline ? '🟢 Онлайн' : '🔴 Офлайн'}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}