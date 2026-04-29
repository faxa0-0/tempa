import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database…");

  // TestConfig (singleton)
  await prisma.testConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      timeLimitMinutes: 30,
      passingScorePct: 100,
      poolApi: 5,
      poolGrpc: 3,
      poolMobile: 4,
      poolWeb: 4,
    },
  });

  // Admin
  const adminHash = await bcrypt.hash("admin123", 12);
  await prisma.user.upsert({
    where: { login: "admin" },
    update: {},
    create: { login: "admin", name: "Администратор", role: "admin", passwordHash: adminHash },
  });

  // Interns
  const internCredentials = [
    { login: "ivan.petrov",      name: "Иван Петров",      track: "QA" as const },
    { login: "maria.sokolova",   name: "Мария Соколова",   track: "QA" as const },
    { login: "alexey.kuznetsov", name: "Алексей Кузнецов", track: "QA" as const },
    { login: "darya.ivanova",    name: "Дарья Иванова",    track: "QA" as const },
  ];

  const internPass = await bcrypt.hash("intern123", 12);
  for (const c of internCredentials) {
    await prisma.user.upsert({
      where: { login: c.login },
      update: { track: c.track },
      create: { login: c.login, name: c.name, role: "intern", track: c.track, passwordHash: internPass },
    });
  }

  // Questions
  const questions = [
    // API (10 questions)
    { track: "API" as const, text: "Какой HTTP-метод идемпотентен и должен возвращать тот же результат при повторном вызове?", options: ["POST", "PUT", "PATCH", "CONNECT"], correctIdx: 1 },
    { track: "API" as const, text: "Что вернёт сервер при попытке обратиться к ресурсу без авторизационного токена?", options: ["200 OK", "301 Moved", "401 Unauthorized", "503 Unavailable"], correctIdx: 2 },
    { track: "API" as const, text: "Какой код состояния означает успешное создание ресурса?", options: ["200 OK", "201 Created", "202 Accepted", "204 No Content"], correctIdx: 1 },
    { track: "API" as const, text: "Что такое REST?", options: ["Протокол передачи данных", "Архитектурный стиль для распределённых систем", "Язык запросов", "База данных"], correctIdx: 1 },
    { track: "API" as const, text: "Какой метод HTTP используется для частичного обновления ресурса?", options: ["PUT", "POST", "PATCH", "DELETE"], correctIdx: 2 },
    { track: "API" as const, text: "Что означает код ответа 429?", options: ["Не найдено", "Слишком много запросов", "Ошибка сервера", "Перенаправление"], correctIdx: 1 },
    { track: "API" as const, text: "Какой заголовок используется для передачи токена Bearer?", options: ["Content-Type", "Authorization", "Accept", "X-Auth-Token"], correctIdx: 1 },
    { track: "API" as const, text: "Что такое idempotency key?", options: ["Ключ шифрования", "Уникальный идентификатор запроса для предотвращения дублей", "Тип авторизации", "Версия API"], correctIdx: 1 },
    { track: "API" as const, text: "Какой формат данных является стандартным для REST API?", options: ["XML", "CSV", "JSON", "YAML"], correctIdx: 2 },
    { track: "API" as const, text: "Что такое rate limiting?", options: ["Ограничение размера запроса", "Ограничение количества запросов в единицу времени", "Кэширование ответов", "Версионирование API"], correctIdx: 1 },

    // gRPC (6 questions)
    { track: "gRPC" as const, text: "Какой формат сериализации использует gRPC по умолчанию?", options: ["JSON", "XML", "Protocol Buffers", "MessagePack"], correctIdx: 2 },
    { track: "gRPC" as const, text: "Какой тип RPC поддерживает двунаправленный поток сообщений?", options: ["Unary RPC", "Server streaming", "Client streaming", "Bidirectional streaming"], correctIdx: 3 },
    { track: "gRPC" as const, text: "На каком протоколе работает gRPC?", options: ["HTTP/1.1", "HTTP/2", "WebSocket", "TCP напрямую"], correctIdx: 1 },
    { track: "gRPC" as const, text: "Что такое .proto файл?", options: ["Конфигурация сервера", "Схема данных и интерфейсов сервиса", "Сертификат безопасности", "Файл настроек клиента"], correctIdx: 1 },
    { track: "gRPC" as const, text: "Какое преимущество даёт gRPC перед REST для микросервисов?", options: ["Проще отлаживать", "Типизированные контракты и автогенерация кода", "Не требует схемы", "Работает только в браузере"], correctIdx: 1 },
    { track: "gRPC" as const, text: "Что означает Unary RPC?", options: ["Один запрос — поток ответов", "Поток запросов — один ответ", "Один запрос — один ответ", "Поток запросов — поток ответов"], correctIdx: 2 },

    // Mobile (8 questions)
    { track: "Mobile" as const, text: "Чем отличается Stateful от Stateless виджета во Flutter?", options: ["Размером", "Возможностью изменять состояние", "Цветом по умолчанию", "Поддержкой анимаций"], correctIdx: 1 },
    { track: "Mobile" as const, text: "Что такое Widget tree во Flutter?", options: ["Дерево файлов проекта", "Иерархия UI-компонентов", "Граф зависимостей", "Структура базы данных"], correctIdx: 1 },
    { track: "Mobile" as const, text: "Какой язык используется для разработки на Flutter?", options: ["Kotlin", "Swift", "Dart", "JavaScript"], correctIdx: 2 },
    { track: "Mobile" as const, text: "Что такое hot reload во Flutter?", options: ["Перезапуск приложения", "Применение изменений кода без перезапуска", "Обновление зависимостей", "Очистка кэша"], correctIdx: 1 },
    { track: "Mobile" as const, text: "Для чего используется BuildContext во Flutter?", options: ["Хранения данных", "Навигации по дереву виджетов", "Работы с сетью", "Управления памятью"], correctIdx: 1 },
    { track: "Mobile" as const, text: "Что такое FutureBuilder во Flutter?", options: ["Генератор UI для синхронных операций", "Виджет для построения UI на основе Future", "Менеджер состояний", "Анимационный контроллер"], correctIdx: 1 },
    { track: "Mobile" as const, text: "Какой метод жизненного цикла вызывается при удалении виджета?", options: ["initState", "build", "dispose", "didUpdateWidget"], correctIdx: 2 },
    { track: "Mobile" as const, text: "Что такое Provider во Flutter?", options: ["HTTP-клиент", "Решение для управления состоянием", "Инструмент сборки", "Тестовый фреймворк"], correctIdx: 1 },

    // Web (8 questions)
    { track: "Web" as const, text: "Какой селектор имеет наивысшую специфичность в CSS?", options: [".class", "#id", "tag", "*"], correctIdx: 1 },
    { track: "Web" as const, text: "Какое значение свойства display создаёт flex-контейнер?", options: ["block", "inline", "flex", "grid-flex"], correctIdx: 2 },
    { track: "Web" as const, text: "Что такое Virtual DOM в React?", options: ["Реальный DOM браузера", "Лёгкая копия DOM для эффективного обновления UI", "CSS-переменные", "Web Workers API"], correctIdx: 1 },
    { track: "Web" as const, text: "Какой хук React используется для побочных эффектов?", options: ["useState", "useContext", "useEffect", "useReducer"], correctIdx: 2 },
    { track: "Web" as const, text: "Что такое box model в CSS?", options: ["Модель 3D-трансформаций", "Модель, описывающая content + padding + border + margin", "Система сеток", "Модель анимации"], correctIdx: 1 },
    { track: "Web" as const, text: "Что делает position: absolute в CSS?", options: ["Фиксирует элемент на экране", "Позиционирует относительно ближайшего positioned ancestor", "Убирает элемент из потока по центру", "Делает элемент невидимым"], correctIdx: 1 },
    { track: "Web" as const, text: "Что такое SSR (Server-Side Rendering)?", options: ["Рендеринг на клиенте", "Рендеринг HTML на сервере до отправки клиенту", "Кэширование статики", "Сжатие изображений"], correctIdx: 1 },
    { track: "Web" as const, text: "Какое свойство CSS управляет порядком flex-элементов?", options: ["flex-flow", "align-items", "order", "z-index"], correctIdx: 2 },
  ];

  for (const q of questions) {
    const existing = await prisma.question.findFirst({ where: { text: q.text } });
    if (!existing) {
      await prisma.question.create({ data: q });
    }
  }

  const requestBuilderQuestions = [
    {
      track: "API" as const,
      text: "Отправьте GET-запрос на получение списка пользователей. Ожидаемый endpoint: /api/mock/users.",
      targetUrl: "/api/mock/users",
      expectedMethod: "GET",
      expectedStatus: 200,
      responseBodyMatch: {},
    },
    {
      track: "API" as const,
      text: "Создайте пользователя через POST /api/mock/users. В body должны быть поля name и email.",
      targetUrl: "/api/mock/users",
      expectedMethod: "POST",
      expectedStatus: 201,
      requiredHeaders: { "Content-Type": "application/json" },
      requiredBody: { name: "*", email: "*" },
      responseBodyMatch: { name: "*", email: "*" },
    },
  ];

  for (const q of requestBuilderQuestions) {
    const existing = await prisma.question.findFirst({ where: { text: q.text } });
    if (!existing) {
      await prisma.question.create({
        data: {
          ...q,
          type: "request_builder",
          options: [],
          correctIdx: null,
        },
      });
    }
  }

  console.log("✅ Seed complete!");
  console.log("   Admin:  login=admin,        password=admin123");
  console.log("   Intern: login=ivan.petrov,  password=intern123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
