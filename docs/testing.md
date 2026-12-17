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

**Подготовка:** шпион на предупреждения лога (`warn = vi.spyOn(Logger.prototype, 'warn')`, `Logger` из `@nestjs/common`); после каждого теста шпион снимается (`vi.restoreAllMocks()`).

- [x] **`wraps any JSON frame as client.message`** (таблица)
  - Строки таблицы — кадр-строка и что должно оказаться в `data`:
    - команда: `'{"event":"snapshot.request","data":null}'` — `{ event: 'snapshot.request', data: null }`;
    - неизвестный `event`: `'{"event":"foo","data":1}'` — `{ event: 'foo', data: 1 }` (проверка формы — не здесь, а в gateway);
    - не объект: `'42'` — `42`.
  - Кадр разбирается (`parseWsFrame(frame)`).
  - Проверить: кадр обёрнут в `client.message` (результат — `{ event: 'client.message', data: <ожидаемое> }`).
  - Проверить: предупреждений нет (`warn` не вызван).
- [x] **`drops an invalid JSON frame and logs a warning`**
  - Разбирается невалидный кадр (`parseWsFrame('not json')`).
  - Проверить: кадр выброшен без исключения (результат — `undefined`).
  - Проверить: в логе одно предупреждение (`warn` вызван один раз).

#### Шаг 4.8. Доработка после код-ревью

- [x] **`logs an invalid frame on one line`**
  - Разбирается невалидный кадр с переводом строки (`parseWsFrame('x\nfake entry')`).
  - Проверить: в логе одно предупреждение (`warn` вызван один раз).
  - Проверить: перевод строки в предупреждении экранирован (текст не содержит `'\n'`, но содержит `'\\n'`).

### Шаги 4.4–4.6. Gateway — `app/desk.gateway.spec.ts`

**Подготовка** — функция `prepare()`, вызывается в начале каждого теста. Возвращает `{ engine, gateway, unsubscribe, createSocket, connectSocket, engineEmits }`:
- `engine` — поддельный движок: объект с методами-моками `vi.fn()` `connect`, `disconnect`, `handleCommand`, `start`, `stop`, `subscribe`.
- Мок `subscribe` запоминает переданного подписчика в переменную `listener` и возвращает `unsubscribe` (мок-функция отписки).
- `gateway` — `new DeskGateway(engine as unknown as DeskEngine)`, без тестового модуля NestJS.
- `createSocket()` — возвращает поддельное подключение `{ readyState: 1, send: vi.fn() }` (1 — открыто). Для «неизвестного подключения»: `handleConnection` для него не вызывается.
- `connectSocket()` — вызывает `createSocket()`, затем `gateway.handleConnection(socket)`; возвращает `{ socket, sessionId }` (`sessionId` — из `engine.connect.mock.lastCall`).
- `engineEmits(event: EngineEvent)` — вызывает запомненного подписчика с `event`: так тест изображает «движок выпустил событие».

Вне `prepare()`:
- Константа события для доставки: `const MODE_CHANGED: ServerEvent = { event: 'assignment.mode-changed', data: { mode: 'manual' } }`.
- Переменные-шпионы `warn` и `error` (`MockInstance`): в `beforeEach` — `vi.spyOn(Logger.prototype, 'warn' / 'error').mockImplementation(() => undefined)`; в `afterEach` — `vi.restoreAllMocks()`.

#### Шаг 4.4. Сессии

- [x] **`a connection opens a session in the engine`**
  - Подключается браузер (`connectSocket()`).
  - Проверить: в движке открыта сессия (`engine.connect` вызван один раз, с `expect.any(String)`).
- [x] **`each connection gets its own session id`**
  - Подключаются два браузера, A и B (`const a = connectSocket()`, `const b = connectSocket()`).
  - Проверить: у них разные сессии (`a.sessionId` не равен `b.sessionId`).
- [x] **`a disconnect closes the session of that socket`**
  - Подключаются два браузера, A и B (`connectSocket()`, `const b = connectSocket()`).
  - Браузер B отключается (`gateway.handleDisconnect(b.socket)`; закрывается второе подключение: код, который ошибочно берёт первую сессию из таблицы, на A случайно попал бы в правильную).
  - Проверить: в движке закрыта сессия B (`engine.disconnect` вызван один раз, с `b.sessionId`).
- [x] **`a disconnect of an unknown socket does nothing`**
  - Отключается подключение, которое gateway не знает (`gateway.handleDisconnect(createSocket())`).
  - Проверить: в движке ничего не закрыто (`engine.disconnect` не вызван).

#### Шаг 4.5. Команды

- [x] **`a valid command goes to the engine with the session of its socket`**
  - Подключаются два браузера, A и B (`connectSocket()`, `const b = connectSocket()`).
  - Браузер B присылает корректную команду (`gateway.handleMessage(b.socket, { event: 'snapshot.request', data: null })`).
  - Проверить: команда ушла в движок с сессией B (`engine.handleCommand` вызван один раз, с `b.sessionId` и этой командой).
  - Проверить: предупреждений нет (`warn` не вызван).
- [x] **`an invalid command is logged and not passed to the engine`** (таблица)
  - Строки таблицы — что пришло в `data`:
    - неизвестный `event`: `{ event: 'foo', data: null }`;
    - `data` неверной формы: `{ event: 'ticket.close', data: {} }`;
    - не объект: `42`.
  - Подключается браузер (`const a = connectSocket()`).
  - Браузер присылает некорректную команду (`gateway.handleMessage(a.socket, <data>)`).
  - Проверить: в движок ничего не ушло (`engine.handleCommand` не вызван).
  - Проверить: в логе одно предупреждение (`warn` вызван один раз).
- [x] **`a message from an unknown socket is ignored`**
  - Корректную команду присылает подключение, которое gateway не знает (`gateway.handleMessage(createSocket(), { event: 'snapshot.request', data: null })`).
  - Проверить: в движок ничего не ушло (`engine.handleCommand` не вызван).

#### Шаг 4.6. Доставка событий, запуск и остановка

- [x] **`onModuleInit subscribes before it starts the engine`**
  - Gateway запускается (`gateway.onModuleInit()`).
  - Проверить: gateway подписался на движок (`engine.subscribe` вызван один раз).
  - Проверить: движок запущен (`engine.start` вызван один раз).
  - Проверить: подписка была раньше запуска (`expect(engine.subscribe).toHaveBeenCalledBefore(engine.start)`).
- [x] **`onApplicationShutdown stops the engine and unsubscribes`**
  - Gateway запускается (`gateway.onModuleInit()`).
  - Приложение останавливается (`gateway.onApplicationShutdown()`).
  - Проверить: движок остановлен (`engine.stop` вызван один раз).
  - Проверить: gateway отписался от движка (`unsubscribe` вызван один раз).
- [x] **`an event for all goes to every open socket`**
  - Подключаются два браузера, A и B (`const a = connectSocket()`, `const b = connectSocket()`).
  - Gateway запускается и подписывается на движок (`gateway.onModuleInit()`).
  - Движок выпускает событие для всех (`engineEmits({ recipient: { kind: 'all' }, event: MODE_CHANGED })`).
  - Проверить: A получил событие (`a.socket.send` вызван один раз, с `JSON.stringify(MODE_CHANGED)`).
  - Проверить: B получил событие (`b.socket.send` вызван один раз, с `JSON.stringify(MODE_CHANGED)`).
