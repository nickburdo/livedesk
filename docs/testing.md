# Тесты LiveDesk: чеклисты

Здесь собраны чеклисты юнит-тестов: по одному на каждый spec-файл. Чеклист говорит, **какие случаи** проверяются, и не говорит, как написан тест.

Шаг плана, к которому относится spec-файл, считается готовым, когда все пункты его чеклиста отмечены и тесты проходят. Чеклист пишется до тестов, как и остальная документация (ADR-005), и меняется вместе с кодом.

---

## 1. Общие правила

- **Тестируется публичный API библиотеки.** Например, сообщения проверяются через парсеры, а не через схемы напрямую: снаружи используются именно они.
- **Исключения — части движка, которые тестируют напрямую:**
  - чистые функции с большим числом сочетаний: проверка доступа к команде и выбор при автоназначении; их тестируют таблицей;
  - части, правила которых не видны через публичные методы движка: таблица сессий (`SessionTable`).

  Поведение движка (события, адресаты, состояние) по-прежнему проверяется через его публичные методы, даже если та же часть проверена напрямую.
- **Невалидный случай — это валидный, в котором изменена ровно одна вещь.** Та, о которой говорит название теста. Иначе тест может отклонить данные по другой причине и остаться зелёным, даже если проверяемое правило сломано.
- **Чужой код не тестируется.** Не проверяем, что библиотека (zod, NgRx) делает свою работу, например отличает каждое значение enum. Проверяем свои правила и соответствие контракту.
- **Одинаковые проверки с разными данными записываются таблицей** (`it.each`), строки таблицы — объекты с понятным полем-именем.
- **Время, случайность и таймеры подменяются** (см. `CLAUDE.md`, раздел Testing): тесты не зависят от реальных часов и `Math.random`.

---

## 2. `libs/shared/models`

Источник случаев — `docs/messages.md`. Шаг плана — 2.10.

### 2.1. `client-command.spec.ts` — парсер команд (`parseClientCommand`)

Принимаются, и результат парсинга равен исходному сообщению:
- [x] `session.identify` от супервайзера;
- [x] `session.identify` от оператора с `operatorId`;
- [x] `snapshot.request` с `data: null`;
- [x] `ticket.assign`;
- [x] `ticket.close`;
- [x] `operator.set-status` со статусом, допустимым для команды (`online`);
- [x] `assignment.set-mode`.

Отклоняются:
- [x] неизвестный `event`;
- [x] `session.identify` от оператора без `operatorId`;
- [x] `snapshot.request` с `data`, не равным `null`;
- [x] `operator.set-status` со статусом `busy` (`docs/messages.md`, раздел 5);
- [x] не-объекты: `null`, массив, строка, число;
- [x] объект без поля `event`;
- [x] объект без поля `data`.

### 2.2. `server-event.spec.ts` — парсер событий (`parseServerEvent`)

Данные берутся реалистичные, как в контракте: тогда поля, которые могут быть `null`, проверяются в обоих вариантах без отдельных тестов.

Принимаются, и результат парсинга равен исходному сообщению:
- [x] `snapshot` с непустыми массивами: один тикет и один оператор (иначе схемы `Ticket` и `Operator` внутри снапшота не проверяются); оператор занят (`busy`): `currentTicketId` задан, `idleSince` равен `null`;
- [x] `ticket.created` с ожидающим тикетом: `assignedOperatorId`, `assignedAt`, `closedAt` равны `null`;
- [x] `ticket.assigned` с назначенным тикетом: `assignedOperatorId` и `assignedAt` заполнены;
- [x] `ticket.requeued`;
- [x] `ticket.closed` с закрытым тикетом: заполнен и `closedAt`;
- [x] `operator.status-changed` со свободным оператором (`online`): `currentTicketId` равен `null`, `idleSince` задан;
- [x] `assignment.mode-changed`;
- [x] `command.rejected`.

