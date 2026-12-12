# План v1, этап 3. Движок (`libs/shared/desk-engine`)

Часть плана `docs/plans/v1-plan.md`, вынесенная в отдельный файл. Журнал решений (D1–D17, P1–P21) и остальные этапы — там. Чеклисты тестов этапа — `docs/testing-stage-3.md`.

Как это работает: `docs/how-it-works.md`, раздел 3. Команды, отказы, автоназначение и симуляция — `docs/messages.md`, разделы 3–7.

- **3.1** Порты движка. Файлы — `ports.ts`, `system-ports.ts`, `fake-time.ts`, `fake-random.ts`.

  **Описание:** `docs/how-it-works.md`, «Создание» (порты); P12.

  **Порты** (`ports.ts`):

  - `Clock.now()` — возвращает текущее время, мс;
  - `Random.next()` — возвращает число от 0 (включая) до 1 (не включая);
  - `Scheduler.schedule(callback, delayMs)` — ставит таймер, возвращает `TimerId`;
  - `Scheduler.cancel(id)` — снимает таймер;
  - `EnginePorts` — все три порта одним объектом `{ clock, random, scheduler }`.

  **Реальные реализации** (`system-ports.ts`, экспортируются): `systemClock` — `Date.now()`, `systemRandom` — `Math.random()`, `SystemScheduler` — `setTimeout` и `clearTimeout`.

  **Тестовые реализации** (не экспортируются):

  - `FakeTime` — часы и планировщик; `advance(ms)` прокручивает время и по порядку вызывает таймеры, которые сработали;
  - `FakeRandom(list)` — по кругу возвращает числа из списка; по умолчанию список `[0.5]`.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.1.

  **Выполнено 2026-12-06.** Тесты: 10 на `FakeTime`, 3 на `FakeRandom`, 2 на `SystemScheduler`.

- **3.2** Конфиг движка. Файл — `engine-config.ts`.

  **Описание:** `docs/how-it-works.md`, «Создание» (конфиг); P10, P11, P13.

  **Состав:** интерфейс `EngineConfig` и константа `DEFAULT_ENGINE_CONFIG` (экспортируется). Поля и значения по умолчанию:

  - `operators` — шесть операторов: `op-1` Anna … `op-6` Felix;
  - `customerNames` — 12 имён клиентов (добавлено в шаге 3.11);
  - `ticketInterval` — 3–8 с между тикетами;
  - `handlingTime` — 15–45 с работы виртуального оператора над тикетом;
  - `breakChance` — 0,2, вероятность перерыва после закрытия тикета;
  - `breakDuration` — 20–60 с перерыва;
  - `closedTicketsLimit` — 200 закрытых тикетов;
  - `disconnectGraceMs` — 30 с грейс-периода.

  **Тесты:** нет, в конфиге нет логики.

  **Выполнено 2026-12-06.** Конфиг переопределяется через spread.

- **3.3** Создание движка и снапшот. Файл — `desk-engine.ts`.

  **Описание:** `docs/how-it-works.md`, «Создание»; `docs/messages.md`, разделы 2.2 и 2.4.

  **`new DeskEngine(ports, config)`**

  - Принимает: `ports` — `EnginePorts`; `config` — `EngineConfig`, необязательный, по умолчанию `DEFAULT_ENGINE_CONFIG`.
  - Выполняет: создаёт операторов из `config.operators` со значениями полей `status` — `online`, `currentTicketId` — `null`, `idleSince` — текущее время. Тикетов нет, режим назначения `auto`.

  **`getSnapshot()`**

  - Возвращает: `Snapshot` — `{ tickets, operators, assignmentMode }`.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.3.

  **Выполнено 2026-12-07.** Тесты: 6.

- **3.4** События движка и подписка. Файл — `engine-emitter.ts`.

  **Описание:** `docs/how-it-works.md`, «Что генерирует»; P5.

  **Типы:**

  - `SessionId` — номер сессии, строка;
  - `Recipient` — получатель: `{ kind: 'all' }` или `{ kind: 'session', sessionId }`;
  - `EngineEvent` — `{ recipient, event }`, где `event` — событие сервера из моделей;
  - `EngineListener` — функция, которая принимает `EngineEvent`.

  **`EngineEmitter.subscribe(listener)`**

  - Выполняет: добавляет подписчика.
  - Возвращает: функцию отписки.

  **`EngineEmitter.emit(event)`**

  - Выполняет: вызывает каждого подписчика с этим событием.

  **`DeskEngine.subscribe(listener)`** — вызывает `EngineEmitter.subscribe`, возвращает функцию отписки. Метода `emit` у движка снаружи нет: события выдаёт только сам движок.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.4.

  **Выполнено 2026-12-07.** Тесты: 3.

- **3.5** Открытие и закрытие сессии. Файл — `desk-engine.ts`.

  **Описание:** `docs/how-it-works.md`, «Сессии».

  **`connect(sessionId)`**

  - Выполняет: добавляет в таблицу сессий строку с ролью `null`. Если строка уже есть, ничего не делает: роль не сбрасывается.
  - Событий нет.

  **`disconnect(sessionId)`**

  - Выполняет: удаляет строку из таблицы сессий. Если строки нет, ничего не делает, ошибки нет.
  - Событий нет.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.5.

  **Выполнено 2026-12-07.** Тесты: 2. Заодно у `desk-engine` и `models` из `tsconfig.lib.json` убраны типы Node.js (`"types": []`): обе библиотеки работают и в браузере, а IDE подставляла импорты из модулей Node.js.

