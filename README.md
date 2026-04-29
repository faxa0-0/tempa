# Coin Assessment

Внутренняя платформа технического отбора стажёров. Стажёры проходят MCQ-тест по трекам API / gRPC / Mobile / Web, система пишет heatmap курсора и выдаёт результат администратору.

## Стек

- **Next.js 16** (App Router, Server Components, Route Handlers)
- **PostgreSQL** + **Prisma 7** (адаптер `@prisma/adapter-pg`)
- **bcryptjs** — хэширование паролей
- **jose** — JWT в httpOnly-куках (8 ч)
- **Tailwind CSS v4** — дизайн-токены Coin

---

## Быстрый старт

### 1. Зависимости

```bash
cd coin-assessment
npm install
```

### 2. База данных

Убедитесь, что PostgreSQL запущен локально. По умолчанию используется:

```
host=localhost  port=5432  user=postgres  password=postgres
```

Если у вас другие данные — отредактируйте `.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/coin_assessment?schema=public"
JWT_SECRET="замените-на-длинную-случайную-строку"
```

### 3. Миграция и seed

```bash
# Применить схему к БД
npx prisma migrate dev

# Загрузить тестовые данные (вопросы + пользователи)
npm run db:seed
```

### 4. Запуск

```bash
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000)

---

## Тестовые креды

| Роль | Логин | Пароль |
|------|-------|--------|
| Администратор | `admin` | `admin123` |
| Стажёр (API) | `ivan.petrov` | `intern123` |
| Стажёр (Mobile) | `maria.sokolova` | `intern123` |
| Стажёр (gRPC) | `alexey.kuznetsov` | `intern123` |
| Стажёр (Web) | `darya.ivanova` | `intern123` |

---

## Что реализовано

### Авторизация
- Единая страница входа с переключением роли (Стажёр / Администратор)
- JWT в httpOnly-куке, срок 8 часов
- Middleware защищает все роуты по роли
- Пароли хранятся как bcrypt-хэши (cost 12)

### Администратор

| Страница | URL | Описание |
|----------|-----|----------|
| Дашборд стажёров | `/dashboard` | Таблица всех кандидатов со статусом, баллом и временем прохождения |
| Создать стажёра | `/interns/create` | Форма: ФИО, логин (авто-транслит), трек, генератор пароля |
| Банк вопросов | `/questions` | CRUD-список с фильтром по треку, модал добавления/редактирования |
| Настройки теста | `/settings` | Время ассессмента (слайдер), количество вопросов по трекам, флаги поведения |
| Результаты стажёра | `/interns/[id]/results` | Score ring, разбивка по трекам, heatmap курсора по каждому вопросу, сброс попытки |

### Стажёр

| Страница | URL | Описание |
|----------|-----|----------|
| Старт | `/start` | Правила, параметры теста, кнопка «Старт» |
| Тест | `/test` | Вопрос с 4 вариантами, таймер обратного отсчёта, навигатор по вопросам, флаг «Отметить», пропуск |
| Результат | `/result` | Score ring (%), разбивка по трекам, затраченное время, выход |

### Трекинг и heatmap
- При прохождении теста каждые 3 секунды батч событий мыши (move + click) отправляется на сервер
- Сэмплирование: каждое 5-е событие move, все клики
- В результатах администратора — `<canvas>` с тепловой картой поверх превью вопроса, траектория курсора пунктиром, клики синими точками

### Логика теста
- Вопросы случайно выбираются из пула по треку согласно настройкам (`poolApi`, `poolGrpc`, `poolMobile`, `poolWeb`)
- Таймер берётся из `TestConfig.timeLimitMinutes`, при истечении тест завершается автоматически
- Проходной балл — 100% (все вопросы верно)
- Администратор может сбросить попытку — стажёр проходит заново

---

## Скрипты

```bash
npm run dev          # dev-сервер
npm run build        # production build
npm run db:generate  # регенерировать Prisma-клиент
npm run db:migrate   # применить миграции
npm run db:push      # push схемы без миграций (для прототипов)
npm run db:seed      # загрузить тестовые данные
```

---

## Структура БД

```
users           — Admin + Intern (role, track, bcrypt hash)
questions       — банк вопросов (track, options JSON, correctIdx)
test_config     — singleton настроек (время, пулы, флаги)
test_sessions   — попытка стажёра (status, scorePct, timings)
session_questions — вопросы, выданные на сессию
answers         — ответ на каждый вопрос (selectedIdx, isCorrect, timeSpentSec)
cursor_events   — события мыши (move/click, x, y) для heatmap
```