- [x] **`an event for a session goes only to its socket`**
  - Подключаются два браузера, A и B (`const a = connectSocket()`, `const b = connectSocket()`).
  - Gateway запускается и подписывается на движок (`gateway.onModuleInit()`).
  - Движок выпускает событие для сессии A (`engineEmits({ recipient: { kind: 'session', sessionId: a.sessionId }, event: MODE_CHANGED })`).
  - Проверить: A получил событие (`a.socket.send` вызван один раз, с `JSON.stringify(MODE_CHANGED)`).
  - Проверить: B ничего не получил (`b.socket.send` не вызван).
- [x] **`an event for a closed session goes nowhere`**
  - Подключается браузер A (`const a = connectSocket()`).
  - Браузер A отключается (`gateway.handleDisconnect(a.socket)`).
  - Gateway запускается и подписывается на движок (`gateway.onModuleInit()`).
  - Проверить: событие для закрытой сессии A не роняет gateway (`expect(() => engineEmits({ recipient: { kind: 'session', sessionId: a.sessionId }, event: MODE_CHANGED })).not.toThrow()`).
  - Проверить: A ничего не получил (`a.socket.send` не вызван).
- [x] **`a socket that is not open gets no event`**
  - Подключаются два браузера, A и B (`const a = connectSocket()`, `const b = connectSocket()`).
  - Подключение A начинает закрываться (`a.socket.readyState = 2`).
  - Gateway запускается и подписывается на движок (`gateway.onModuleInit()`).
  - Движок выпускает событие для всех (`engineEmits({ recipient: { kind: 'all' }, event: MODE_CHANGED })`).
  - Проверить: A ничего не получил (`a.socket.send` не вызван).
  - Проверить: B получил событие (`b.socket.send` вызван один раз).
- [x] **`a send error is logged and the other sockets still get the event`**
  - Подключаются два браузера, A и B (`const a = connectSocket()`, `const b = connectSocket()`).
  - Отправка в A падает с ошибкой (`a.socket.send.mockImplementation(() => { throw new Error('send failed'); })`).
  - Gateway запускается и подписывается на движок (`gateway.onModuleInit()`).
  - Проверить: событие для всех не роняет gateway (`expect(() => engineEmits({ recipient: { kind: 'all' }, event: MODE_CHANGED })).not.toThrow()`).
  - Проверить: B всё равно получил событие (`b.socket.send` вызван один раз).
  - Проверить: в логе одна ошибка (`error` вызван один раз).

## 5. `libs/shared/realtime`

Источник случаев — `docs/how-it-works.md`, раздел 5. План — `docs/plans/v1-plan.md`, этап 5.

Время и случайные числа в тестах — `FakeTime` и `FakeRandom` из `@livedesk/desk-engine/testing` (шаг 5.1). `FakeRandom([0.5])` всегда отдаёт 0.5; `FakeRandom([a, b])` отдаёт числа по кругу.

### Шаг 5.4. Пауза перед повторным подключением — `lib/reconnect-delay.spec.ts`

- [x] **`returns a random pause up to the cap`** (таблица)
  - Строки таблицы — номер попытки, случайное число, ожидаемая пауза:
    - `0`, `0.5` — `500`;
    - `1`, `0.5` — `1000`;
    - `3`, `0.5` — `4000`;
    - `5`, `0.5` — `15000` (потолок 30 000, а не 32 000);
    - `10`, `0.5` — `15000`;
    - `0`, `0` — `0` (нижняя граница);
    - `0`, `0.9999` — `999` (пауза меньше потолка и целая).
  - Считается пауза (`reconnectDelay(attempt, new FakeRandom([random]))`).
  - Проверить: пауза равна ожидаемой (`toBe(expected)`).

### Шаги 5.5–5.6. WebSocket-транспорт — `lib/web-socket-transport.spec.ts`

**Подготовка.**

**Идея.** Настоящего сервера в тесте нет. Транспорт получает вместо `WebSocket` поддельное подключение — простой объект с теми же полями. Транспорт сам записывает свои функции в его `onopen`, `onmessage` и `onclose`. Тест вызывает эти функции, как это сделал бы браузер, и так играет за сервер: «сервер принял», «сервер прислал», «связь оборвалась».

- Константа адреса (`const URL = 'ws://test/ws'`).
- Константа события (`const MODE_CHANGED: ServerEvent = { event: 'assignment.mode-changed', data: { mode: 'manual' } }`).
- Константа команды (`const SNAPSHOT_REQUEST: ClientCommand = { event: 'snapshot.request', data: null }`).
- Интерфейс поддельного подключения (тип `Mock`из `vitest`)
```ts
interface FakeSocket {
  onopen: (() => void) | null;
  onclose: (() => void) | null;
  onmessage: ((message: { data: unknown }) => void) | null;
  send: Mock;
  close: Mock;
}
```
- Шпион (`let warn: MockInstance`)
  - в `beforeEach`: `warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)`
  - в `afterEach` — `vi.restoreAllMocks()`

- **Функция `prepare(randoms: number[] = [0.5])`**, вызывается в начале каждого теста.
1. Часы — `const time = new FakeTime()`.
2. Массив созданных подключений — `const sockets: FakeSocket[] = []`.
3. Мок-фабрика `createSocket` (`close` сам вызывает `onclose`, как браузер после `close()`)
```ts
const createSocket = vi.fn<(url: string) => WebSocket>(() => {
  const socket: FakeSocket = {
    onopen: null,
    onmessage: null,
    onclose: null,
    send: vi.fn(),
    close: vi.fn(() => socket.onclose?.()),
  };
  sockets.push(socket);
  return socket as unknown as WebSocket;
});
```   
4. Провайдеры в `TestBed`: транспорт и три токена: `REALTIME_URL`, `WEB_SOCKET_FACTORY`, `ENGINE_PORTS`
```ts
TestBed.configureTestingModule({
      providers: [
        WebSocketTransport,
        { provide: REALTIME_URL, useValue: URL },
        { provide: WEB_SOCKET_FACTORY, useValue: createSocket },
        {
          provide: ENGINE_PORTS,
          useValue: {
            clock: time,
            random: new FakeRandom(randoms),
            scheduler: time,
          },
        },
      ],
    });
```
5. Транспорт — `const transport = TestBed.inject(WebSocketTransport)`.
6. Функции - помощники:
   - `lastSocket` — текущее подключение, то есть последнее в `sockets`, после переподключения это уже будет новое подключение (`const lastSocket = () => sockets[sockets.length - 1];`)
   - `serverAccepts` — сервер принял подключение (`const serverAccepts = () => lastSocket().onopen?.();`)
   - `serverSends` — сервер прислал сообщение (`const serverSends = (data: unknown) => lastSocket().onmessage?.({ data });`)
   - `connectionDrops` — связь оборвалась (`const connectionDrops = () => lastSocket().onclose?.();`)
7. Входящие события по подписке на `transport.events$` складываются в массив `received`:
```ts
const received: ServerEvent[] = [];
transport.events$.subscribe((event: ServerEvent) => received.push(event));
```   

8. Возвращает `{ transport, time, createSocket, received, lastSocket, serverAccepts, serverSends, connectionDrops }`.

#### Шаг 5.5. Подключение, приём и отправка

- [x] **`starts offline`**
  - Проверить: состояние `offline` (`transport.state()`).
  - Проверить: подключение не создано (`createSocket` не вызван).
- [x] **`connect opens a socket to the url and is reconnecting`**
  - Транспорт подключается (`transport.connect()`).
  - Проверить: подключение создано по адресу (`createSocket` вызван один раз, с `URL`).
  - Проверить: идёт попытка подключиться (`transport.state()` — `reconnecting`).