- **3.6** Приёмник команд. Файл — `desk-engine.ts`.

  **Описание:** `docs/how-it-works.md`, «Как движок принимает и выполняет команду», пункты 3–7; `docs/messages.md`, разделы 3 и 6.

  **`handleCommand(sessionId, command)`**

  - Принимает: `sessionId`; `command` — `ClientCommand`, уже проверенная парсером.
  - Выполняет:
    - если сессии нет в таблице сессий, отправляет отказ, получатель — сессия, отправившая команду, резон — `not-identified`; затем **заканчивает работу**. Так для любой команды, включая `session.identify` и `snapshot.request`;
    - если команда `session.identify` или `snapshot.request`, передаёт её обработчику;
    - если у сессии нет роли, отправляет отказ, резон — `not-identified`; затем **заканчивает работу**;
    - если команда не разрешена роли сессии, отправляет отказ, резон — `forbidden-for-role`; затем **заканчивает работу**;
    - передаёт команду обработчику по полю `event`.
  - Возвращает: void.

  **`reject(sessionId, command, reason)`** — внутренний метод: эмитит `command.rejected`, получатель — сессия `sessionId`, данные — `{ command, reason }`. Им же пользуются обработчики команд.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.6.

  **Выполнено 2026-12-08.** Перебор команд — `switch` с проверкой полноты (`assertNever` в `assert-never.ts`). Тесты: 3.

- **3.7** Команда `session.identify`. Обработчик — `commands/session-identify.ts` (до шага 3.8 — метод движка).

  **Описание:** `docs/how-it-works.md`, «Сессии»; `docs/messages.md`, разделы 3 и 6.

  **Принимает:**

  - `CommandContext` (`{ state, sessions, reject }`),
  - `sessionId`,
  - `CommandData` (`{ role: 'supervisor' }` или `{ role: 'operator', operatorId }`)

  **Выполняет:**

  - если роль `operator` и в `state` нет оператора с `operatorId`, отправляет отказ, получатель — сессия, отправившая команду, резон — `operator-not-found`; затем **заканчивает работу**
  - записывает роль в строку сессии; прежняя роль заменяется
  - событий нет

  **Возвращает:** void

  **Дополнительно:**

  - в `DeskEngine.handleCommand`, в ветке `case 'session.identify'`, вызвать обработчик: `sessionIdentify(this.commandContext, sessionId, command.data)`

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.7.

  **Выполнено 2026-12-08.** В тестах появился помощник `startAndConnect`: движок с подписчиком и открытой сессией. Тесты: 8.

- **3.8** Разделение движка на части. Поведение и публичные методы движка не меняются.

  **Описание:** `docs/how-it-works.md`, «Из чего состоит движок».

  **Выполняет, по порядку.** После каждого пункта все тесты проходят, и пункт коммитится отдельно.

  1. Тесты движка разносятся по spec-файлам; общие помощники тестов — в `engine-test-kit.ts` (не экспортируется). Код не меняется.
  2. Таблица сессий — класс `SessionTable` (`session-table.ts`):
     - `open(sessionId)` — добавляет строку без роли; уже открытую не трогает;
     - `close(sessionId)` — удаляет строку;
     - `setRole(sessionId, role)` — записывает роль только в существующую строку;
     - `find(sessionId)` — возвращает роль, `null` (роли нет) или `undefined` (сессии нет).

     Тесты — `session-table.spec.ts`.
  3. Проверка доступа — функция `commandAccess(role, command)` (`command-access.ts`). Принимает ответ `find` и имя команды. Возвращает `null`, если команда разрешена, иначе резон: `not-identified` или `forbidden-for-role`. Тесты — `command-access.spec.ts`.
  4. Тикеты, операторы, режим назначения и `getSnapshot()` — класс `DeskState` (`desk-state.ts`).
  5. Контекст команды `CommandContext` (`commands/command-context.ts`): `{ state, sessions, clock, emit, reject }`. Обработчик `session.identify` — в `commands/session-identify.ts`.
  6. Из `DeskEngine` убираются пустые обработчики остальных команд.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.8.

  **Выполнено 2026-12-08.** Новые тесты: 6 на `SessionTable`, 24 на `commandAccess`.

- **3.9** Команда `snapshot.request`. Обработчик — `commands/snapshot-request.ts`.

  **Описание:** `docs/messages.md`, раздел 5.

  **Принимает:**

  - `CommandContext` (`{ state, emit }`),
  - `sessionId`

  **Выполняет:**

  - эмитит событие `snapshot`, получатель — сессия, отправившая команду, данные — `state.getSnapshot()`

  **Возвращает:** void

  **Дополнительно:**

  - в `DeskEngine.handleCommand`, в ветке `case 'snapshot.request'`, вызвать обработчик: `snapshotRequest(this.commandContext, sessionId)`

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.9.

  **Выполнено 2026-12-08.** Тесты: 1.

