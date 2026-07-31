# Telegram Clone

> Полнофункциональный веб-мессенджер — архитектурная копия Telegram с реалтайм-чатами, авторизацией и полным набором функций.  
> Дипломный проект. Разработан на Clean Architecture с использованием .NET 8, React 18 и SignalR.

---

## 🚀 ДЕМО

**Бэкенд (Swagger):** http://localhost:5066/swagger  
**Фронтенд:** http://localhost:5173

---

## 📌 ФУНКЦИОНАЛ

### Авторизация и безопасность
- JWT-аутентификация (Access/Refresh)
- Хэширование паролей BCrypt
- Защищённые маршруты

### Чаты и сообщения
- Личные и групповые чаты
- Отправка/получение в реальном времени (SignalR)
- Редактирование и удаление сообщений
- Удаление чатов
- Ответ на сообщение (цитирование)
- Пересылка сообщений
- Копирование текста

### Интерактивность
- Emoji-пикер с категориями и поиском
- Контекстное меню (ПКМ) на сообщениях
- Тёмная/светлая тема (сохраняется в localStorage)
- Индикаторы: онлайн, печатает, прочитано
- Автообновление списка чатов

---

## 🛠 ТЕХНОЛОГИЧЕСКИЙ СТЕК

| Компонент | Технология |
|-----------|------------|
| Backend | .NET 8, ASP.NET Core WebAPI |
| ORM | Entity Framework Core (PostgreSQL) |
| Realtime | SignalR (WebSockets) |
| Auth | JWT + BCrypt |
| Frontend | React 18, TypeScript, Vite |
| State | Zustand (с persist) |
| Styling | Tailwind CSS |
| HTTP | Axios, React Query |
| Database | PostgreSQL 14+ |

---

## 🏗 АРХИТЕКТУРА

Проект построен на **Clean Architecture** с разделением на независимые слои:

Messenger.Domain → Сущности, Enums (ядро)
Messenger.Application → Use Cases, DTO, интерфейсы
Messenger.Infrastructure → Реализации (БД, JWT, SignalR)
Messenger.API → Контроллеры, Hubs (Presentation)


**Ключевые паттерны:**
- CQRS (разделение команд и запросов)
- Dependency Injection
- Repository Pattern

---

## 🚀 ЗАПУСК ЛОКАЛЬНО

### Требования
- .NET 8 SDK
- PostgreSQL 14+
- Node.js 18+

### 1. Клонировать репозиторий

git clone https://github.com/zubkovtima-creator/TelegramClone.git
cd TelegramClone

### 2. Настроить базу данных

Messenger.API/appsettings.json

"ConnectionStrings": {
  "DefaultConnection": "Host=localhost;Port=5432;Database=MessengerDb;Username=postgres;Password=ВАШ_ПАРОЛЬ"
}

### 3. Запустить бэкенд

cd Messenger.API
dotnet restore
dotnet ef database update
dotnet run

Бэкенд запустится на http://localhost:5066

### 4. Запустить фронтенд

cd messenger-frontend
npm install
npm run dev

Фронтенд запустится на http://localhost:5173

📁 СТРУКТУРА ПРОЕКТА

TelegramClone/
├── Messenger.API/              # Веб-сервер (Controllers, Hubs, Program.cs)
├── Messenger.Application/       # Бизнес-логика (DTO, интерфейсы, CQRS)
├── Messenger.Infrastructure/   # Реализации (DbContext, JWT, BCrypt)
├── Messenger.Domain/           # Сущности и Enums
├── messenger-frontend/         # React-приложение (src/, public/)
├── _backup/                    # Бэкапы (безопасность)
├── README.md
└── LICENSE

🧪 ТЕСТИРОВАНИЕ

Создать тестового пользователя

Через Swagger: POST /api/auth/register

{
  "username": "testuser",
  "email": "testuser@mail.com",
  "password": "123456"
}

Проверить авторизацию

Войти на фронтенде (/login)
Создать чат через кнопку "+ Новый чат"
Отправить сообщение

🐛 ВОЗМОЖНЫЕ ПРОБЛЕМЫ
Проблема	                 Решение

dotnet не найден	        Установи .NET 8 SDK
Ошибка подключения к БД	        Проверь пароль в appsettings.json
PostgreSQL не запущен	        net start postgresql-x64-16
npm не найден	                Установи Node.js
SignalR не подключается	        Проверь CORS в Program.cs

📎 ССЫЛКИ
GitHub: zubkovtima-creator/TelegramClone

Документация API: http://localhost:5066/swagger

📄 ЛИЦЕНЗИЯ
MIT © zubkovtima-creator
