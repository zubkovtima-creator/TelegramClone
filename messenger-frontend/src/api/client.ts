import axios from 'axios';

const API_BASE = 'http://localhost:5066';

export const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth-storage');
  if (token) {
    try {
      const parsed = JSON.parse(token);
      if (parsed.state?.token) {
        config.headers.Authorization = `Bearer ${parsed.state.token}`;
      }
    } catch (e) {}
  }
  return config;
});

export const authApi = {
  register: (data: { username: string; email: string; password: string }) =>
    api.post('/api/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post('/api/auth/login', data),
};

export const chatApi = {
  getMyChats: () => api.get('/api/chats'),
  getMessages: (chatId: string) => api.get(`/api/chats/${chatId}/messages`),
  createPersonalChat: (otherUserId: string) => api.post(`/api/chats/personal/${otherUserId}`),
  sendMessage: (chatId: string, data: { text: string }) => api.post(`/api/chats/${chatId}/messages`, data),
  getUsers: () => api.get('/api/chats/users'),
  deleteChat: (chatId: string) => api.delete(`/api/chats/${chatId}`),
  editMessage: (messageId: string, data: { text: string }) => api.put(`/api/messages/${messageId}`, data),
  deleteMessage: (messageId: string) => api.delete(`/api/messages/${messageId}`),
  markAsRead: (chatId: string) => api.post(`/api/chats/${chatId}/read`),
};