- **3.10** Команда `assignment.set-mode`. Обработчик — `commands/assignment-set-mode.ts`.

  **Описание:** `docs/messages.md`, разделы 2.3 и 5.

  **Принимает:**

  - `CommandContext` (`{ state, emit }`),
  - `CommandData` (`{ mode }`)

  **Выполняет:**

  - если `mode` равен текущему режиму, **заканчивает работу**
  - записывает режим в `state`
  - эмитит событие `assignment.mode-changed`, получатель — `all`, данные — `{ mode }`

  **Возвращает:** void

  **Дополнительно:**

  - в `DeskEngine.handleCommand`, в ветке `case 'assignment.set-mode'`, вызвать обработчик: `assignmentSetMode(this.commandContext, command.data)`

  **Позже:** с шага 3.15, если режим стал `auto`, движок пробует автоназначение.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.10.

  **Выполнено 2026-12-08.** У `DeskState` появились `getAssignmentMode` и `setAssignmentMode`. Тесты: 2.

- **3.11** Генератор тикетов. Класс `TicketGenerator` — `ticket-generator.ts`.

  **Описание:** `docs/how-it-works.md`, «Генератор тикетов».

  **`new TicketGenerator(state, ports, emit, ticketInterval, customerNames)`** — движок создаёт генератор в своём конструкторе.

  **`start()`**

  - если таймер уже стоит, **заканчивает работу**
  - ставит таймер

  **`stop()`**

  - снимает таймер, если он стоит

  **Таймер:** интервал = `min + число × (max − min)` из `ticketInterval`. Когда срабатывает:

  - создаёт тикет:
    - `id` — `t-1`, `t-2`… (счётчик);
    - `customerName`, `channel`, `priority` — случайный элемент списка, номер = `floor(число × длина списка)`;
    - `status` — `waiting`, `createdAt` — текущее время;
    - `assignedOperatorId`, `assignedAt`, `closedAt` — `null`
  - записывает тикет в `state` (`addTicket`)
  - эмитит событие `ticket.created`, получатель — `all`, данные — тикет
  - ставит следующий таймер

  **Дополнительно:**

  - в конструкторе `DeskEngine` создать генератор; `DeskEngine.start()` вызывает `start()` генератора, `DeskEngine.stop()` — его `stop()`
  - в конфиг добавить `customerNames`
  - `createEngine` в `engine-test-kit.ts` принимает числа для `FakeRandom`

  **Позже:** с шага 3.15 после `ticket.created` движок пробует автоназначение.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.11.

  **Выполнено 2026-12-09.** `EnginePorts` перенесён в `ports.ts`, чтобы генератор и движок не импортировали друг друга. В ките `startAndConnect` принимает числа для `FakeRandom` и возвращает `time`; помощник `getCreatedTickets` отбирает события `ticket.created`. Тесты: 7.

  **Исправлено после код-ревью 2026-12-11.** Колбэк таймера сначала обнуляет `timerId` и ставит следующий таймер, и только потом создаёт тикет, эмитит `ticket.created` и запускает автоназначение. Раньше следующий таймер ставился в конце колбэка, и было две ошибки: `stop()`, вызванный слушателем во время `ticket.created`, не останавливал генератор; исключение в слушателе прерывало колбэк, `timerId` оставался старым, и генератор вставал навсегда — даже `start()` его не запускал. Тесты — два новых пункта в чеклисте 3.11.

- **3.12** Команда `ticket.assign`. Обработчик — `commands/ticket-assign.ts`.

  **Описание:** `docs/messages.md`, раздел 5 (команда), раздел 6 (отказы), разделы 2.1 и 2.2 (поля тикета и оператора).

  **Принимает:**

  - `CommandContext` (`{ state, clock, emit, reject }`),
  - `sessionId`,
  - `CommandData` (`{ ticketId, operatorId }`)

  **Выполняет:**

  - получает из `state` оператора по `operatorId`; если его нет, отправляет отказ, получатель — сессия, отправившая команду, резон — `operator-not-found`; затем **заканчивает работу**
  - получает из `state` тикет по `ticketId`; если его нет, отправляет отказ, резон — `ticket-not-found`; затем **заканчивает работу**
  - если статус тикета не `waiting`, отправляет отказ, резон — `ticket-not-waiting`; затем **заканчивает работу**
  - если статус оператора не `online`, отправляет отказ, резон — `operator-not-online`; затем **заканчивает работу**
  - записывает в состояние тикет с новыми значениями полей:
    - `status` — `in_progress`;
    - `assignedOperatorId` — `operatorId` из CommandData;
    - `assignedAt` — текущее время.
  - записывает в состояние оператора с новыми значениями полей:
    - `status` — `busy`;
    - `currentTicketId` — `ticketId` из CommandData;
    - `idleSince` — `null`.
  - эмитит событие `ticket.assigned`, получатель — `all`, данные — тикет с новыми значениями полей
  - эмитит событие `operator.status-changed`, получатель — `all`, данные — оператор с новыми значениями полей

  **Возвращает:** void

  **Дополнительно:**

  - в `DeskEngine.handleCommand`, в ветке `case 'ticket.assign'`, вызвать обработчик: `ticketAssign(this.commandContext, sessionId, command.data)`
  - у `DeskState` появляются методы `getTicket`, `setTicket`, `getOperator`, `setOperator`. Записывается новый объект (`{ ...ticket, status: 'in_progress', ... }`), старый не меняется.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.12.

  **Выполнено 2026-12-09.** В ките — помощник `startAndGenerateTicket` с подготовкой из чеклиста. Тесты: 7.

