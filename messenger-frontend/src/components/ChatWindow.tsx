import { useEffect, useState, useRef } from 'react';
import { chatApi } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { EmojiPicker } from './EmojiPicker';
import { ForwardModal } from './ForwardModal';

interface Message {
  id: string;
  senderId: string;
  senderUsername: string;
  text: string;
  createdAt: string;
  isRead: boolean;
}

export function ChatWindow({ chatId, onMessageSent }: { chatId: string | null; onMessageSent?: () => void }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [connection, setConnection] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; message: Message | null } | null>(null);
  const [forwardModal, setForwardModal] = useState<{ isOpen: boolean; message: Message | null }>({
    isOpen: false,
    message: null,
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // SignalR
  useEffect(() => {
    if (!chatId || !token) return;

    console.log('🔌 Подключение к SignalR...');

    const getToken = () => {
      const stored = localStorage.getItem('auth-storage');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.state?.token) {
            return parsed.state.token;
          }
        } catch (e) {
          console.error('Ошибка парсинга токена:', e);
        }
      }
      return '';
    };

    const newConnection = new HubConnectionBuilder()
      .withUrl(`http://localhost:5066/chatHub`, {
        accessTokenFactory: getToken,
      })
      .configureLogging(LogLevel.Information)
      .build();

    newConnection.on('ReceiveMessage', (message: Message) => {
      console.log('📩 НОВОЕ СООБЩЕНИЕ ПРИШЛО!', message);
      setMessages(prev => [...prev, message]);
      if (onMessageSent) onMessageSent();
    });

    newConnection.on('UserTyping', ({ username }) => {
      console.log('✍️ Печатает:', username);
      setTypingUser(username);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => setTypingUser(null), 3000);
    });

    newConnection.on('MessagesRead', ({ chatId: readChatId }) => {
      console.log('📖 Прочитано в чате (MessagesRead):', readChatId);
      if (readChatId === chatId) {
        setMessages(prev => prev.map(m => ({
          ...m,
          isRead: m.senderId !== user?.id ? true : m.isRead
        })));
      }
    });

    newConnection.start()
      .then(() => {
        console.log('✅ SignalR подключен!');
        setIsConnected(true);
        newConnection.invoke('JoinChat', chatId).catch(console.error);
      })
      .catch(err => console.error('❌ SignalR ошибка:', err));

    setConnection(newConnection);

    return () => {
      if (newConnection) {
        newConnection.invoke('LeaveChat', chatId).catch(console.error);
        newConnection.stop();
      }
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [chatId, token]);

  // Загрузка сообщений
  useEffect(() => {
    if (!chatId || !token) return;
    const fetchMessages = async () => {
      setLoading(true);
      try {
        const response = await chatApi.getMessages(chatId);
        setMessages(response.data);
        if (connection && isConnected) {
          await connection.invoke('MarkAsRead', chatId);
        }
      } catch (error) {
        console.error('Ошибка загрузки сообщений:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchMessages();
  }, [chatId, token, isConnected]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (replyTo && inputRef.current) {
      inputRef.current.focus();
    }
  }, [replyTo]);

  // Закрытие контекстного меню
  useEffect(() => {
    const handleClickOutside = () => setContextMenu(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !chatId) return;
    try {
      console.log('📤 Отправка через SignalR...');
      if (connection && isConnected) {
        await connection.invoke('SendMessage', chatId, newMessage);
        console.log('✅ Сообщение отправлено через SignalR');
        setNewMessage('');
        setReplyTo(null);
        if (onMessageSent) onMessageSent();
      } else {
        console.log('⚠️ SignalR не подключен, отправляем через HTTP');
        const response = await chatApi.sendMessage(chatId, { text: newMessage });
        setMessages(prev => [...prev, response.data]);
        setNewMessage('');
        setReplyTo(null);
        if (onMessageSent) onMessageSent();
      }
    } catch (error) {
      console.error('❌ Ошибка отправки сообщения:', error);
    }
  };

  const handleReply = (msg: Message) => {
    setReplyTo(msg);
    setNewMessage('');
    setContextMenu(null);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const cancelReply = () => {
    setReplyTo(null);
    setNewMessage('');
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      console.log('✅ Сообщение скопировано');
      setContextMenu(null);
    }).catch(() => {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setContextMenu(null);
    });
  };

  const handleForwardMessage = async (targetChatId: string, messageId: string) => {
    try {
      const message = messages.find(m => m.id === messageId);
      if (!message) return;
      if (connection && isConnected) {
        await connection.invoke('SendMessage', targetChatId, message.text);
        console.log('✅ Сообщение переслано через SignalR');
      } else {
        await chatApi.sendMessage(targetChatId, { text: message.text });
        console.log('✅ Сообщение переслано через HTTP');
      }
      setForwardModal({ isOpen: false, message: null });
    } catch (error) {
      console.error('❌ Ошибка пересылки:', error);
    }
  };

  const startEdit = (msg: Message) => {
    if (msg.senderId !== user?.id) return;
    setEditingMessageId(msg.id);
    setEditText(msg.text);
  };

  const saveEdit = async (msgId: string) => {
    if (!editText.trim()) return;
    try {
      await chatApi.editMessage(msgId, { text: editText });
      setMessages(prev => prev.map(m => m.id === msgId ? { ...m, text: editText } : m));
      setEditingMessageId(null);
      setEditText('');
    } catch (error) {
      console.error('Ошибка редактирования:', error);
    }
  };

  const deleteMessage = async (msgId: string) => {
    if (!confirm('Удалить сообщение?')) return;
    try {
      await chatApi.deleteMessage(msgId);
      setMessages(prev => prev.filter(m => m.id !== msgId));
    } catch (error) {
      console.error('Ошибка удаления:', error);
    }
  };

  const handleTyping = () => {
    if (!connection || !isConnected || !chatId) return;
    connection.invoke('Typing', chatId).catch(console.error);
  };

  const handleContextMenu = (e: React.MouseEvent, msg: Message) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, message: msg });
  };

  if (!chatId) {
    return (
      <div className="flex items-center justify-center h-full" style={{ color: 'var(--text-secondary)' }}>
        <div className="text-center">
          <div className="text-6xl mb-4">💬</div>
          <p className="text-lg">Выберите чат</p>
        </div>
      </div>
    );
  }

  if (loading) return <div className="p-4" style={{ color: 'var(--text-secondary)' }}>Загрузка сообщений...</div>;

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--bg-primary)' }}>
      <div className="p-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold" style={{ background: 'var(--accent)' }}>
            {messages[0]?.senderUsername?.[0]?.toUpperCase() || 'C'}
          </div>
          <div>
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>Чат</span>
            {typingUser && (
              <div className="text-xs animate-pulse" style={{ color: 'var(--accent)' }}>{typingUser} печатает...</div>
            )}
            {isConnected && (
              <div className="text-xs" style={{ color: 'var(--online)' }}>● Онлайн</div>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2" onContextMenu={(e) => e.preventDefault()}>
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.senderId === user?.id ? 'justify-end' : 'justify-start'}`}
            onDoubleClick={() => startEdit(msg)}
            onContextMenu={(e) => handleContextMenu(e, msg)}
          >
            <div
              className={`max-w-[70%] p-3 rounded-lg relative group ${
                msg.senderId === user?.id ? 'rounded-br-none' : 'rounded-bl-none'
              }`}
              style={{
                background: msg.senderId === user?.id ? 'var(--bg-message-own)' : 'var(--bg-message-other)',
                color: msg.senderId === user?.id ? 'var(--text-message-own)' : 'var(--text-message-other)',
              }}
            >
              {editingMessageId === msg.id ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="p-1 rounded"
                    style={{ background: 'var(--bg-input)', color: 'var(--text-primary)' }}
                    autoFocus
                  />
                  <button onClick={() => saveEdit(msg.id)} className="text-green-400">💾</button>
                  <button onClick={() => setEditingMessageId(null)} className="text-red-400">✕</button>
                </div>
              ) : (
                <>
                  <div className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{msg.senderUsername}</div>
                  <div>{msg.text}</div>
                  <div className="flex items-center justify-end gap-1 mt-1">
                    <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {msg.senderId === user?.id && (
                      <span className="text-xs">{msg.isRead ? '✅' : '⏳'}</span>
                    )}
                  </div>
                  <button
                    onClick={() => handleReply(msg)}
                    className="absolute -bottom-2 right-2 text-xs opacity-0 group-hover:opacity-100 transition px-2 py-0.5 rounded"
                    style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
                  >
                    ↩ Ответить
                  </button>
                  {msg.senderId === user?.id && !editingMessageId && (
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteMessage(msg.id); }}
                      className="absolute -top-2 -right-2 text-white rounded-full w-6 h-6 text-xs opacity-0 group-hover:opacity-100 transition"
                      style={{ background: 'var(--danger)' }}
                    >
                      ✕
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Контекстное меню */}
      {contextMenu && contextMenu.message && (
        <div
          className="fixed z-50 bg-[#17212b] border border-[#2b3b4a] rounded-lg shadow-lg py-1 min-w-[180px]"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => handleCopy(contextMenu.message!.text)}
            className="w-full text-left px-4 py-2 text-sm hover:bg-[#2b3b4a] transition flex items-center gap-2"
            style={{ color: 'var(--text-primary)' }}
          >
            📋 Копировать
          </button>
          <button
            onClick={() => {
              handleReply(contextMenu.message!);
              setContextMenu(null);
            }}
            className="w-full text-left px-4 py-2 text-sm hover:bg-[#2b3b4a] transition flex items-center gap-2"
            style={{ color: 'var(--text-primary)' }}
          >
            ↩ Ответить
          </button>
          <button
            onClick={() => {
              setForwardModal({ isOpen: true, message: contextMenu.message });
              setContextMenu(null);
            }}
            className="w-full text-left px-4 py-2 text-sm hover:bg-[#2b3b4a] transition flex items-center gap-2"
            style={{ color: 'var(--text-primary)' }}
          >
            📤 Переслать
          </button>
          {contextMenu.message.senderId === user?.id && (
            <>
              <div className="border-t border-[#2b3b4a] my-1"></div>
              <button
                onClick={() => {
                  startEdit(contextMenu.message!);
                  setContextMenu(null);
                }}
                className="w-full text-left px-4 py-2 text-sm hover:bg-[#2b3b4a] transition flex items-center gap-2"
                style={{ color: 'var(--text-primary)' }}
              >
                ✏️ Редактировать
              </button>
              <button
                onClick={() => {
                  deleteMessage(contextMenu.message!.id);
                  setContextMenu(null);
                }}
                className="w-full text-left px-4 py-2 text-sm hover:bg-[#2b3b4a] transition flex items-center gap-2"
                style={{ color: '#e74c3c' }}
              >
                🗑️ Удалить
              </button>
            </>
          )}
        </div>
      )}

      {/* Модалка пересылки */}
      {forwardModal.isOpen && forwardModal.message && (
        <ForwardModal
          isOpen={forwardModal.isOpen}
          onClose={() => setForwardModal({ isOpen: false, message: null })}
          messageText={forwardModal.message.text}
          messageId={forwardModal.message.id}
          onForward={handleForwardMessage}
        />
      )}

      {/* Блок цитирования */}
      {replyTo && (
        <div className="p-2 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' }}>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium" style={{ color: 'var(--accent)' }}>Ответ на сообщение от {replyTo.senderUsername}</div>
            <div className="text-sm truncate" style={{ color: 'var(--text-secondary)' }}>"{replyTo.text}"</div>
          </div>
          <button onClick={cancelReply} className="text-red-400 hover:text-red-300 ml-2">✕</button>
        </div>
      )}

      {/* Форма отправки */}
      <form onSubmit={sendMessage} className="p-3 border-t" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' }}>
        <div className="flex gap-2 items-center relative">
          <button
            type="button"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="text-2xl p-1 rounded transition hover:opacity-70"
          >
            😊
          </button>
          {showEmojiPicker && (
            <EmojiPicker
              onSelect={(emoji) => {
                setNewMessage(prev => prev + emoji);
                setShowEmojiPicker(false);
              }}
              onClose={() => setShowEmojiPicker(false)}
            />
          )}
          <input
            ref={inputRef}
            type="text"
            placeholder={replyTo ? "Введите ответ..." : "Введите сообщение..."}
            className="flex-1 p-2 rounded-lg border focus:outline-none"
            style={{
              background: 'var(--bg-input)',
              color: 'var(--text-primary)',
              borderColor: 'var(--border-color)',
            }}
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={handleTyping}
          />
          <button
            type="submit"
            className="px-4 py-2 text-white rounded-lg hover:opacity-90 transition"
            style={{ background: 'var(--accent)' }}
          >
            ➤
          </button>
        </div>
      </form>
    </div>
  );
}