- [x] **`becomes connected when the server accepts`**
  - Транспорт подключается (`transport.connect()`).
  - Сервер принимает подключение (`serverAccepts()`).
  - Проверить: соединение открыто (`transport.state()` — `connected`).
- [x] **`connect does nothing when already connecting`**
  - Транспорт подключается два раза подряд (`transport.connect()`, `transport.connect()`).
  - Проверить: подключение создано одно (`createSocket` вызван один раз).
- [x] **`a server event goes to events$`**
  - Транспорт подключается, сервер принимает (`transport.connect()`, `serverAccepts()`).
  - Сервер присылает событие (`serverSends(JSON.stringify(MODE_CHANGED))`).
  - Проверить: событие пришло в поток (`received` — `[MODE_CHANGED]`).
  - Проверить: предупреждений нет (`warn` не вызван).
- [x] **`an invalid message from the server is dropped with a warning`** (таблица)
  - Строки таблицы — что прислал сервер:
    - не JSON: `'not json'`;
    - неизвестное событие: `JSON.stringify({ event: 'foo', data: null })`;
    - не строка: `42`.
  - Транспорт подключается, сервер принимает (`transport.connect()`, `serverAccepts()`).
  - Сервер присылает некорректное сообщение (`serverSends(<data>)`).
  - Проверить: в поток ничего не пришло (`received` пуст).
  - Проверить: одно предупреждение (`warn` вызван один раз).
- [x] **`send passes the command to the socket when connected`**
  - Транспорт подключается, сервер принимает (`transport.connect()`, `serverAccepts()`).
  - Отправляется команда (`transport.send(SNAPSHOT_REQUEST)`).
  - Проверить: команда ушла в подключение (`lastSocket().send` вызван один раз, с `JSON.stringify(SNAPSHOT_REQUEST)`).
- [x] **`send without a connection is dropped with a warning`**
  - Команда отправляется до подключения (`transport.send(SNAPSHOT_REQUEST)`).
  - Транспорт подключается, но сервер ещё не принял (`transport.connect()`).
  - Команда отправляется ещё раз (`transport.send(SNAPSHOT_REQUEST)`).
  - Проверить: в подключение ничего не ушло (`lastSocket().send` не вызван).
  - Проверить: два предупреждения (`warn` вызван два раза).
- [x] **`disconnect closes the socket and goes offline`**
  - Транспорт подключается, сервер принимает (`transport.connect()`, `serverAccepts()`).
  - Транспорт отключается (`transport.disconnect()`).
  - Проверить: подключение закрыто (`lastSocket().close` вызван один раз).
  - Проверить: состояние `offline` (`transport.state()`).

#### Шаг 5.6. Переподключение

С `FakeRandom([0.5])` паузы такие: первая попытка — 500 мс, вторая — 1000 мс, третья — 2000 мс.

- [x] **`a drop starts reconnecting after a pause`**
  - Транспорт подключается, сервер принимает (`transport.connect()`, `serverAccepts()`).
  - Подключение обрывается (`connectionDrops()`).
  - Проверить: идёт попытка подключиться (`transport.state()` — `reconnecting`).
  - Проходит 499 мс (`time.advance(499)`).
  - Проверить: новое подключение ещё не создано (`createSocket` вызван один раз).
  - Проходит ещё 1 мс (`time.advance(1)`).
  - Проверить: создано новое подключение (`createSocket` вызван два раза).
- [x] **`pauses grow while attempts fail`**
  - Транспорт подключается, сервер принимает, подключение обрывается (`transport.connect()`, `serverAccepts()`, `connectionDrops()`).
  - Проходит 500 мс, и вторая попытка тоже не удаётся (`time.advance(500)`, `connectionDrops()`).
  - Проходит 999 мс (`time.advance(999)`).
  - Проверить: третьей попытки ещё нет (`createSocket` вызван два раза).
  - Проходит ещё 1 мс, и третья попытка не удаётся (`time.advance(1)`, `connectionDrops()`).
  - Проверить: третья попытка была (`createSocket` вызван три раза).
  - Проходит 1999 мс (`time.advance(1999)`).
  - Проверить: четвёртой попытки ещё нет (`createSocket` вызван три раза).
  - Проходит ещё 1 мс (`time.advance(1)`).
  - Проверить: четвёртая попытка была (`createSocket` вызван четыре раза).
- [x] **`a successful reconnect resets the pauses`**
  - Транспорт подключается, сервер принимает, подключение обрывается (`transport.connect()`, `serverAccepts()`, `connectionDrops()`).
  - Проходит 500 мс, вторая попытка не удаётся (`time.advance(500)`, `connectionDrops()`).
  - Проходит 1000 мс, третья попытка удаётся (`time.advance(1000)`, `serverAccepts()`).
  - Проверить: соединение открыто (`transport.state()` — `connected`).
  - Подключение снова обрывается (`connectionDrops()`).
  - Проходит 500 мс (`time.advance(500)`).
  - Проверить: новая попытка через 500 мс, а не через 2000 мс (`createSocket` вызван четыре раза).
- [x] **`a failed first attempt also retries`**
  - Транспорт подключается, но первая попытка не удаётся (`transport.connect()`, `connectionDrops()`).
  - Проходит 500 мс (`time.advance(500)`).
  - Проверить: создано новое подключение (`createSocket` вызван два раза).
- [x] **`disconnect stops reconnecting`**
  - Транспорт подключается, сервер принимает, подключение обрывается (`transport.connect()`, `serverAccepts()`, `connectionDrops()`).
  - Транспорт отключается во время паузы (`transport.disconnect()`).
  - Проходит 30 000 мс (`time.advance(30_000)`).
  - Проверить: новых попыток нет (`createSocket` вызван один раз).
  - Проверить: состояние `offline` (`transport.state()`).
- [x] **`disconnect does not count as a drop`**
  - Транспорт подключается, сервер принимает (`transport.connect()`, `serverAccepts()`).
  - Транспорт отключается (`transport.disconnect()`; поддельный `close` сам вызывает `onclose`, как браузер).
  - Проходит 30 000 мс (`time.advance(30_000)`).
  - Проверить: новых попыток нет (`createSocket` вызван один раз).
  - Проверить: состояние `offline` (`transport.state()`).
- [x] **`disconnect resets the pauses`**
  - Транспорт подключается, и связь сразу обрывается: пауза 500 мс, счётчик попыток становится 1 (`transport.connect()`, `connectionDrops()`).
  - Транспорт отключается и подключается заново (`transport.disconnect()`, `transport.connect()`).
  - Связь снова обрывается, проходит 500 мс (`connectionDrops()`, `time.advance(500)`).
  - Проверить: пауза снова 500 мс, а не 1000, то есть подключений три (`expect(createSocket).toHaveBeenCalledTimes(3)`).

#### Шаг 5.9. Доработка после код-ревью

- [x] **`a failed socket creation counts as a drop`**
  - Фабрика бросит исключение при первом вызове (`createSocket.mockImplementationOnce(() => { throw new Error('bad url'); })`).
  - Шпион на `console.error`, чтобы ошибка не печаталась (`const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)`).
  - Транспорт подключается (`transport.connect()`).
  - Проверить: идёт попытка подключиться (`transport.state()` — `reconnecting`).
  - Проверить: ошибка записана в лог (`error` вызван один раз).
  - Проходит 500 мс (`time.advance(500)`).
  - Проверить: создано новое подключение (`createSocket` вызван два раза).
  - Сервер принимает (`serverAccepts()`).
  - Проверить: соединение открыто (`transport.state()` — `connected`).