- **3.13** Команда `operator.set-status`. Обработчик — `commands/operator-set-status.ts`.

  **Описание:** `docs/messages.md`, раздел 5 (команда), раздел 6 (отказ `operator-busy`), раздел 2.2 (поля оператора при каждом статусе)

  **Принимает:**

  - CommandContext ({ state, sessions, clock, emit, reject }), 
  - sessionId, 
  - CommandData ({ status })

  **Выполняет:**
  
  - получает из сессии роль и  ID оператора
  - если роль не оператор, **заканчивает работу**
  - получает из `state` оператора по ID
  - если текущий статус оператора `busy`, то отправляет отказ , получатель - сессия, отправившая команду, резон - `operator-busy`; затем  **заканчивает работу** 
  - если текущий статус оператора равен статусу, полученному в CommandData, **заканчивает работу**
  - Записывает в состояние оператора с новыми значениями полей:
     - `status` — статус из CommandData;
     - `currentTicketId` — `null`;
     - `idleSince` — текущее время, если статус из CommandData `online`; `null`, если статус из CommandData `break` или `offline`.
  - эмитит событие `operator.status-changed`, получатель - `all`, данные - оператор с новыми значениями полей

  **Возвращает:** void

  **Дополнительно:**

  - в `DeskEngine.handleCommand`, в ветке `case 'operator.set-status'`, вызвать обработчик: `operatorSetStatus(this.commandContext, sessionId, command.data)`

  **Позже:** с шага 3.15, если новый статус `online`, после события движок пробует автоназначение.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.13.

  **Выполнено 2026-12-09.** Тесты: 5.

- **3.14** Команда `ticket.close`. Обработчик — `commands/ticket-close.ts`.

  **Описание:** `docs/messages.md`, раздел 5 (команда), раздел 6 (отказы), разделы 2.1 и 2.2 (поля тикета и оператора), раздел 2.4 (лимит закрытых).

  **Принимает:**

  - `CommandContext` (`{ state, sessions, clock, emit, reject }`),
  - `sessionId`,
  - `CommandData` (`{ ticketId }`)

  **Выполняет:**

  - получает из сессии роль и ID оператора
  - если роль не оператор, **заканчивает работу**
  - получает из `state` тикет по `ticketId`; если его нет, отправляет отказ, получатель — сессия, отправившая команду, резон — `ticket-not-found`; затем **заканчивает работу**
  - если статус тикета не `in_progress`, отправляет отказ, резон — `ticket-not-in-progress`; затем **заканчивает работу**
  - если `assignedOperatorId` тикета не равен ID оператора, отправляет отказ, резон — `not-assigned-operator`; затем **заканчивает работу**
  - записывает в состояние тикет с новыми значениями полей:
    - `status` — `closed`;
    - `closedAt` — текущее время;
    - `assignedOperatorId` и `assignedAt` не меняются.
  - записывает в состояние оператора с новыми значениями полей:
    - `status` — `online`;
    - `currentTicketId` — `null`;
    - `idleSince` — текущее время.
  - эмитит событие `ticket.closed`, получатель — `all`, данные — тикет с новыми значениями полей
  - эмитит событие `operator.status-changed`, получатель — `all`, данные — оператор с новыми значениями полей

  **Возвращает:** void

  **Лимит закрытых тикетов** (`desk-state.ts`, `desk-engine.ts`)

  - `DeskEngine` передаёт `config.closedTicketsLimit` третьим аргументом в конструктор `DeskState`
  - `DeskState` хранит список id закрытых тикетов в порядке закрытия
  - `setTicket`: если записан тикет в статусе `closed`:
    - добавляет его id в конец списка
    - если в списке больше `closedTicketsLimit` id, убирает первый и удаляет этот тикет из тикетов
  - событий об удалении нет

  **Дополнительно:**

  - в `DeskEngine.handleCommand`, в ветке `case 'ticket.close'`, вызвать обработчик: `ticketClose(this.commandContext, sessionId, command.data)`
  - после обработчика и его тестов — отдельным коммитом (`refactor`): тесты движка переходят на помощники `getAllEvents` (все события слушателя) и `getEvents` (события с заданным именем) из `engine-test-kit.ts`; помощники `getRejections` и `getCreatedTickets` удаляются. Поведение не меняется, новых тестов нет.

  **Позже:** с шага 3.15 после событий движок пробует автоназначение.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.14.

  **Выполнено 2026-12-10.** Обработчик `ticketClose` в `commands/ticket-close.ts`, лимит закрытых — в `DeskState.setTicket`. В ките новые помощники: `setAssignmentMode`, `assignTicket`, `closeTicket`, `getAllEvents`, `getEvents`, `ticketClosePrepare`; `startAndConnect` принимает конфиг. В `models` добавлен тип `ServerEventName` (`ServerEvent['event']`). Тесты: 6. Рефакторинг помощников в тестах — отдельным коммитом: тесты читают события через `getAllEvents` и `getEvents`, `getRejections` и `getCreatedTickets` удалены, `getRejectEvent` переименован в `rejectEvent`.

