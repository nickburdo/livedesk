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