- [x] **`destroying the injector closes the socket`**
  - Транспорт подключается, сервер принимает (`transport.connect()`, `serverAccepts()`).
  - Angular уничтожает injector (`TestBed.resetTestingModule()`).
  - Проверить: подключение закрыто (`lastSocket().close` вызван один раз).
  - Проходит 30 000 мс (`time.advance(30_000)`).
  - Проверить: новых попыток нет (`createSocket` вызван один раз).

### Шаг 5.7. Демо-транспорт — `lib/demo-transport.spec.ts`

**Подготовка.**

**Идея.** Демо-транспорт сам создаёт внутри себя настоящий движок, поэтому подделывать нужно только время и случайные числа. Тест передаёт их через `ENGINE_PORTS`: часы `FakeTime` двигаются только по `time.advance(...)`, а `FakeRandom` выдаёт заданные числа. Так тест точно знает, когда придёт каждое событие.

С `FakeRandom([0.5])` каждое событие задерживается на 100 мс (50 + 0.5 × 100). При `connect()` движок берёт одно случайное число на интервал первого тикета. При 0.5 первый тикет появится через 5500 мс, поэтому в тестах ниже, где проходит меньше 1000 мс, его нет.

- Константа команды (`const SNAPSHOT_REQUEST: ClientCommand = { event: 'snapshot.request', data: null }`).
- Шпион (`let warn: MockInstance`), как в 5.5–5.6:
  - в `beforeEach`: `warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)`
  - в `afterEach`: `vi.restoreAllMocks()`

- **Функция `prepare(randoms: number[] = [0.5])`**, вызывается в начале каждого теста.
1. Часы (`const time = new FakeTime()`).
2. Провайдеры в `TestBed`: транспорт и токен `ENGINE_PORTS` с поддельными часами и случайными числами. Остальные токены демо-транспорту не нужны.
```ts
TestBed.configureTestingModule({
  providers: [
    DemoTransport,
    {
      provide: ENGINE_PORTS,
      useValue: {
        clock: time,
        random: new FakeRandom(randoms),
        scheduler: time,
      },
    },
  ],
});
```
3. Транспорт (`const transport = TestBed.inject(DemoTransport)`).
4. Входящие события по подписке на `transport.events$` складываются в массив `received`:
```ts
const received: ServerEvent[] = [];
transport.events$.subscribe((event: ServerEvent) => received.push(event));
```
5. Возвращает `{ transport, time, received }`.

- [x] **`starts offline`**
  - Проверить: состояние `offline` (`transport.state()`).
- [x] **`connect becomes connected`**
  - Транспорт подключается (`transport.connect()`).
  - Проверить: соединение открыто (`transport.state()` — `connected`).
- [x] **`an event arrives after the delay`**
  - Транспорт подключается (`transport.connect()`).
  - Отправляется команда (`transport.send(SNAPSHOT_REQUEST)`).
  - Проходит 99 мс (`time.advance(99)`).
  - Проверить: событие ещё не пришло (`received` пуст).
  - Проходит ещё 1 мс (`time.advance(1)`).
  - Проверить: пришёл снапшот (`received` — одно событие, `event` — `snapshot`).
- [x] **`a later event never overtakes an earlier one`** (`prepare([0.1, 0.9])`)
  - (Числа идут по кругу: 0.1 — интервал первого тикета, 0.9 — задержка первого события, 140 мс; 0.1 — задержка второго, 60 мс.)
  - Транспорт подключается (`transport.connect()`).
  - Отправляются две команды подряд (`transport.send(SNAPSHOT_REQUEST)` два раза).
  - Проходит 139 мс (`time.advance(139)`).
  - Проверить: не пришло ни одного события (`received` пуст; второе не обогнало первое на 60 мс).
  - Проходит ещё 1 мс (`time.advance(1)`).
  - Проверить: пришли оба события (`received` — два события).
- [x] **`connect does nothing when already connected`**
  - Транспорт подключается два раза подряд (`transport.connect()`, `transport.connect()`).
  - Отправляется команда (`transport.send(SNAPSHOT_REQUEST)`).
  - Проходит 100 мс (`time.advance(100)`).
  - Проверить: событие пришло один раз, а не два (`received` — одно событие).
- [x] **`disconnect drops undelivered events and goes offline`**
  - Транспорт подключается, отправляется команда (`transport.connect()`, `transport.send(SNAPSHOT_REQUEST)`).
  - Транспорт отключается до доставки (`transport.disconnect()`).
  - Проходит 1000 мс (`time.advance(1000)`).
  - Проверить: событие не пришло (`received` пуст).
  - Проверить: состояние `offline` (`transport.state()`).
- [x] **`send without a connection is dropped with a warning`**
  - Команда отправляется до подключения (`transport.send(SNAPSHOT_REQUEST)`).
  - Проходит 1000 мс (`time.advance(1000)`).
  - Проверить: событий нет (`received` пуст).
  - Проверить: одно предупреждение (`warn` вызван один раз).
- [x] **`a reconnect does not duplicate events`**
  - Транспорт подключается, отключается и подключается снова (`transport.connect()`, `transport.disconnect()`, `transport.connect()`).
  - Отправляется команда, проходит 100 мс (`transport.send(SNAPSHOT_REQUEST)`, `time.advance(100)`).
  - Проверить: событие пришло один раз (`received` — одно событие).
- [x] **`disconnect stops the engine`**
  - Транспорт подключается и отключается (`transport.connect()`, `transport.disconnect()`).
  - Проходит 10 000 мс: работай движок, за это время появился бы первый тикет, на 5500 мс (`time.advance(10_000)`).
  - Транспорт подключается снова, отправляется команда, проходит 100 мс (`transport.connect()`, `transport.send(SNAPSHOT_REQUEST)`, `time.advance(100)`).
  - Проверить: в снапшоте нет тикетов (`expect(received[0]).toMatchObject({ event: 'snapshot', data: { tickets: [] } })`).

#### Шаг 5.9. Доработка после код-ревью

- [x] **`destroying the injector stops the engine`**
  - Транспорт подключается (`transport.connect()`).
  - Angular уничтожает injector (`TestBed.resetTestingModule()`).
  - Проходит 10 000 мс: работай движок, за это время появился бы первый тикет, на 5500 мс (`time.advance(10_000)`).
  - Проверить: событий нет (`received` пуст).

### Шаг 5.8. Выбор транспорта — `lib/provide-realtime.spec.ts`

**Подготовка.**

**Идея.** `provideRealtime` только возвращает провайдеры, сама она ничего не создаёт. Тест подключает эти провайдеры в `TestBed` и просит у него `SocketTransport`. Так видно, какой класс Angular поставил под этот токен. Транспорт при этом не подключается: `connect()` никто не вызывает, поэтому движок и сокет не запускаются. Подменять время, случайные числа и сокет не нужно: для `ENGINE_PORTS` и `WEB_SOCKET_FACTORY` хватает значений по умолчанию.

- **Функция `prepare(config: RealtimeConfig)`**, вызывается в начале каждого теста.
1. Провайдеры в `TestBed` — то, что вернула `provideRealtime` (`TestBed.configureTestingModule({ providers: [provideRealtime(config)] })`).
2. Транспорт, который Angular поставил под токен (`const transport = TestBed.inject(SocketTransport)`).
3. Возвращает `{ transport }`.

