import { useState, useCallback } from 'react';
import { ChatList } from './ChatList';
import { ChatWindow } from './ChatWindow';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../context/ThemeContext';

export function MainLayout() {
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const { theme, toggleTheme } = useTheme();

  const refreshChats = useCallback(() => {
    setRefreshTrigger(prev => prev + 1);
  }, []);

  return (
    <div className="flex h-screen w-full" style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      <div className="w-[380px] min-w-[380px] flex flex-col" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <div className="p-3 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-lg" style={{ background: 'var(--accent)' }}>
              {user?.username?.[0]?.toUpperCase() || 'U'}
            </div>
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{user?.username || 'User'}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggleTheme} className="text-lg p-1 rounded hover:opacity-70 transition" style={{ color: 'var(--text-secondary)' }}>
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
            <button onClick={logout} className="text-sm hover:opacity-70 transition" style={{ color: 'var(--text-secondary)' }}>Выйти</button>
          </div>
        </div>
        <div className="flex-1 overflow-hidden">
          <ChatList onSelectChat={setSelectedChatId} selectedChatId={selectedChatId} refreshTrigger={refreshTrigger} />
        </div>
      </div>
      <div className="flex-1" style={{ background: 'var(--bg-primary)' }}>
        <ChatWindow chatId={selectedChatId} onMessageSent={refreshChats} />
      </div>
    </div>
  );
}