- **3.15** Автоназначение. Файл — `assignment/auto-assign.ts`.

  **Описание:** `docs/messages.md`, раздел 7; `docs/how-it-works.md`, «Автоназначение».

  **Функция выбора** (чистая: ничего не меняет, событий нет)

  - Принимает: тикеты и операторы.
  - Выполняет:
    - тикет — среди тикетов `waiting`: с наивысшим приоритетом (`high`, `normal`, `low`); при равенстве — с меньшим `createdAt`; при равенстве — тот, что раньше в списке тикетов;
    - оператор — среди операторов `online`: с меньшим `idleSince`; при равенстве — тот, что раньше в списке операторов.
  - Возвращает: `{ ticket, operator }` или `null`, если тикета или оператора нет.

  **Попытка автоназначения**

  - Принимает: `CommandContext` (`{ state, clock, emit }`).
  - Выполняет:
    - если режим не `auto`, **заканчивает работу**
    - пока функция выбора возвращает пару, назначает тикет оператору: те же записи и события, что в шаге 3.12. Записи и события назначения выносятся в общую функцию для обработчика `ticket.assign` и автоназначения.
  - Возвращает: void.

  **Где вызывается** — после событий, которые его вызвали:

  - генератор — после `ticket.created`;
  - `ticket.close` — после `operator.status-changed`;
  - `operator.set-status` — если новый статус `online`, после `operator.status-changed`;
  - `assignment.set-mode` — если новый режим `auto`, после `assignment.mode-changed`;
  - симуляция и грейс-период — в шагах 3.16 и 3.17.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.15: функция выбора — `auto-assign.spec.ts`, вызовы автоназначения — `desk-engine.auto-assign.spec.ts`.

  **Выполнено 2026-12-10.** Функция выбора — `findTicketAndOperator`, попытка — `autoAssign`. Общая функция назначения — `helpers/assignTicketToOperator.ts` (в 3.15 бис — `assignment/assign-ticket-to-operator.ts`). Генератор получает `CommandContext` вместо `state` и `emit`. Тесты: 14.

- **3.15 бис** Структура папок движка (рефакторинг). Папка — `libs/shared/desk-engine/src/lib`.

  **Описание:** в корне `src/lib` больше 30 файлов. Файлы группируются по частям движка, тесты лежат рядом с кодом, который проверяют.

  **Выполняет:**
  - в корне остаются фасад `desk-engine.ts`, его тест `desk-engine.initial-state.spec.ts` и `engine-config.ts`
  - `state/` — `desk-state.ts`
  - `sessions/` — `session-table.ts`, `command-access.ts`, их тесты и `desk-engine.sessions.spec.ts`
  - `commands/` — к обработчикам переезжают их тесты `desk-engine.<команда>.spec.ts`
  - `assignment/` — `auto-assign.ts`, его тесты и `helpers/assignTicketToOperator.ts` под именем `assign-ticket-to-operator.ts`; папка `helpers` удаляется
  - `generator/` — `ticket-generator.ts` и его тест
  - `emitter/` — `engine-emitter.ts` и его тест
  - `ports/` — `ports.ts`, `system-ports.ts` и его тест
  - `testing-kit/` — `fake-time.ts`, `fake-random.ts`, их тесты и `engine-test-kit.ts`
  - `utils/` — `assert-never.ts`
  - файлы переносятся через `git mv`; поправляются относительные импорты и `src/index.ts`
  - поведение и публичный API не меняются, новых тестов нет

  **Дополнительно:** симуляция (3.16) ложится в новую папку `simulation/`, грейс-период (3.17) — в `sessions/`. Пути в плане и в `docs/how-it-works.md` обновляются.

  **Тесты:** существующие тесты проходят без изменений, кроме путей в импортах.

  **Выполнено 2026-12-10.**