Отклоняются:
- [x] неизвестный `event`;
- [x] `command.rejected` с неизвестным именем команды;
- [x] `command.rejected` с неизвестной причиной отказа;
- [x] не-объекты: `null`, массив, строка, число;
- [x] объект без поля `event`;
- [x] объект без поля `data`.

---

## 3. `libs/shared/desk-engine`

Чеклисты этапа 3 — в отдельном файле `docs/testing-stage-3.md`.

---

## 4. `apps/server`

Источник случаев — `docs/how-it-works.md`, раздел 4, и `docs/messages.md`, раздел 1. План — `docs/plans/v1-plan.md`, этап 4.

Движок в тестах сервера не настоящий: его поведение проверено в этапе 3. Здесь проверяется только, что сервер правильно передаёт движку сессии и команды и правильно рассылает его события.

### Шаг 4.1. Разбор кадра — `app/ws-message-parser.spec.ts`

**Подготовка:** шпион на предупреждения лога: `vi.spyOn(Logger.prototype, 'warn')` (`Logger` из `@nestjs/common`); после каждого теста шпион снимается (`vi.restoreAllMocks()`).

- [x] **`wraps any JSON frame as client.message`** (таблица)
  - Строки таблицы — кадр-строка и что должно оказаться в `data`:
    - команда: `'{"event":"snapshot.request","data":null}'` — `{ event: 'snapshot.request', data: null }`;
    - неизвестный `event`: `'{"event":"foo","data":1}'` — `{ event: 'foo', data: 1 }` (проверка формы — не здесь, а в gateway);
    - не объект: `'42'` — `42`.
  - Сделать: вызвать `parseWsFrame(кадр)`.
  - Проверить: результат — `{ event: 'client.message', data: <ожидаемое> }`.
  - Проверить: предупреждений в логе нет.
- [x] **`drops an invalid JSON frame and logs a warning`**
  - Сделать: вызвать `parseWsFrame('not json')`.
  - Проверить: результат — `undefined` (вызов не бросил исключение).
  - Проверить: предупреждение в логе одно.

### Шаги 4.4–4.6. Gateway — `app/desk.gateway.spec.ts`

**Подготовка** (в начале каждого теста):
- Поддельный движок — объект с методами-моками `vi.fn()`: `connect`, `disconnect`, `handleCommand`, `start`, `stop`, `subscribe`. Мок `subscribe` запоминает переданного подписчика и возвращает мок-функцию отписки.
- Gateway создаётся напрямую: `new DeskGateway(engine as unknown as DeskEngine)`, без тестового модуля NestJS.
- Поддельное подключение — `{ readyState: 1, send: vi.fn() }` (1 — открыто).
- Помощник `connectSocket()`: создаёт поддельное подключение, вызывает `gateway.handleConnection(socket)` и возвращает `{ socket, sessionId }`; `sessionId` берётся из последнего вызова `engine.connect`.
- Событие для доставки — `{ event: 'assignment.mode-changed', data: { mode: 'manual' } }`.
- Шпионы на `Logger.prototype.warn` и `Logger.prototype.error`; после каждого теста снимаются.

#### Шаг 4.4. Сессии

- [x] **`a connection opens a session in the engine`**
  - Сделать: `connectSocket()`.
  - Проверить: `engine.connect` вызван один раз, со строкой.
- [x] **`each connection gets its own session id`**
  - Сделать: `connectSocket()` два раза.
  - Проверить: два `sessionId` разные.
- [x] **`a disconnect closes the session of that socket`**
  - Сделать: `connectSocket()` два раза (A и B), `gateway.handleDisconnect(B.socket)` (закрывается второе: код, который ошибочно берёт первую сессию из таблицы, на A случайно попал бы в правильную).
  - Проверить: `engine.disconnect` вызван один раз, с `sessionId` подключения B.
