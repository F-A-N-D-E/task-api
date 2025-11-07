# 🚀 Task API — микросервисная архитектура на Node.js

**Task API** — это учебный проект, демонстрирующий принципы микросервисной архитектуры на **Node.js**, включающей:

-   взаимодействие сервисов через **REST** и **RabbitMQ**
-   хранение данных в **PostgreSQL**
-   **rate limiting** через **Redis**
-   уведомления в реальном времени через **WebSocket**
-   изолированное развертывание всех компонентов через **Docker Compose**

---

## 🧩 Архитектура проекта

```
[ User Service ] ←→ [ Task Service ] ←→ [ Notification Service ]
         │                    │
         │                    └── PostgreSQL (tasks_db)
         └── PostgreSQL (users_db)
                     │
                     └── Redis (rate limiter)

          RabbitMQ ←→ обмен сообщениями между сервисами
```

---

## ⚙️ Технологии

| Компонент        | Технология              |
| ---------------- | ----------------------- |
| Язык             | Node.js (ES Modules)    |
| Базы данных      | PostgreSQL              |
| Брокер сообщений | RabbitMQ                |
| Rate limiting    | Redis                   |
| Контейнеризация  | Docker + Docker Compose |
| Реальное время   | WebSocket (ws)          |
| Авторизация      | JWT                     |

---

## 🏗️ Структура проекта

```
task-api/
│
├── user-service/           # Управление пользователями и авторизация
│   ├── index.js
│   ├── Dockerfile
│   ├── .env
│   ├── db/init.sql
│   └── package.json
│
├── task-service/           # CRUD задач и интеграция с RabbitMQ
│   ├── index.js
│   ├── Dockerfile
│   ├── .env
│   └── package.json
│
├── notification-service/   # Получение событий из RabbitMQ и WebSocket-уведомления
│   ├── index.js
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml      # Оркестрация всех контейнеров
└── README.md
```

---

## 🔧 Установка и запуск

### 1. Клонировать репозиторий

```bash
git clone https://github.com/F-A-N-D-E/task-api.git
cd task-api
```

### 2. Запустить проект

```bash
docker compose up --build
```

После запуска:

-   **User Service** — <http://localhost:3001>
-   **Task Service** — <http://localhost:3002>
-   **RabbitMQ Dashboard** — <http://localhost:15672> (логин: guest / пароль: guest)
-   **Redis** — порт `6379`
-   **WebSocket (уведомления)** — `ws://localhost:3003`

---

## 🧠 Пример работы API

### 1. Регистрация пользователя

`POST http://localhost:3001/register`

```json
{
    "name": "Alice",
    "email": "alice@example.com",
    "password": "1234"
}
```

**Ответ:**

```json
{
    "message": "User registered successfully"
}
```

---

### 2. Авторизация

`POST http://localhost:3001/login`

```json
{
    "email": "alice@example.com",
    "password": "1234"
}
```

**Ответ:**

```json
{
    "token": "JWT_TOKEN_HERE"
}
```

---

### 3. Создание задачи

`POST http://localhost:3002/tasks`

```json
{
    "title": "Buy groceries",
    "description": "Anything",
    "userId": 1
}
```

**Поведение:**

-   Task Service создаёт запись в `tasks_db`
-   Отправляет событие в RabbitMQ (`task_created`)
-   Notification Service получает событие и отправляет уведомление всем подключённым WebSocket-клиентам

---

### 4. WebSocket уведомления

Открой `./notification-service/public/index.html` и получай события

---

## ⚡ Rate Limiting (Redis)

В `user-service` реализован **middleware**, ограничивающий частоту запросов.  
Каждый IP может выполнять, например, не более **5 запросов в секунду**.

-   Redis используется как хранилище счётчиков
-   При превышении лимита возвращается `429 Too Many Requests`