- **3.16** Симуляция виртуальных операторов. Файл — `simulation/simulation.ts`.

  **Описание:** `docs/how-it-works.md`, «Операторы: виртуальные и реальные» и «Симуляция»; `docs/messages.md`, раздел 3.

  **Виртуальный оператор** — тот, чей `operatorId` не указан ни в одной сессии и у кого не идёт грейс-период.

  **Длительность** таймера = `min + число × (max − min)` из конфига.

  **Класс `Simulation`.** Устроен как генератор тикетов: движок создаёт его в своём конструкторе, запускает и останавливает вместе с собой.

  - Принимает (конструктор): `CommandContext`; порты; из конфига `handlingTime`, `breakChance`, `breakDuration`.
  - Хранит:
    - флаг «запущена»;
    - таймеры операторов: `Map`, ключ — `operatorId`, значение — номер таймера. У оператора не больше одного таймера: работы или возвращения.

  **Как симуляция узнаёт, что статус оператора изменился.** Она подписана на события движка. Обработчики команд, автоназначение и генератор о симуляции не знают.

  **`handleEvent(event)`**

  - Принимает: `EngineEvent`.
  - Выполняет:
    - если симуляция не запущена или событие не `operator.status-changed`, **заканчивает работу**
    - снимает таймер этого оператора, если он есть
    - если оператор реальный, **заканчивает работу**
    - `busy` — ставит таймер работы на `handlingTime`
    - `break` или `offline` — ставит таймер возвращения на `breakDuration`
    - `online` — таймер не ставит
  - Возвращает: void.

  **Таймер работы сработал:**

  - удаляет таймер оператора из `Map`
  - если оператор реальный или его статус не `busy`, **заканчивает работу**
  - находит тикет оператора по `currentTicketId`
  - выбирает следующий статус: `break`, если случайное число меньше `breakChance`, иначе `online`
  - вызывает `closeAssignedTicket` с этим статусом
  - если следующий статус `online`, вызывает автоназначение
  - таймер возвращения после перерыва колбэк не ставит: его поставит `handleEvent`, когда получит `operator.status-changed` со статусом `break`

  **Таймер возвращения сработал:**

  - удаляет таймер оператора из `Map`
  - если оператор реальный или его статус не `break` и не `offline`, **заканчивает работу**
  - записывает оператора: `status` — `online`, `idleSince` — текущее время
  - эмитит `operator.status-changed`, получатель — `all`
  - пробует автоназначение

  **`start()`**

  - если симуляция уже запущена, **заканчивает работу**
  - ставит флаг «запущена»
  - для каждого виртуального оператора:
    - `busy` — ставит таймер работы
    - `break` или `offline` — ставит таймер возвращения
    - `online` — таймер не ставит
  - Возвращает: void.

  **`stop()`**

  - снимает флаг «запущена», снимает все таймеры, очищает `Map`
  - Возвращает: void.

  **Общая функция закрытия** `closeAssignedTicket` — файл `commands/close-assigned-ticket.ts`. Её вызывают обработчик `ticket.close` и таймер работы.

  - Принимает: `CommandContext`; `{ ticket, operator }`; следующий статус оператора — `'online'` или `'break'`.
  - Выполняет:
    - тикет: `status` — `closed`, `closedAt` — текущее время
    - оператор: `status` — следующий статус, `currentTicketId` — `null`
    - оператор, `idleSince`:
      - `online` — текущее время
      - `break` — `null`
    - эмитит `ticket.closed`, затем `operator.status-changed`, получатель — `all`
  - Возвращает: void. Автоназначение не вызывает: его вызывает тот, кто закрыл тикет в `online`.

  **Дополнительно:**

  - `SessionTable` — новый метод `hasOperator(operatorId)`: `true`, если хотя бы одна сессия отправила `session.identify` с этим `operatorId`. Оператор реальный, если `hasOperator` возвращает `true` (с шага 3.17 — ещё и если у него идёт грейс-период).
  - обработчик `ticket.close` вместо своих записей и событий вызывает `closeAssignedTicket(…, 'online')`, затем автоназначение.
  - `DeskEngine`:
    - в конструкторе создаёт `Simulation` и подписывает её `handleEvent` на свой эмиттер — **первой**, раньше обёртки. Тогда симуляция ставит таймер раньше, чем слушатель обёртки успеет вызвать `stop()` или бросить исключение (та же причина, что в исправлении генератора, шаг 3.11);
    - `start()` вызывает `simulation.start()`, `stop()` — `simulation.stop()`.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.16, файл `simulation/desk-engine.simulation.spec.ts`.

  **Выполнено 2026-12-11.** Класс `Simulation` в `simulation/simulation.ts`, общая функция закрытия — `commands/close-assigned-ticket.ts`, в `SessionTable` новый метод `hasOperator`. В тестах интервал тикетов от 4 000 мс, чтобы закрытие и возвращение оператора не совпадали с созданием тикета. Тесты: 8.