- [x] **`a disconnect of an unknown socket does nothing`**
  - Сделать: `gateway.handleDisconnect` с подключением, для которого не было `handleConnection`.
  - Проверить: `engine.disconnect` не вызван.

#### Шаг 4.5. Команды

- [x] **`a valid command goes to the engine with the session of its socket`**
  - Сделать: `connectSocket()` два раза (A и B).
  - Сделать: `gateway.handleMessage(B.socket, { event: 'snapshot.request', data: null })`.
  - Проверить: `engine.handleCommand` вызван один раз, с `sessionId` подключения B и этой командой.
  - Проверить: предупреждений в логе нет.
- [x] **`an invalid command is logged and not passed to the engine`** (таблица)
  - Строки таблицы — что пришло в `data`:
    - неизвестный `event`: `{ event: 'foo', data: null }`;
    - `data` неверной формы: `{ event: 'ticket.close', data: {} }`;
    - не объект: `42`.
  - Сделать: `connectSocket()`, `gateway.handleMessage(socket, <data>)`.
  - Проверить: `engine.handleCommand` не вызван.
  - Проверить: предупреждение в логе одно.
- [x] **`a message from an unknown socket is ignored`**
  - Сделать: `gateway.handleMessage` с подключением, для которого не было `handleConnection`, и корректной командой `snapshot.request`.
  - Проверить: `engine.handleCommand` не вызван.

#### Шаг 4.6. Доставка событий, запуск и остановка

В тестах доставки сначала вызывается `gateway.onModuleInit()`, потом событие передаётся запомненному подписчику.

- [ ] **`onModuleInit subscribes before it starts the engine`**
  - Сделать: `gateway.onModuleInit()`.
  - Проверить: `engine.subscribe` и `engine.start` вызваны по одному разу.
  - Проверить: `subscribe` вызван раньше `start` (`mock.invocationCallOrder`).
- [ ] **`onApplicationShutdown stops the engine and unsubscribes`**
  - Сделать: `gateway.onModuleInit()`, `gateway.onApplicationShutdown()`.
  - Проверить: `engine.stop` вызван один раз.
  - Проверить: функция отписки вызвана один раз.
- [ ] **`an event for all goes to every open socket`**
  - Сделать: `connectSocket()` два раза (A и B).
  - Сделать: подписчик получает событие с адресатом `{ kind: 'all' }`.
  - Проверить: `send` у A и у B вызван один раз, с `JSON.stringify(событие)`.
- [ ] **`an event for a session goes only to its socket`**
  - Сделать: `connectSocket()` два раза (A и B).
  - Сделать: подписчик получает событие с адресатом `{ kind: 'session', sessionId: <sessionId A> }`.
  - Проверить: `send` у A вызван один раз, с `JSON.stringify(событие)`.
  - Проверить: `send` у B не вызван.
- [ ] **`an event for a closed session goes nowhere`**
  - Сделать: `connectSocket()` (A), `gateway.handleDisconnect(A.socket)`.
  - Сделать: подписчик получает событие с адресатом `{ kind: 'session', sessionId: <sessionId A> }`.
  - Проверить: вызов не бросил исключение.
  - Проверить: `send` у A не вызван.
- [ ] **`a socket that is not open gets no event`**
  - Сделать: `connectSocket()` два раза (A и B); у A `readyState` — 2 (закрывается).
  - Сделать: подписчик получает событие с адресатом `{ kind: 'all' }`.
  - Проверить: `send` у A не вызван.
  - Проверить: `send` у B вызван один раз.
- [ ] **`a send error is logged and the other sockets still get the event`**
  - Сделать: `connectSocket()` два раза (A и B); `send` у A бросает исключение.
  - Сделать: подписчик получает событие с адресатом `{ kind: 'all' }`.
  - Проверить: вызов подписчика не бросил исключение.
  - Проверить: `send` у B вызван один раз.
  - Проверить: ошибка в логе одна.