- [x] **`demo mode provides the demo transport`**
  - Подключаются провайдеры демо-режима (`prepare({ mode: 'demo' })`).
  - Проверить: транспорт — демо (`expect(transport).toBeInstanceOf(DemoTransport)`).
- [x] **`server mode provides the WebSocket transport and the url`**
  - Подключаются провайдеры режима сервера (`prepare({ mode: 'server', url: 'ws://test/ws' })`).
  - Проверить: транспорт — WebSocket (`expect(transport).toBeInstanceOf(WebSocketTransport)`).
  - Проверить: адрес передан (`expect(TestBed.inject(REALTIME_URL)).toBe('ws://test/ws')`).

## 6. `libs/queue`

Источник случаев — `docs/how-it-works.md`, раздел 6. План — `docs/plans/v1-plan.md`, этап 6.

Тикеты, операторы и снапшоты в тестах собираются функциями `makeTicket`, `makeOperator`, `makeSnapshot` из `lib/testing/queue-fixtures.ts` (шаг 6.3). Тест задаёт только поля, которые ему важны, остальное заполняется по умолчанию.

### Шаги 6.3–6.4. Reducer — `lib/queue-feature.reducer.spec.ts`

**Подготовка.**

**Идея.** Reducer — чистая функция: получает состояние и экшен, возвращает новое состояние. Тест прогоняет через него несколько экшенов подряд, начиная с начального состояния, и смотрит, что получилось. Ни `TestBed`, ни подделок не нужно.

- **Функция `reduce(...actions: Action[])`**, вызывается в начале каждого теста.
  - Прогоняет экшены через reducer по очереди, начиная с начального состояния, и возвращает итоговое состояние (`return actions.reduce(queueFeature.reducer, initialQueueState)`; `Action` — из `@ngrx/store`).

#### Шаг 6.3. События сервера

- [x] **`a snapshot replaces tickets, operators and mode`**
  - Создаётся тикет, потом приходит снапшот, где этого тикета нет (`reduce(SocketActions.ticketCreated({ ticket: makeTicket({ id: 't-old' }) }), SocketActions.snapshotReceived({ snapshot: makeSnapshot({ tickets: [makeTicket({ id: 't-1' })], operators: [makeOperator({ id: 'op-1' })], assignmentMode: 'manual' }) }))`).
  - Проверить: остались только тикеты снапшота (`state.tickets.ids` — `['t-1']`).
  - Проверить: операторы из снапшота (`state.operators.ids` — `['op-1']`).
  - Проверить: режим из снапшота (`state.assignmentMode` — `'manual'`).
  - Проверить: снапшот получен (`state.synced` — `true`).
- [x] **`a created ticket is added`**
  - Создаётся тикет (`reduce(SocketActions.ticketCreated({ ticket }))`, где `ticket = makeTicket({ id: 't-1' })`).
  - Проверить: тикет в store (`state.tickets.entities['t-1']` — `toEqual(ticket)`).
- [x] **`an assigned or requeued ticket replaces the old version`** — таблица из 2 строк (`it.each`):
  - строки (экшен и новая версия тикета):
    - `{ name: 'assigned', action: SocketActions.ticketAssigned, ticket: makeTicket({ id: 't-1', status: 'in_progress', assignedOperatorId: 'op-1', assignedAt: 5 }) }`
    - `{ name: 'requeued', action: SocketActions.ticketRequeued, ticket: makeTicket({ id: 't-1', status: 'waiting', createdAt: 7 }) }`
  - Название теста — `'$name ticket replaces the old version'`.
  - Снапшот с прежней версией тикета, потом экшен строки (`reduce(SocketActions.snapshotReceived({ snapshot: makeSnapshot({ tickets: [makeTicket({ id: 't-1' })] }) }), action({ ticket }))`).
  - Проверить: в store новая версия (`state.tickets.entities['t-1']` — `toEqual(ticket)`).
  - Проверить: тикет не задвоился (`state.tickets.ids` — `['t-1']`).
- [x] **`a closed ticket replaces the old version`**
  - Снапшот с тикетом в работе, потом тикет закрывается (`reduce(SocketActions.snapshotReceived({ snapshot: makeSnapshot({ tickets: [makeTicket({ id: 't-1', status: 'in_progress' })] }) }), SocketActions.ticketClosed({ ticket: closed }))`, где `closed = makeTicket({ id: 't-1', status: 'closed', closedAt: 9 })`).
  - Проверить: в store закрытая версия (`state.tickets.entities['t-1']` — `toEqual(closed)`).
- [x] **`only the last 200 closed tickets are kept`**
  - (Самый старый закрытый тикет стоит в снапшоте последним: так видно, что удаляется самый старый по `closedAt`, а не первый в списке.)
  - 200 закрытых тикетов, самый старый из них — последним в списке (`const closed = [...Array.from({ length: 199 }, (_, i) => makeTicket({ id: 'c-' + i, status: 'closed', closedAt: 10 + i })), makeTicket({ id: 'c-oldest', status: 'closed', closedAt: 1 })]`).
  - Снапшот с ними и с одним ожидающим тикетом (`SocketActions.snapshotReceived({ snapshot: makeSnapshot({ tickets: [...closed, makeTicket({ id: 'w-1' })] }) })`).
  - Закрывается ещё один тикет, самый новый (`SocketActions.ticketClosed({ ticket: makeTicket({ id: 'c-new', status: 'closed', closedAt: 500 }) })`).
  - Оба экшена — через `reduce(...)`.
  - Проверить: самый старый закрытый удалён (`state.tickets.entities['c-oldest']` — `undefined`).
  - Проверить: новый закрытый на месте (`state.tickets.entities['c-new']` определён).
  - Проверить: ожидающий тикет не тронут (`state.tickets.entities['w-1']` определён).
  - Проверить: всего 201 тикет — 200 закрытых и один ожидающий (`state.tickets.ids` — длина 201).
- [x] **`an operator status change replaces the operator`**
  - Снапшот с оператором, потом его статус меняется (`reduce(SocketActions.snapshotReceived({ snapshot: makeSnapshot({ operators: [makeOperator({ id: 'op-1' })] }) }), SocketActions.operatorStatusChanged({ operator }))`, где `operator = makeOperator({ id: 'op-1', status: 'break' })`).
  - Проверить: в store новая версия (`state.operators.entities['op-1']` — `toEqual(operator)`).
- [x] **`a mode change sets the mode`**
  - Режим меняется (`reduce(SocketActions.assignmentModeChanged({ mode: 'manual' }))`).
  - Проверить: режим `manual` (`state.assignmentMode`).
- [x] **`a rejection is remembered`**
  - Приходит отказ (`reduce(SocketActions.commandRejected({ rejection }))`, где `rejection: Rejection = { command: 'ticket.assign', reason: 'operator-not-online' }`).
  - Проверить: отказ в store (`state.lastRejection` — `toEqual(rejection)`).

#### Шаг 6.4. Соединение и отказ

- [x] **`a connection change is stored`**
  - Соединение переходит в `reconnecting` (`reduce(ConnectionActions.stateChanged({ state: 'reconnecting' }))`).
  - Проверить: состояние в store (`state.connectionState` — `'reconnecting'`).
- [x] **`losing the connection clears synced`**
  - Соединение есть, приходит снапшот, потом связь обрывается (`reduce(ConnectionActions.stateChanged({ state: 'connected' }), SocketActions.snapshotReceived({ snapshot: makeSnapshot() }), ConnectionActions.stateChanged({ state: 'reconnecting' }))`).
  - Проверить: признак снят (`state.synced` — `false`).
