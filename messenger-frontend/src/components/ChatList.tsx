import { useEffect, useState } from 'react';
import { chatApi } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { NewChatModal } from './NewChatModal';

interface Chat {
  id: string;
  title?: string;
  type: string;
  avatarUrl?: string;
  lastMessageText?: string;
  lastMessageTime?: string;
  unreadCount: number;
}

export function ChatList({ onSelectChat, selectedChatId, refreshTrigger }: { 
  onSelectChat: (chatId: string) => void; 
  selectedChatId: string | null;
  refreshTrigger?: number;
}) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const token = useAuthStore((state) => state.token);

  const fetchChats = async () => {
    if (!token) return;
    try {
      const response = await chatApi.getMyChats();
      setChats(response.data);
    } catch (error) {
      console.error('Ошибка загрузки чатов:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChats();
  }, [token, refreshTrigger]);

  const deleteChat = async (chatId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Удалить этот чат?')) return;
    try {
      await chatApi.deleteChat(chatId);
      setChats(chats.filter(c => c.id !== chatId));
      if (selectedChatId === chatId) onSelectChat('');
    } catch (error) {
      console.error('Ошибка удаления чата:', error);
    }
  };

  if (loading) return <div className="p-4 text-[#7f8f9f]">Загрузка...</div>;

  return (
    <div className="h-full flex flex-col">
      <div className="p-2 bg-[#17212b]">
        <button
          onClick={() => setIsModalOpen(true)}
          className="w-full bg-[#5288c1] text-white py-2 rounded-lg hover:bg-[#4a7ab0] transition text-sm font-medium"
        >
          ✏️ Новый чат
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {chats.length === 0 ? (
          <div className="p-4 text-[#7f8f9f] text-center">Нет чатов</div>
        ) : (
          chats.map((chat) => (
            <div
              key={chat.id}
              className={`flex items-center p-3 hover:bg-[#2b3b4a] cursor-pointer transition ${
                selectedChatId === chat.id ? 'bg-[#2b3b4a]' : ''
              }`}
              onClick={() => onSelectChat(chat.id)}
            >
              <div className="w-12 h-12 rounded-full bg-[#5288c1] flex items-center justify-center text-white font-bold text-lg mr-3 flex-shrink-0">
                {chat.title?.[0]?.toUpperCase() || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-[#e8ebed] truncate">{chat.title || 'Чат'}</span>
                  {chat.lastMessageTime && (
                    <span className="text-xs text-[#7f8f9f] flex-shrink-0 ml-2">
                      {new Date(chat.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-[#7f8f9f] truncate">
                    {chat.lastMessageText || 'Нет сообщений'}
                  </span>
                  {chat.unreadCount > 0 && (
                    <span className="bg-[#5288c1] text-white text-xs rounded-full px-2 py-0.5 flex-shrink-0 ml-2">
                      {chat.unreadCount}
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={(e) => deleteChat(chat.id, e)}
                className="ml-2 text-[#7f8f9f] hover:text-[#e74c3c] text-sm flex-shrink-0 transition"
              >
                ✕
              </button>
            </div>
          ))
        )}
      </div>
      <NewChatModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onChatCreated={(chatId) => {
          setIsModalOpen(false);
          fetchChats();
          onSelectChat(chatId);
        }}
      />
    </div>
  );
}