- **3.17** Грейс-период реального оператора. Файл — `sessions/grace-period.ts`.

  **Описание:** `docs/how-it-works.md`, «Операторы: виртуальные и реальные», пункт «Грейс-период»; `docs/messages.md`, раздел 3, пункт «Грейс-период»; P10, P21.

  **Реальный оператор** — тот, чей `operatorId` указан хотя бы в одной сессии или у кого идёт грейс-период. Остальные — виртуальные.

  **Последняя сессия оператора закрылась**, когда сессия перестала быть сессией этого оператора и других сессий с его `operatorId` не осталось. Так бывает в трёх случаях:

  - `disconnect`;
  - повторный `session.identify` с ролью `supervisor`;
  - повторный `session.identify` с другим `operatorId` (найдено код-ревью шага 3.16).

  **Ссылки.** Если часть упоминается раньше, чем описана, рядом стоит «см. ниже» с названием раздела. Если она есть в коде с прошлых шагов — номер шага и файл.

  **Класс `GracePeriod`** — файл `sessions/grace-period.ts`. Ведёт таймеры грейс-периода. Что делать с оператором, когда время вышло, класс не знает: для этого он вызывает колбэк `onExpire`, который передал ему движок.

  - Принимает (конструктор): порт таймеров `Scheduler`; из конфига `disconnectGraceMs`; колбэк `onExpire(operatorId)` — движок передаёт сюда свой метод `onGraceExpired` (см. ниже «Дополнительно», `DeskEngine`).
  - Хранит:
    - флаг «запущен»: его ставит `start()` и снимает `stop()`;
    - таймеры: `Map`, ключ — `operatorId`, значение — `TimerId`.
  - Методы (все — методы этого класса):
    - публичные: `begin`, `cancel`, `isRunning`, `start`, `stop`;
    - приватный: `expire` — колбэк таймера, который ставит `begin`.

  **`GracePeriod.begin(operatorId)`** — начать грейс-период. Вызывают обработчик `session.identify` и `DeskEngine.disconnect` (см. ниже «Дополнительно»).

  - Выполняет:
    - если флаг «запущен» снят (движок остановлен через `stop()` или ещё не запущен через `start()`), **заканчивает работу**
    - если у оператора уже есть таймер, **заканчивает работу**
    - ставит таймер на `disconnectGraceMs`; колбэк таймера — `() => this.expire(operatorId)`
    - запоминает таймер в `Map`
  - Возвращает: void.

  **`GracePeriod.cancel(operatorId)`** — оператор вернулся. Вызывает обработчик `session.identify` (см. ниже «Дополнительно»).

  - Выполняет:
    - если у оператора есть таймер — снимает его и удаляет из `Map`
  - Возвращает: void.

  **`GracePeriod.isRunning(operatorId)`** — идёт ли грейс-период. Вызывает `isRealOperator` (см. ниже «Функция `isRealOperator`»).

  - Возвращает: `true`, если у оператора есть таймер в `Map`.

  **`GracePeriod.expire(operatorId)`** — приватный, колбэк таймера из `begin`: время вышло.

  - Выполняет:
    - удаляет таймер оператора из `Map` (с этого момента оператор виртуальный)
    - вызывает `onExpire(operatorId)` (то есть `DeskEngine.onGraceExpired`, см. ниже «Дополнительно»)
  - Возвращает: void.

  **`GracePeriod.start()`** — вызывает `DeskEngine.start()` (см. ниже «Дополнительно»).

  - Выполняет:
    - ставит флаг «запущен»
  - Возвращает: void.

  **`GracePeriod.stop()`** — вызывает `DeskEngine.stop()` (см. ниже «Дополнительно»).

  - Выполняет:
    - снимает флаг «запущен»
    - снимает все таймеры
    - очищает `Map`
  - Возвращает: void.

  **`CommandContext`** (`commands/command-context.ts`) — новое поле `gracePeriod: GracePeriod`. Через него до грейс-периода добираются `isRealOperator`, `Simulation` и обработчик `session.identify` (все — см. ниже).

  **Функция `isRealOperator(ctx, operatorId)`** — файл `sessions/is-real-operator.ts`. Вызывают `releaseOperator` (см. ниже «Функция `releaseOperator`») и `Simulation` (см. ниже «`Simulation` — проверка «оператор реальный»»).

  - Принимает: `CommandContext`; `operatorId`.
  - Возвращает: `true`, если `ctx.sessions.hasOperator(operatorId)` (шаг 3.16, `sessions/session-table.ts`) или `ctx.gracePeriod.isRunning(operatorId)`; иначе `false`.

  **Функция `releaseOperator(ctx, operatorId)`** — файл `sessions/grace-period.ts`, вне класса. Грейс-период закончился: оператор становится виртуальным. Вызывает `DeskEngine.onGraceExpired` (см. ниже «Дополнительно»).

  - Принимает: `CommandContext`; `operatorId`.
  - Выполняет:
    - если оператор реальный (`isRealOperator` возвращает `true`), **заканчивает работу**
    - берёт оператора из состояния; если его нет, **заканчивает работу**
    - если оператор `offline`, **заканчивает работу** (статус не меняется, событий нет; таймер возвращения поставит `Simulation.syncOperator`, см. ниже)
    - если оператор `busy`:
      - берёт из состояния его тикет по `currentTicketId`
      - записывает тикет: `status` — `waiting`, `assignedOperatorId` — `null`, `assignedAt` — `null`; `createdAt` не меняется
      - эмитит `ticket.requeued`, получатель — `all`, данные — тикет
    - записывает оператора: `status` — `offline`, `currentTicketId` — `null`, `idleSince` — `null`
    - эмитит `operator.status-changed`, получатель — `all`, данные — оператор
    - если оператор был `busy` (тикет вернулся в очередь), вызывает `autoAssign(ctx)` (шаг 3.15, `assignment/auto-assign.ts`)
  - Возвращает: void.

  **`Simulation.syncOperator(operatorId)`** — новый публичный метод класса `Simulation` (шаг 3.16, `simulation/simulation.ts`). Вызывает `DeskEngine.onGraceExpired` после `releaseOperator` (см. ниже «Дополнительно»).

  Зачем: симуляция ставит таймеры, когда получает `operator.status-changed`. Если оператор к концу грейс-периода уже был `offline` (реальный оператор может сам перевести себя в `offline`), `releaseOperator` события не отправит, и без этого метода оператор остался бы в `offline` навсегда.

  - Принимает: `operatorId`.
  - Выполняет:
    - если флаг «запущена» снят, **заканчивает работу**
    - если у оператора уже есть таймер в `Map`, **заканчивает работу** (его поставил `handleEvent` — шаг 3.16 — по событию от `releaseOperator`)
    - если оператор реальный (`isRealOperator`), **заканчивает работу**
    - берёт оператора из состояния; если его нет, **заканчивает работу**
    - вызывает приватный `setTimer(operatorId, operator.status)` (уже есть в `simulation/simulation.ts`, шаг 3.16; для `online` таймер не ставит)
  - Возвращает: void.

  **`Simulation` — проверка «оператор реальный».**

  - проверку «оператор реальный» `this.ctx.sessions.hasOperator(id)` заменить на `isRealOperator(this.ctx, id)` во всех четырёх местах:
    - `handleEvent`;
    - `start()`;
    - `workTimerCallback`;
    - `returnTimerCallback`.

  **Дополнительно:**

  - Обработчик `session.identify` (`commands/session-identify.ts`):
    - если отказ `operator-not-found`, ничего не меняется (как сейчас)
    - до `setRole` запоминает прежнюю роль сессии: `sessions.find(sessionId)`
    - вызывает `sessions.setRole` (как сейчас)
    - если новая роль `operator`: вызывает `ctx.gracePeriod.cancel(новый operatorId)` (см. выше «`GracePeriod.cancel`»)
    - если прежняя роль была `operator`:
      - если новая роль `operator` с тем же `operatorId`, **заканчивает работу**
      - если `sessions.hasOperator(прежний operatorId)` возвращает `true` (у оператора есть другая сессия), **заканчивает работу**
      - вызывает `ctx.gracePeriod.begin(прежний operatorId)` (см. выше «`GracePeriod.begin`»)
  - `DeskEngine` (`desk-engine.ts`):
    - конструктор:
      - создаёт `GracePeriod` раньше `CommandContext`: `new GracePeriod(ports.scheduler, config.disconnectGraceMs, (operatorId) => this.onGraceExpired(operatorId))`. Стрелка — чтобы не потерять `this`.
      - кладёт его в `CommandContext` в поле `gracePeriod`
    - новый приватный метод `onGraceExpired(operatorId)`:
      - вызывает `releaseOperator(this.commandContext, operatorId)` (см. выше «Функция `releaseOperator`»)
      - вызывает `this.simulation.syncOperator(operatorId)` (см. выше «`Simulation.syncOperator`»)
    - `disconnect(sessionId)`:
      - до закрытия запоминает роль сессии: `sessions.find(sessionId)`
      - закрывает сессию (как сейчас)
      - если роль была не `operator`, **заканчивает работу**
      - если `sessions.hasOperator(operatorId)` возвращает `true` (у оператора есть другая сессия), **заканчивает работу**
      - вызывает `gracePeriod.begin(operatorId)` (см. выше «`GracePeriod.begin`»)
    - `start()` дополнительно вызывает `gracePeriod.start()`
    - `stop()` дополнительно вызывает `gracePeriod.stop()`

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.17, файлы `sessions/grace-period.spec.ts` и `sessions/desk-engine.grace-period.spec.ts`.

  **Выполнено 2026-12-12.** Класс `GracePeriod` и функция `releaseOperator` в `sessions/grace-period.ts`, проверка `isRealOperator` в `sessions/is-real-operator.ts`, в `CommandContext` новое поле `gracePeriod`, в `Simulation` новый метод `syncOperator`. Тесты: 6 + 13.

  **Доработка после код-ревью (2026-12-12).** Оператор в грейс-периоде получал тикеты автоназначением, хотя по описанию его статус в это время не меняется.

  **Описание:** `docs/how-it-works.md`, «Автоназначение» и «Грейс-период»; `docs/messages.md`, раздел 7.

  **Функция `autoAssign(ctx)`** — шаг 3.15, `assignment/auto-assign.ts`. Меняется:
  - перед вызовом `findTicketAndOperator` убирает из списка операторов тех, у кого идёт грейс-период (`ctx.gracePeriod.isRunning`, см. выше «Класс `GracePeriod`»)
  - `findTicketAndOperator` не меняется

  **Функция `sessionIdentify(ctx, sessionId, data)`** — обработчик команды `session.identify`, файл `commands/session-identify.ts`. Пишется заново и целиком заменяет текущую. Вызывает `DeskEngine.handleCommand` (как сейчас).

  Принимает:
  - `ctx` — `CommandContext` целиком, без деструктуризации в параметрах: его нужно передать в `autoAssign`
  - `sessionId` — сессия, отправившая команду
  - `data` — данные команды: роль и, для оператора, `operatorId`

  Выполняет:
  - если новая роль `operator` и `ctx.state.hasOperator(data.operatorId)` возвращает `false`:
    - отказ: `ctx.reject(sessionId, 'session.identify', 'operator-not-found')`
    - **заканчивает работу**
  - запоминает прежнюю сессию: `const lastSession = ctx.sessions.find(sessionId)` (до `setRole`: после него прежнюю роль уже не узнать)
  - вызывает `ctx.sessions.setRole(sessionId, data)`
  - заводит переменную `graceCancelled = false`
  - если новая роль `operator` и `ctx.gracePeriod.isRunning(data.operatorId)` возвращает `true` (оператор вернулся в течение грейс-периода):
    - вызывает `ctx.gracePeriod.cancel(data.operatorId)` (см. выше «`GracePeriod.cancel`»)
    - записывает `graceCancelled = true`
  - если прежняя роль была `operator` и `ctx.sessions.hasOperator(lastSession.operatorId)` возвращает `false` (у прежнего оператора не осталось сессий):
    - вызывает `ctx.gracePeriod.begin(lastSession.operatorId)` (см. выше «`GracePeriod.begin`»)
    - (если сессия снова назвалась тем же оператором, она по-прежнему его, `hasOperator` вернёт `true`, и грейс-период не начнётся; отдельная проверка «тот же `operatorId`» не нужна)
  - если `graceCancelled`, вызывает `autoAssign(ctx)` (шаг 3.15, `assignment/auto-assign.ts`)

  После `setRole` ранних выходов (`return`) нет: иначе обработчик не дойдёт до автоназначения. `autoAssign` стоит последним: если сессия сменила оператора, прежний оператор к этому моменту уже в грейс-периоде, и тикет ему не достанется.

  Возвращает: void.

  **Тесты:** по чеклисту `docs/testing-stage-3.md`, шаг 3.17, раздел «Доработка после код-ревью», файл `sessions/desk-engine.grace-period.spec.ts`.
