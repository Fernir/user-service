#### User Service API

Сервис управления пользователями на Express + TypeScript + SQLite

**Быстрый старт**

```bash
yarn && yarn dev
```

##### API Ручки

- POST /api/register Регистрация (all)
- POST /api/login Авторизация (all)
- GET /api/users/:id Получить пользователя (admin | user)
- GET /api/users Список пользователей (admin)
- PATCH /api/users/:id/block Блокировка (admin | user)

#### Тесты

```bash
npm test
npm run test:watch
```

#### Технологии

Express + TypeScript
SQLite + TypeORM
JWT + bcrypt
Jest + Supertest

#### Структура

```text
src/
├── entities/ # Модели
├── controllers/ # Обработчики
├── services/ # Бизнес-логика
├── repositories/# Работа с БД
├── middlewares/ # Мидлвары
├── routes/ # Маршруты
└── utils/ # Вспомогательные функции
```