- [x] **`reconnecting alone does not set synced`**
  - Снапшот, обрыв, новое подключение — без нового снапшота (`reduce(SocketActions.snapshotReceived({ snapshot: makeSnapshot() }), ConnectionActions.stateChanged({ state: 'reconnecting' }), ConnectionActions.stateChanged({ state: 'connected' }))`).
  - Проверить: признака нет, пока не придёт новый снапшот (`state.synced` — `false`).
- [x] **`dismissing clears the rejection`**
  - Приходит отказ, юзер закрывает сообщение (`reduce(SocketActions.commandRejected({ rejection: { command: 'ticket.close', reason: 'ticket-not-found' } }), NotificationActions.rejectionDismissed())`).
  - Проверить: отказа нет (`state.lastRejection` — `null`).

### Шаг 6.5. Selectors — `lib/queue-feature.selectors.spec.ts`

**Подготовка.**

**Идея.** Selector получает корневое состояние store, где состояние очереди лежит под ключом `queue`, и вычисляет из него данные для экрана. Тест собирает состояние настоящим reducer из снапшота, кладёт его под ключ `queue` и вызывает selector как обычную функцию.

- **Функция `rootFrom(snapshot: Snapshot)`**, вызывается в начале каждого теста.
  - Собирает состояние очереди из снапшота и возвращает корневое состояние (`return { queue: queueFeature.reducer(initialQueueState, SocketActions.snapshotReceived({ snapshot })) }`).

- [x] **`waiting tickets are sorted by priority, then by waiting time`**
  - Снапшот с ожидающими тикетами вперемешку и одним тикетом в работе (`rootFrom(makeSnapshot({ tickets: [makeTicket({ id: 'low', priority: 'low', createdAt: 0 }), makeTicket({ id: 'normal-late', createdAt: 20 }), makeTicket({ id: 'high', priority: 'high', createdAt: 30 }), makeTicket({ id: 'normal-early', createdAt: 10 }), makeTicket({ id: 'busy', status: 'in_progress' })] }))`).
  - Проверить: сначала `high`, потом два `normal` — кто создан раньше, тот раньше, — потом `low`; тикета в работе нет (`queueFeature.selectWaitingTickets(root).map((t) => t.id)` — `['high', 'normal-early', 'normal-late', 'low']`).
- [x] **`tickets in progress are sorted by assignment time`**
  - Снапшот с двумя тикетами в работе и одним ожидающим (`rootFrom(makeSnapshot({ tickets: [makeTicket({ id: 'late', status: 'in_progress', assignedAt: 20 }), makeTicket({ id: 'early', status: 'in_progress', assignedAt: 10 }), makeTicket({ id: 'waiting' })] }))`).
  - Проверить: только тикеты в работе, кто раньше назначен, тот раньше (`queueFeature.selectInProgressTickets(root).map((t) => t.id)` — `['early', 'late']`).
- [x] **`each operator comes with its current ticket`**
  - Снапшот: у первого оператора тикет есть, у второго тикета нет, у третьего id тикета, которого нет в store (`rootFrom(makeSnapshot({ tickets: [ticket], operators: [withTicket, idle, broken] }))`, где `ticket = makeTicket({ id: 't-1', status: 'in_progress' })`, `withTicket = makeOperator({ id: 'op-1', status: 'busy', currentTicketId: 't-1' })`, `idle = makeOperator({ id: 'op-2' })`, `broken = makeOperator({ id: 'op-3', currentTicketId: 't-missing' })`).
  - Проверить: каждый оператор со своим тикетом или с `null` (`queueFeature.selectOperatorsWithTickets(root)` — `toEqual([{ operator: withTicket, ticket }, { operator: idle, ticket: null }, { operator: broken, ticket: null }])`).
- [x] **`free operators are the online ones`**
  - Снапшот с операторами во всех статусах, `online` — двое (`rootFrom(makeSnapshot({ operators: [makeOperator({ id: 'a' }), makeOperator({ id: 'b' }), makeOperator({ id: 'c', status: 'busy' }), makeOperator({ id: 'd', status: 'break' }), makeOperator({ id: 'e', status: 'offline' })] }))`).
  - Проверить: свободных двое (`queueFeature.selectFreeOperatorCount(root)` — `2`).
- [x] **`closed tickets are counted`**
  - Снапшот с двумя закрытыми и одним ожидающим тикетом (`rootFrom(makeSnapshot({ tickets: [makeTicket({ id: 'c-1', status: 'closed' }), makeTicket({ id: 'c-2', status: 'closed' }), makeTicket({ id: 'w-1' })] }))`).
  - Проверить: закрытых два (`queueFeature.selectClosedCount(root)` — `2`).
- [x] **`isConnected follows the connection state`**
  - (Здесь состояние собирается не из снапшота, а из экшена соединения.)
  - Проверить: в начальном состоянии соединения нет (`queueFeature.selectIsConnected({ queue: initialQueueState })` — `false`).
  - Соединение становится `connected` (`const root = { queue: queueFeature.reducer(initialQueueState, ConnectionActions.stateChanged({ state: 'connected' })) }`).
  - Проверить: соединение есть (`queueFeature.selectIsConnected(root)` — `true`).
  - Соединение рвётся и идёт переподключение (`const reconnecting = { queue: queueFeature.reducer(root.queue, ConnectionActions.stateChanged({ state: 'reconnecting' })) }`).
  - Проверить: во время переподключения соединения нет — иначе кнопки останутся включёнными (`queueFeature.selectIsConnected(reconnecting)` — `false`).
- [x] **`selectTicketOfOperator returns the operator's ticket`**
  - Снапшот: у первого оператора тикет есть, у второго нет, у третьего id тикета, которого нет в store (`rootFrom(makeSnapshot({ tickets: [ticket], operators: [makeOperator({ id: 'op-1', status: 'busy', currentTicketId: 't-1' }), makeOperator({ id: 'op-2' }), makeOperator({ id: 'op-3', currentTicketId: 't-missing' })] }))`, где `ticket = makeTicket({ id: 't-1', status: 'in_progress' })`).
  - Проверить: тикет первого оператора (`selectTicketOfOperator('op-1')(root)` — `toEqual(ticket)`).
  - Проверить: у второго тикета нет (`selectTicketOfOperator('op-2')(root)` — `null`).
  - Проверить: у неизвестного оператора тикета нет (`selectTicketOfOperator('op-x')(root)` — `null`).
  - Проверить: если тикета нет в store, результат `null`, а не `undefined` (`selectTicketOfOperator('op-3')(root)` — `toBeNull()`).

### Шаг 6.6. Время ожидания и просрочка — `lib/ticket-timing.spec.ts`

Подготовка не нужна: функции получают тикет и «сейчас» аргументами.

- [x] **`waitingMs is the time since creation`**
  - Тикет создан в 1000, сейчас 4000 (`waitingMs(makeTicket({ id: 't-1', createdAt: 1000 }), 4000)`).
  - Проверить: ждёт 3000 мс (результат — `3000`).
- [x] **`a waiting ticket is overdue only past its threshold`** — таблица из 6 строк (`it.each`):
  - строки — по две на приоритет: ровно на пороге и на 1 мс дольше:
    - `{ priority: 'high', waited: 30_000, overdue: false }`, `{ priority: 'high', waited: 30_001, overdue: true }`
    - `{ priority: 'normal', waited: 60_000, overdue: false }`, `{ priority: 'normal', waited: 60_001, overdue: true }`
    - `{ priority: 'low', waited: 120_000, overdue: false }`, `{ priority: 'low', waited: 120_001, overdue: true }`
  - Название теста — `'$priority ticket after $waited ms: overdue $overdue'`.
  - Тикет создан в 0, сейчас — `waited` (`isOverdue(makeTicket({ id: 't-1', priority, createdAt: 0 }), waited)`).
  - Проверить: результат — `overdue`.
