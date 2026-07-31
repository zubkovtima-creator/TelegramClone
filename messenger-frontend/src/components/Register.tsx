import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../context/ThemeContext';

export function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const { theme, toggleTheme } = useTheme();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const response = await authApi.register({ username, email, password });
      setAuth(response.data.token, response.data);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data || 'Ошибка регистрации');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen w-full" style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      <div className="p-8 rounded-xl shadow-2xl w-96 border" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <div className="flex justify-end">
          <button onClick={toggleTheme} className="text-2xl hover:opacity-70 transition">{theme === 'dark' ? '☀️' : '🌙'}</button>
        </div>
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">✉️</div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Telegram Clone</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Создайте аккаунт</p>
        </div>
        {error && <div className="p-2 rounded mb-4 text-center text-sm" style={{ background: 'var(--danger)', color: '#fff' }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <input type="text" placeholder="Имя пользователя" className="w-full p-3 mb-4 rounded-lg border focus:outline-none" style={{ background: 'var(--bg-input)', color: 'var(--text-primary)', borderColor: 'var(--border-color)' }} value={username} onChange={(e) => setUsername(e.target.value)} required />
          <input type="email" placeholder="Email" className="w-full p-3 mb-4 rounded-lg border focus:outline-none" style={{ background: 'var(--bg-input)', color: 'var(--text-primary)', borderColor: 'var(--border-color)' }} value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input type="password" placeholder="Пароль" className="w-full p-3 mb-6 rounded-lg border focus:outline-none" style={{ background: 'var(--bg-input)', color: 'var(--text-primary)', borderColor: 'var(--border-color)' }} value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit" className="w-full text-white py-3 rounded-lg font-medium hover:opacity-90 transition" style={{ background: 'var(--accent)' }}>Зарегистрироваться</button>
        </form>
        <p className="text-center mt-4 text-sm" style={{ color: 'var(--text-secondary)' }}>Уже есть аккаунт? <a href="/login" style={{ color: 'var(--accent)' }}>Войти</a></p>
      </div>
    </div>
  );
}