- [x] **`a ticket in progress is never overdue`**
  - Тикет в работе ждёт намного дольше любого порога (`isOverdue(makeTicket({ id: 't-1', status: 'in_progress', createdAt: 0 }), 1_000_000)`).
  - Проверить: не просрочен (результат — `false`).

### Шаг 6.7. Effect событий сервера — `lib/socket-effects.spec.ts`

**Подготовка.**

**Идея.** Функциональный effect — обычная функция: зависимости приходят аргументами, на выходе поток экшенов. Тест передаёт поддельный транспорт, у которого есть только поток событий, сам кладёт в этот поток событие и смотрит, какой экшен вышел. `TestBed` не нужен.

- **Функция `prepare()`**, вызывается в начале каждого теста.
1. Поток событий, в который тест кладёт события сервера (`const events$ = new Subject<ServerEvent>()`).
2. Поддельный транспорт — объект только с этим потоком (`const transport = { events$ } as unknown as SocketTransport`).
3. Массив экшенов, которые выдал effect (`const actions: Action[] = []`).
4. Effect запускается с поддельным транспортом, его экшены складываются в массив (`socketEvents(transport).subscribe((action) => actions.push(action))`).
5. Возвращает `{ events$, actions }`.

- Константы данных — вне `prepare` (`const TICKET = makeTicket({ id: 't-1' })`, `const OPERATOR = makeOperator({ id: 'op-1' })`, `const SNAPSHOT = makeSnapshot({ tickets: [TICKET] })`, `const REJECTION: Rejection = { command: 'ticket.close', reason: 'ticket-not-found' }`).

- [x] **`each server event becomes its action`** — таблица из 8 строк (`it.each`), по строке на событие:
  - строки (событие и ожидаемый экшен):
    - `{ message: { event: 'snapshot', data: SNAPSHOT }, expected: SocketActions.snapshotReceived({ snapshot: SNAPSHOT }) }`
    - `{ message: { event: 'ticket.created', data: TICKET }, expected: SocketActions.ticketCreated({ ticket: TICKET }) }`
    - `{ message: { event: 'ticket.assigned', data: TICKET }, expected: SocketActions.ticketAssigned({ ticket: TICKET }) }`
    - `{ message: { event: 'ticket.requeued', data: TICKET }, expected: SocketActions.ticketRequeued({ ticket: TICKET }) }`
    - `{ message: { event: 'ticket.closed', data: TICKET }, expected: SocketActions.ticketClosed({ ticket: TICKET }) }`
    - `{ message: { event: 'operator.status-changed', data: OPERATOR }, expected: SocketActions.operatorStatusChanged({ operator: OPERATOR }) }`
    - `{ message: { event: 'assignment.mode-changed', data: { mode: 'manual' } }, expected: SocketActions.assignmentModeChanged({ mode: 'manual' }) }`
    - `{ message: { event: 'command.rejected', data: REJECTION }, expected: SocketActions.commandRejected({ rejection: REJECTION }) }`
  - Тип строк — массив `{ message: ServerEvent; expected: Action }`, иначе TypeScript не примет литералы событий.
  - Название теста — `'$message.event becomes its action'`.
  - Транспорт выдаёт событие строки (`events$.next(message)`).
  - Проверить: вышел ровно ожидаемый экшен (`actions` — `toEqual([expected])`).

### Шаг 6.8. Effects соединения — `lib/connection-effects.spec.ts`

**Подготовка.**

**Идея.** Состояние соединения и роль — сигналы, поэтому тест подставляет вместо них свои сигналы и меняет их через `set`. Effects, которые следят за сигналом через `toObservable`, тест запускает внутри `TestBed.runInInjectionContext`: без контекста внедрения `toObservable` не работает. Значение сигнала доходит до такого effect только после `TestBed.tick()` — Angular в этот момент выполняет свои effects. Effect `syncOnConnect` сигналы не слушает, он получает экшены, поэтому тест кладёт экшены в свой поток сам. Каждый тест запускает только тот effect, который проверяет.

- Константы ролей — вне `prepare` (`const SUPERVISOR: SessionRole = { role: 'supervisor' }`, `const OPERATOR: SessionRole = { role: 'operator', operatorId: 'op-1' }`).
- Константа команды (`const SNAPSHOT_REQUEST: ClientCommand = { event: 'snapshot.request', data: null }`).

- **Функция `prepare()`**, вызывается в начале каждого теста.
1. Сигнал состояния соединения (`const state = signal<ConnectionState>('offline')`).
2. Сигнал роли (`const role = signal<SessionRole | null>(null)`).
3. Мок отправки команд (`const send = vi.fn()`).
4. Поддельный транспорт — объект с сигналом состояния и отправкой (`const transport = { state, send } as unknown as SocketTransport`).
5. Поток экшенов, в который тест кладёт экшены сам (`const actions$ = new Subject<Action>()`).
6. Функция `connectionBecomes` — экшен «соединение сменилось», как его отправил бы effect `connectionState` (`const connectionBecomes = (next: ConnectionState) => actions$.next(ConnectionActions.stateChanged({ state: next }))`).
7. Возвращает `{ state, role, send, transport, actions$, connectionBecomes }`.

#### Effect `connectionState`

- [x] **`every connection change becomes an action`**
  - Массив экшенов effect (`const dispatched: Action[] = []`).
  - Effect запускается в контексте внедрения (`TestBed.runInInjectionContext(() => connectionState(transport)).subscribe((action) => dispatched.push(action))`).
  - Angular выполняет effects (`TestBed.tick()`).
  - Соединение переходит в `reconnecting`, Angular выполняет effects (`state.set('reconnecting')`, `TestBed.tick()`).
  - Соединение переходит в `connected`, Angular выполняет effects (`state.set('connected')`, `TestBed.tick()`).
  - Проверить: по экшену на каждое состояние, по порядку (`dispatched` — `toEqual([ConnectionActions.stateChanged({ state: 'offline' }), ConnectionActions.stateChanged({ state: 'reconnecting' }), ConnectionActions.stateChanged({ state: 'connected' })])`).

#### Effect `syncOnConnect`

В этих тестах effect запускается так: `syncOnConnect(actions$, transport, role).subscribe()`.

- [x] **`connecting sends identify, then a snapshot request`**
  - Юзер вошёл как оператор (`role.set(OPERATOR)`).
  - Effect запускается, соединение становится `connected` (`connectionBecomes('connected')`).
  - Проверить: сначала `session.identify` с ролью, потом запрос снапшота (`send.mock.calls` — `toEqual([[{ event: 'session.identify', data: OPERATOR }], [SNAPSHOT_REQUEST]])`).
- [x] **`without a role only the snapshot is requested`**
  - Роль не выбрана; effect запускается, соединение становится `connected` (`connectionBecomes('connected')`).
  - Проверить: ушёл только запрос снапшота (`send.mock.calls` — `toEqual([[SNAPSHOT_REQUEST]])`).
- [x] **`every reconnect requests a snapshot again`**
  - Effect запускается; подключение, обрыв, снова подключение (`connectionBecomes('connected')`, `connectionBecomes('reconnecting')`, `connectionBecomes('connected')`).
  - Проверить: снапшот запрошен два раза (`send` вызван два раза, оба раза с `SNAPSHOT_REQUEST`).
- [x] **`other states send nothing`**
  - Effect запускается; соединение переходит в `reconnecting`, потом в `offline` (`connectionBecomes('reconnecting')`, `connectionBecomes('offline')`).
  - Проверить: команд нет (`send` не вызван).

#### Effect `identifyOnRoleChange`

В этих тестах effect запускается так: `TestBed.runInInjectionContext(() => identifyOnRoleChange(transport, role)).subscribe()`.

- [x] **`choosing a role while connected sends identify`**
  - Соединение есть (`state.set('connected')`).
  - Effect запускается, Angular выполняет effects: роли ещё нет, ничего не уходит (`TestBed.tick()`).
  - Юзер выбирает роль, Angular выполняет effects (`role.set(SUPERVISOR)`, `TestBed.tick()`).
  - Проверить: ушёл `session.identify` с ролью (`send` — `toHaveBeenCalledExactlyOnceWith({ event: 'session.identify', data: SUPERVISOR })`).
- [x] **`changing the role sends identify again`**
  - Соединение есть; effect запускается, Angular выполняет effects (`state.set('connected')`, `TestBed.tick()`).
  - Юзер входит супервайзером, потом меняет роль на оператора; после каждого шага Angular выполняет effects (`role.set(SUPERVISOR)`, `TestBed.tick()`, `role.set(OPERATOR)`, `TestBed.tick()`).
  - Проверить: два `session.identify`, последний — с ролью оператора (`send` вызван два раза; `send` — `toHaveBeenLastCalledWith({ event: 'session.identify', data: OPERATOR })`).
- [x] **`choosing a role without a connection sends nothing`**
  - Соединения нет (состояние `offline` из `prepare`); effect запускается, Angular выполняет effects (`TestBed.tick()`).
  - Юзер выбирает роль, Angular выполняет effects (`role.set(SUPERVISOR)`, `TestBed.tick()`).
  - Проверить: команд нет (`send` не вызван).
- [x] **`signing out sends nothing`**
  - (Роль выбрана до запуска effect: первое значение уходит сразу, это поведение из плана 6.8.)
  - Соединение есть, юзер уже вошёл (`state.set('connected')`, `role.set(SUPERVISOR)`).
  - Effect запускается, Angular выполняет effects (`TestBed.tick()`).
  - Проверить: ушёл один `session.identify` (`send` вызван один раз).
  - Юзер выходит, Angular выполняет effects (`role.set(null)`, `TestBed.tick()`).
  - Проверить: новых команд нет (`send` по-прежнему вызван один раз).

### Шаг 6.9. Effects команд — `lib/command-effects.spec.ts`

**Подготовка.**

**Идея.** Каждый effect превращает экшен экрана в команду транспорта. Тест запускает все четыре effect с одним потоком экшенов и поддельным транспортом, кладёт в поток один экшен и смотрит, какая команда ушла. Если на экшен отозвался не тот effect или два сразу, это видно по вызовам `send`.

- **Функция `prepare()`**, вызывается в начале каждого теста.
1. Поток экшенов (`const actions$ = new Subject<Action>()`).
2. Мок отправки команд (`const send = vi.fn()`).
3. Поддельный транспорт — объект только с отправкой (`const transport = { send } as unknown as SocketTransport`).
4. Все четыре effect запускаются, каждый отдельной строкой (`assignTicket(actions$, transport).subscribe()`, `setAssignmentMode(actions$, transport).subscribe()`, `closeTicket(actions$, transport).subscribe()`, `setOperatorStatus(actions$, transport).subscribe()`). Цикл по массиву effects не подходит: у каждого effect поток своих экшенов, и TypeScript не даст вызвать `subscribe` у элемента такого массива.
5. Возвращает `{ actions$, send }`.

- [x] **`each screen action sends its command`** — таблица из 4 строк (`it.each`):
  - строки (экшен и ожидаемая команда):
    - `{ action: QueuePageActions.assignTicket({ ticketId: 't-1', operatorId: 'op-1' }), command: { event: 'ticket.assign', data: { ticketId: 't-1', operatorId: 'op-1' } } }`
    - `{ action: QueuePageActions.setAssignmentMode({ mode: 'manual' }), command: { event: 'assignment.set-mode', data: { mode: 'manual' } } }`
    - `{ action: OperatorPanelActions.closeTicket({ ticketId: 't-1' }), command: { event: 'ticket.close', data: { ticketId: 't-1' } } }`
    - `{ action: OperatorPanelActions.setStatus({ status: 'break' }), command: { event: 'operator.set-status', data: { status: 'break' } } }`
  - Тип строк — массив `{ action: Action; command: ClientCommand }`.
  - Название теста — `'$action.type sends $command.event'`.
  - Экран отправляет экшен строки (`actions$.next(action)`).
  - Проверить: ушла ровно одна команда, и это команда строки (`send` — `toHaveBeenCalledExactlyOnceWith(command)`).

### Шаг 6.10. Подключение store очереди — `lib/provide-queue.spec.ts`

**Подготовка.**

**Идея.** Здесь проверяется, что всё собрано вместе: настоящий store, reducer и effects, подключённые через `provideQueue`. Подделывается только транспорт, а роль — обычный сигнал. Тест кладёт событие в поток транспорта и смотрит в store; меняет состояние соединения и смотрит, какие команды ушли.

- **Функция `prepare()`**, вызывается в начале каждого теста.
1. Поток событий транспорта (`const events$ = new Subject<ServerEvent>()`).
2. Сигнал состояния соединения (`const state = signal<ConnectionState>('offline')`).
3. Мок отправки команд (`const send = vi.fn()`).
4. Провайдеры в `TestBed`: корневой store, store очереди, поддельный транспорт и сигнал роли (роль не выбрана)
```ts
TestBed.configureTestingModule({
  providers: [
    provideStore(),
    provideQueue(),
    { provide: SocketTransport, useValue: { events$, state, send } },
    { provide: CURRENT_ROLE, useValue: signal(null) },
  ],
});
```
5. Store (`const store = TestBed.inject(Store)`); в этот момент Angular создаёт окружение и запускает effects.
6. Возвращает `{ store, events$, state, send }`.

- [x] **`a transport event reaches the store`**
  - Транспорт выдаёт снапшот с одним тикетом (`events$.next({ event: 'snapshot', data: makeSnapshot({ tickets: [ticket] }) })`, где `ticket = makeTicket({ id: 't-1' })`).
  - Проверить: тикет в store (`store.selectSignal(queueFeature.selectAllTickets)()` — `toEqual([ticket])`).
- [x] **`connecting requests a snapshot`**
  - Соединение становится `connected`, Angular выполняет effects (`state.set('connected')`, `TestBed.tick()`).
  - Проверить: состояние соединения в store (`store.selectSignal(queueFeature.selectIsConnected)()` — `true`).
  - Проверить: снапшот запрошен (`send` — `toHaveBeenCalledWith({ event: 'snapshot.request', data: null })`).
- [x] **`a screen action becomes a command`**
  - Экран отправляет экшен «назначить» (`store.dispatch(QueuePageActions.assignTicket({ ticketId: 't-1', operatorId: 'op-1' }))`).
  - Проверить: ушла команда назначения (`send` — `toHaveBeenCalledWith({ event: 'ticket.assign', data: { ticketId: 't-1', operatorId: 'op-1' } })`).

---

## 7. `apps/web` и `libs/ui`

Чеклисты этапа 7 — в отдельном файле `docs/testing-stage-7.md`.
