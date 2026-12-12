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

Источник случаев — `docs/how-it-works.md`, раздел 3, и `docs/messages.md`, разделы 3–7.

Чеклисты идут в порядке шагов плана. У каждого шага указан spec-файл. С шага 3.8 тесты движка разнесены по spec-файлам `desk-engine.<что проверяется>.spec.ts`, по одному на шаг или группу шагов. Движок создаётся с `FakeTime` и `FakeRandom` через помощники из `engine-test-kit.ts`, события проверяются через подписчика (`subscribe`).

### Шаг 3.1. Порты

#### `fake-time.spec.ts` — управляемые часы и таймеры (`FakeTime`)

- [x] часы стартуют с 0;
- [x] `advance` сдвигает часы на заданное время;
- [x] таймер не срабатывает, пока его срок не наступил;
- [x] таймер срабатывает, когда `advance` доходит ровно до его срока;
- [x] несколько таймеров срабатывают в порядке сроков, а не в порядке заведения;
- [x] таймеры с одинаковым сроком срабатывают в порядке заведения;
- [x] внутри таймера `now()` возвращает его срок, а не конечное время `advance`;
- [x] отменённый таймер не срабатывает;
- [x] сработавший таймер не срабатывает повторно при следующем `advance`;
- [x] таймер, заведённый внутри другого таймера, срабатывает в том же `advance`, если попал в промежуток.

#### `fake-random.spec.ts` — предсказуемая случайность (`FakeRandom`)

- [x] отдаёт заданные числа по очереди и после последнего начинает сначала;
- [x] без аргумента всегда отдаёт 0.5;
- [x] пустой список — ошибка при создании.

#### `system-ports.spec.ts` — реальный планировщик (`SystemScheduler`)

Проверяется со встроенными фейковыми таймерами Vitest: настоящих секунд тест не ждёт.

- [x] таймер срабатывает через заданное время;
- [x] отменённый таймер не срабатывает.

### Шаг 3.2. Конфиг

Тестов нет: в конфиге нет логики, только значения.

### Шаг 3.3. Начальное состояние — `desk-engine.initial-state.spec.ts`

Проверяется через `getSnapshot()`.

- [x] в снапшоте все операторы из конфига, с их id и именами, в порядке конфига;
- [x] каждый оператор в `online`, `currentTicketId` равен `null`, `idleSince` равен времени создания движка (часы прокручены до создания);
- [x] тикетов нет;
- [x] режим `auto`;
- [x] свой конфиг с двумя операторами даёт снапшот с двумя операторами;
- [x] снапшот проходит схему `Snapshot` из моделей.

### Шаг 3.4. Подписка на события — `engine-emitter.spec.ts`

Адресат событий здесь не проверяется: это делают тесты движка на шагах 3.6, 3.9 и 3.10.

- [x] подписчик получает выданное событие без изменений;
- [x] несколько подписчиков получают одно и то же событие;
- [x] после отписки подписчик событий не получает, остальные продолжают получать.

### Шаг 3.5. Таблица сессий — `desk-engine.sessions.spec.ts`

Попала ли сессия в таблицу, снаружи на этом шаге не видно: это проверяют шаги 3.6 и 3.7. Повторный `connect` проверяется в 3.7, когда у сессии появляется роль.

- [x] `connect` и `disconnect` не генерируют событий;
- [x] повторный `disconnect` и `disconnect` неизвестной сессии не дают ошибки и не генерируют событий.

### Шаг 3.6. Приём команд — `desk-engine.sessions.spec.ts`

- [x] сессия без роли присылает команду, которой нужна роль (например `ticket.close`), и получает `command.rejected` с причиной `not-identified` и именем этой команды; адресат отказа — только эта сессия: `recipient` равен `{ kind: 'session', sessionId }` с её номером;
- [x] `session.identify` и `snapshot.request` от сессии без роли не отклоняются;
- [x] любая команда от сессии, которой нет в таблице (без `connect`), получает `not-identified`, в том числе `session.identify` и `snapshot.request`.

### Шаг 3.7. Команда `session.identify` — `desk-engine.sessions.spec.ts`

- [x] после входа супервайзером команда оператора (`ticket.close`) отклоняется с `forbidden-for-role`;
- [x] после входа оператором команда супервайзера (`assignment.set-mode`) отклоняется с `forbidden-for-role`;
- [x] вход несуществующим оператором — отказ `operator-not-found`, только этой сессии;
- [x] после входа несуществующим оператором у сессии по-прежнему нет роли:
  - `session.identify` с несуществующим `operatorId` — отказ `operator-not-found`;
  - следующая команда `ticket.close` — отказ `not-identified`;
- [x] после входа несуществующим оператором супервайзер остаётся супервайзером:
  - `session.identify` с ролью `supervisor` — без отказа;
  - `session.identify` с несуществующим `operatorId` — отказ `operator-not-found`;
  - следующая команда `assignment.set-mode` — без отказа;
- [x] успешный `session.identify` не генерирует событий;
- [x] повторный `session.identify` заменяет роль: оператор входит супервайзером, и команда оператора отклоняется с `forbidden-for-role`;
- [x] повторный `connect` после входа не сбрасывает роль: супервайзер присылает свою команду и не получает отказ.

### Шаг 3.8. Разделение движка на части

На этом шаге код движка разносится по частям, а поведение движка не меняется. Поэтому:
- старые тесты движка не переписываются, а только переезжают в новые файлы;
- новые тесты появляются только у двух частей, которые проверяются напрямую, без движка (раздел 1): у таблицы сессий и у проверки доступа.

Какие файлы получаются:

| Spec-файл | Что проверяет | Через что | Тесты |
|---|---|---|---|
| `desk-engine.initial-state.spec.ts` | начальное состояние движка | методы движка | старые, шаг 3.3 |
| `desk-engine.sessions.spec.ts` | сессии, приём команд, вход | методы движка | старые, шаги 3.5–3.7 |
| `session-table.spec.ts` | правила таблицы сессий | методы класса `SessionTable` | новые |
| `command-access.spec.ts` | какой сессии какая команда разрешена | функция из `command-access.ts` | новые |

Общие помощники тестов движка лежат в `engine-test-kit.ts`. Это не spec-файл, тестов в нём нет.

#### 1. Перенос старых тестов

Делается первым, до изменений в коде: тогда после каждого следующего изменения видно, что движок работает как раньше.

- [x] в `engine-test-kit.ts` вынесены помощники: создать движок; создать движок с подписчиком и открытой сессией; войти в сессию; собрать ожидаемое событие отказа; выбрать отказы из вызовов подписчика;
- [x] тесты шага 3.3 (6 тестов) переехали в `desk-engine.initial-state.spec.ts`;
- [x] тесты шагов 3.5–3.7 (13 тестов) переехали в `desk-engine.sessions.spec.ts`;
- [x] `desk-engine.spec.ts` удалён;
- [x] все 19 тестов проходят. Проверки в них те же, что были: поменялись только помощники.

#### 2. `session-table.spec.ts` — таблица сессий

Тесты вызывают методы `SessionTable` и смотрят, что вернул `find`:
- `undefined` — сессии нет в таблице;
- `null` — сессия есть, роли нет;
- роль — сессия вошла.

- [x] новая сессия без роли:
  - `open('s1')`;
  - `find('s1')` возвращает `null`;
- [x] повторный `open` не сбрасывает роль:
  - `open('s1')`, затем `setRole('s1', супервайзер)`;
  - ещё раз `open('s1')`;
  - `find('s1')` возвращает супервайзера;
- [x] `setRole` заменяет роль:
  - `open('s1')`, затем `setRole('s1', оператор op-1)`;
  - `setRole('s1', супервайзер)`;
  - `find('s1')` возвращает супервайзера;
- [x] `setRole` не создаёт сессию:
  - `setRole('s1', супервайзер)` без `open`;
  - `find('s1')` возвращает `undefined`;
- [x] `close` удаляет сессию:
  - `open('s1')`, затем `close('s1')`;
  - `find('s1')` возвращает `undefined`;
- [x] `close` неизвестной сессии не даёт ошибки.

#### 3. `command-access.spec.ts` — проверка доступа

Тест вызывает функцию из `command-access.ts`. На вход — то, что вернул `find` (сессии нет, роли нет или роль), и имя команды. На выходе — «разрешено» или причина отказа.

Один тест-таблица (`it.each`): 4 состояния сессии × 6 команд = 24 строки. Ожидаемые ответы:

| Сессия | `session.identify`, `snapshot.request` | `ticket.assign`, `assignment.set-mode` | `ticket.close`, `operator.set-status` |
|---|---|---|---|
| нет в таблице | `not-identified` | `not-identified` | `not-identified` |
| без роли | разрешено | `not-identified` | `not-identified` |
| супервайзер | разрешено | разрешено | `forbidden-for-role` |
| оператор | разрешено | `forbidden-for-role` | разрешено |

- [x] в таблице теста все 24 строки, ответы совпадают с таблицей выше.

### Шаги 3.9–3.14. Общие правила

- **«Всем»** значит `recipient` равен `{ kind: 'all' }`. **«Только этой сессии»** значит `recipient` равен `{ kind: 'session', sessionId }` с номером сессии, приславшей команду.
- **Один пункт чеклиста — один тест:** `it`, или `it.each`, если у пункта есть таблица. Заголовок пункта — название теста по-английски, как в `it()`. В каждой строке таблицы — данные одного прогона.
- **Подготовка** описана в начале шага и одинакова для всех тестов файла. Её удобно вынести в помощник в `engine-test-kit.ts`.
- **Каждый отказ** приходит только этой сессии, и состояние не меняется: снапшот после отказа равен снапшоту до команды.
- **Тесты команд с тикетами (3.12–3.14) сначала переключают режим в `manual`.** Иначе с шага 3.15 автоназначение начнёт назначать тикеты само, и тесты сломаются.
- **Тикеты создаёт генератор:** тест вызывает `start()` и прокручивает время, пока не появится нужное число тикетов.
- **Для оператора, которому назначают тикет, какая-то сессия отправляет `session.identify` с его `operatorId`,** то есть он реальный. Тогда симуляция (шаг 3.16) его не трогает, и тесты не сломаются, когда она появится.

### Шаг 3.9. Команда `snapshot.request` — `desk-engine.snapshot-request.spec.ts`

- [x] сессия без роли присылает `snapshot.request`:
  - приходит ровно одно событие `snapshot`, только этой сессии;
  - его данные равны `getSnapshot()`.

### Шаг 3.10. Команда `assignment.set-mode` — `desk-engine.assignment-set-mode.spec.ts`

Команду присылает супервайзер.

- [x] смена режима:
  - `assignment.set-mode` с `manual` — ровно одно событие `assignment.mode-changed` с `{ mode: 'manual' }`, всем;
  - `getSnapshot().assignmentMode` равен `manual`;
- [x] тот же режим:
  - `assignment.set-mode` с `auto`, когда режим уже `auto`, — ни событий, ни отказа.

### Шаг 3.11. Генератор тикетов, `start()` и `stop()` — `desk-engine.ticket-generator.spec.ts`

Как работает генератор — `docs/how-it-works.md`, «Генератор тикетов».

Подготовка: `createEngine` создаёт движок с `FakeRandom`, который всегда возвращает 0. Тогда:
- каждый интервал равен минимуму из конфига — 3 000 мс;
- имя, канал и приоритет — первые элементы своих списков.

Время прокручивает `FakeTime.advance`. С шага 3.15 в режиме `auto` появятся ещё и события назначения, поэтому тесты считают только события `ticket.created`.

- [x] без `start()` тикетов нет:
  - время прокручено на 10 000 мс;
  - ни одного `ticket.created`, в снапшоте тикетов нет;
- [x] первый тикет появляется ровно через интервал:
  - `start()`;
  - время прокручено на 2 999 мс — `ticket.created` нет;
  - ещё на 1 мс — ровно одно событие `ticket.created`, всем;
  - у тикета `id` равен `t-1`, `status` — `waiting`, `createdAt` равен текущему времени, `assignedOperatorId`, `assignedAt` и `closedAt` равны `null`;
  - тикет проходит схему `Ticket` из моделей;
  - тот же тикет есть в снапшоте;
- [x] тикеты идут друг за другом:
  - `start()`;
  - время прокручено на 9 000 мс;
  - три события `ticket.created`, у тикетов `id` равны `t-1`, `t-2`, `t-3`;
- [x] случайное число выбирает значения:
  - `FakeRandom` всегда возвращает 0,99;
  - `start()`, время прокручено на 7 950 мс (`3 000 + 0,99 × 5 000`);
  - ровно один `ticket.created`: канал `chat`, приоритет `high`, имя — последнее в `customerNames`;
- [x] повторный `start()` не запускает второй генератор:
  - `start()`, ещё раз `start()`;
  - время прокручено на 3 000 мс — ровно один `ticket.created`;
- [x] после `stop()` тикеты не появляются:
  - `start()`, время прокручено на 3 000 мс — один `ticket.created`;
  - `stop()`, время прокручено на 10 000 мс — новых `ticket.created` нет;
- [x] `start()` после `stop()` запускает генерацию заново:
  - `start()`, `stop()`, ещё раз `start()`;
  - время прокручено на 3 000 мс — ровно один `ticket.created`.
- [x] **`stop() from a listener stops the generator`** (после код-ревью)
  - второй слушатель на первом `ticket.created` вызывает `engine.stop()`;
  - `start()`, время прокручено на 10 000 мс — ровно один `ticket.created`.
- [x] **`a throwing listener does not stop the generator`** (после код-ревью)
  - второй слушатель бросает исключение на `ticket.created` с `t-1`;
  - `start()`, прокрутка на 3 000 мс бросает это исключение (обернуть в `expect(() => ...).toThrow()`);
  - время прокручено ещё на 3 000 мс — появляется `ticket.created` с `t-2`.

### Шаг 3.12. Команда `ticket.assign` — `desk-engine.ticket-assign.spec.ts`

**Подготовка** (в каждом тесте):
1. Движок с `FakeRandom`, который всегда возвращает 0: тикет появляется каждые 3 000 мс.
2. Сессия `s1` отправляет `session.identify` с ролью `supervisor`, затем `assignment.set-mode` с режимом `manual`.
3. Сессия `s2` отправляет `session.identify` с ролью `operator` и `operatorId` `op-1`.
4. `start()`, время прокручено на 3 000 мс — появился тикет `t-1` в `waiting`.
5. Слушатель очищен (`mockClear`): дальше в нём только то, что вызвали команды теста.

Все команды `ticket.assign` присылает `s1`.

- [x] **`an assignment sends two events to all`**
  - `ticket.assign`: `t-1` для `op-1`;
  - слушатель вызван ровно 2 раза, оба раза адресат «всем», по порядку:
    1. `ticket.assigned` — в `data` тикет `t-1` из снапшота;
    2. `operator.status-changed` — в `data` оператор `op-1` из снапшота;
  - у `t-1`: `status` — `in_progress`, `assignedOperatorId` — `op-1`, `assignedAt` — текущее время;
  - у `op-1`: `status` — `busy`, `currentTicketId` — `t-1`, `idleSince` — `null`.

  Сравнение `data` со снапшотом проверяет сразу две вещи: что событие несёт новое состояние и что то же состояние записано в движке.
- [x] **`rejects an unknown $name`** (`it.each`; `$name` — `operator`, `ticket`, `operator and ticket`)

  | `ticketId` | `operatorId` | Отказ |
  |---|---|---|
  | `t-1` | `op-99` | `operator-not-found` |
  | `t-99` | `op-1` | `ticket-not-found` |
  | `t-99` | `op-99` | `operator-not-found` — нарушены оба правила, побеждает то, что выше в таблице отказов |

  В каждой строке:
  - снапшот запомнен;
  - `ticket.assign` с данными строки;
  - ровно один отказ: `command.rejected` только `s1`, причина из строки;
  - снапшот равен запомненному.
- [x] **`rejects if $name`** (`it.each`; `$name` — `the ticket has already been assigned`, `the operator is already busy`, `the ticket is reassigned to the same operator`)

  Перед командой строки:
  - `ticket.assign`: `t-1` для `op-1` — успешно;
  - время прокручено ещё на 3 000 мс — появился `t-2` в `waiting`;
  - снапшот запомнен.

  | `ticketId` | `operatorId` | Отказ |
  |---|---|---|
  | `t-1` | `op-2` | `ticket-not-waiting` |
  | `t-2` | `op-1` | `operator-not-online` |
  | `t-1` | `op-1` | `ticket-not-waiting` — нарушены оба правила, побеждает то, что выше в таблице отказов |

  В каждой строке:
  - `ticket.assign` с данными строки;
  - ровно один отказ: `command.rejected` только `s1`, причина из строки;
  - снапшот равен запомненному.

### Шаг 3.13. Команда `operator.set-status` — `desk-engine.operator-set-status.spec.ts`

**Подготовка** (в каждом тесте):
1. Движок с `FakeRandom`, который всегда возвращает 0.
2. Сессия `s1` отправляет `session.identify` с ролью `supervisor`, затем `assignment.set-mode` с режимом `manual`.
3. Сессия `s2` отправляет `session.identify` с ролью `operator` и `operatorId` `op-1`.
4. Слушатель очищен.

Все команды `operator.set-status` присылает `s2`.

- [x] **`a change to $status sends one event to all`** (`it.each`)

  | `$status` |
  |---|
  | `break` |
  | `offline` |

  В каждой строке:
  - `operator.set-status` с новым статусом (до этого `op-1` в `online`);
  - слушатель вызван ровно 1 раз: `operator.status-changed`, всем, в `data` оператор `op-1` из снапшота;
  - у `op-1`: `status` — новый, `currentTicketId` — `null`, `idleSince` — `null`.
- [x] **`a return to online sets idleSince`**
  - `operator.set-status`: `break`;
  - время прокручено на 1 000 мс, слушатель очищен;
  - `operator.set-status`: `online`;
  - слушатель вызван ровно 1 раз: `operator.status-changed`, всем, в `data` оператор `op-1` из снапшота;
  - у `op-1`: `status` — `online`, `currentTicketId` — `null`, `idleSince` — текущее время.
- [x] **`the same status changes nothing`**
  - `operator.set-status`: `online` (`op-1` уже в `online`);
  - слушатель не вызван: ни события, ни отказа.
- [x] **`rejects a busy operator`**
  - `start()`, время прокручено на 3 000 мс — появился `t-1`;
  - `s1` присылает `ticket.assign`: `t-1` для `op-1` — `op-1` в `busy`;
  - снапшот запомнен;
  - `operator.set-status`: `break`;
  - ровно один отказ: `command.rejected` только `s2`, причина `operator-busy`;
  - снапшот равен запомненному.

### Шаг 3.14. Команда `ticket.close` — `desk-engine.ticket-close.spec.ts`

**Подготовка** (в каждом тесте):
1. Движок с `FakeRandom`, который всегда возвращает 0: тикет появляется каждые 3 000 мс.
2. Сессия `s1` отправляет `session.identify` с ролью `supervisor`, затем `assignment.set-mode` с режимом `manual`.
3. Сессия `s2` отправляет `session.identify` с ролью `operator` и `operatorId` `op-1`, сессия `s3` — то же с `operatorId` `op-2`.
4. `start()`, время прокручено на 3 000 мс — появился `t-1`.
5. `s1` присылает `ticket.assign`: `t-1` для `op-1`.
6. Слушатель очищен.

Команды `ticket.close` присылает `s2` (`op-1`), если в тесте не сказано иное.

- [x] **`a close sends two events to all`**
  - время прокручено на 1 000 мс — чтобы `closedAt` отличался от `assignedAt`;
  - `ticket.close`: `t-1`;
  - слушатель вызван ровно 2 раза, оба раза адресат «всем», по порядку:
    1. `ticket.closed` — в `data` тикет `t-1` из снапшота;
    2. `operator.status-changed` — в `data` оператор `op-1` из снапшота;
  - у `t-1`: `status` — `closed`, `closedAt` — текущее время, `assignedOperatorId` — `op-1`, `assignedAt` — время назначения (3 000 мс после создания движка);
  - у `op-1`: `status` — `online`, `currentTicketId` — `null`, `idleSince` — текущее время.
- [x] **`rejects if $name`** (`it.each`)

  | `$name` | Перед командой | Кто присылает | `ticketId` | Отказ |
  |---|---|---|---|---|
  | `the ticket does not exist` | — | `s2` (`op-1`) | `t-99` | `ticket-not-found` |
  | `the ticket is waiting` | время прокручено на 3 000 мс — появился `t-2` в `waiting` | `s2` (`op-1`) | `t-2` | `ticket-not-in-progress` |
  | `the ticket is already closed` | `s2` закрыл `t-1` | `s2` (`op-1`) | `t-1` | `ticket-not-in-progress` |
  | `the ticket is assigned to another operator` | — | `s3` (`op-2`) | `t-1` | `not-assigned-operator` |

  В каждой строке:
  - действие из столбца «Перед командой», затем снапшот запомнен;
  - `ticket.close` из сессии строки;
  - ровно один отказ: `command.rejected` только этой сессии, причина из строки;
  - снапшот равен запомненному.
- [x] **`keeps no more than closedTicketsLimit closed tickets`**
  - подготовка та же, но конфиг с `closedTicketsLimit: 2`;
  - время прокручено ещё на 9 000 мс — появились `t-2`, `t-3`, `t-4`;
  - `op-1` закрывает `t-1`; `s1` назначает `t-2` для `op-1`, `op-1` закрывает его; так же с `t-3`;
  - в снапшоте тикеты `t-2` и `t-3` в `closed` и `t-4` в `waiting`; `t-1` нет.

### Шаг 3.15. Автоназначение

Тестов два файла: функция выбора проверяется напрямую, вызовы автоназначения — через движок.

#### Функция выбора — `auto-assign.spec.ts`

**Подготовка:** тикеты и операторы создаются прямо в тесте, движок не нужен. Удобно завести два помощника в самом spec-файле: тикет в статусе `waiting` и оператор в статусе `online`, у которых можно переопределить нужные поля.

В каждом тесте функция выбора получает список тикетов и список операторов; проверяется, какую пару она вернула.

- [x] **`returns null when no ticket is waiting`**
  - тикеты: один в `in_progress`, один в `closed`;
  - операторы: один в `online`;
  - результат — `null`.
- [x] **`returns null when no operator is online`**
  - тикеты: один в `waiting`;
  - операторы: по одному в `busy`, `break`, `offline`;
  - результат — `null`.
- [x] **`picks the waiting ticket with the highest priority`**
  - тикеты, все `waiting`, по порядку: `t-1` — `low`, `t-2` — `normal`, `t-3` — `high`;
  - операторы: один в `online`;
  - выбран `t-3`.
- [x] **`picks the oldest ticket among equal priority`**
  - тикеты, все `waiting` и `high`, по порядку: `t-1` — `createdAt` 2 000, `t-2` — `createdAt` 1 000;
  - выбран `t-2`: он старше, хотя в списке второй.
- [x] **`picks the earlier ticket in the list when priority and createdAt are equal`**
  - тикеты, все `waiting`, `high`, `createdAt` 1 000, по порядку: `t-1`, `t-2`;
  - выбран `t-1`.
- [x] **`ignores tickets that are not waiting`**
  - тикеты по порядку: `t-1` — `in_progress`, `high`; `t-2` — `waiting`, `low`;
  - выбран `t-2`.
- [x] **`picks the operator idle the longest`**
  - операторы, все `online`, по порядку: `op-1` — `idleSince` 2 000, `op-2` — `idleSince` 1 000;
  - выбран `op-2`: он свободен дольше, хотя в списке второй.
- [x] **`picks the earlier operator in the list when idleSince is equal`**
  - операторы, все `online`, `idleSince` 1 000, по порядку: `op-1`, `op-2`;
  - выбран `op-1`.
- [x] **`ignores operators that are not online`**
  - операторы по порядку: `op-1` — `busy`, `op-2` — `break`, `op-3` — `online`;
  - выбран `op-3`.

#### Вызовы автоназначения — `desk-engine.auto-assign.spec.ts`

**Подготовка** (в каждом тесте):
1. Конфиг с двумя операторами: `op-1` (Anna) и `op-2` (Boris). Остальное — как в `DEFAULT_ENGINE_CONFIG`.
2. Движок с `FakeRandom`, который всегда возвращает 0: тикет появляется каждые 3 000 мс, у всех тикетов приоритет `low`.
3. Сессия `s1` отправляет `session.identify` с ролью `supervisor`.
4. Сессия `s2` отправляет `session.identify` с ролью `operator` и `operatorId` `op-1`, сессия `s3` — то же с `operatorId` `op-2`.
5. Режим — `auto` (так при создании движка). Тест, которому нужен `manual`, переключает его сам.

У обоих операторов `idleSince` одинаковый — время создания движка, поэтому первым тикет получает `op-1`.

«Назначение» ниже — два события подряд, оба всем: `ticket.assigned` (тикет в `in_progress`, назначен этому оператору) и `operator.status-changed` (оператор в `busy`, `currentTicketId` — этот тикет).

- [x] **`assigns a new ticket in auto mode`**
  - `start()`, время прокручено на 3 000 мс;
  - события по порядку: `ticket.created` для `t-1`, назначение `t-1` для `op-1`.
- [x] **`does not assign in manual mode`**
  - `s1` присылает `assignment.set-mode` с режимом `manual`;
  - `start()`, время прокручено на 3 000 мс;
  - событие одно: `ticket.created` для `t-1`;
  - `t-1` в снапшоте в `waiting`.
- [x] **`switching to auto assigns waiting tickets`**
  - `s1` переключает режим в `manual`;
  - `start()`, время прокручено на 9 000 мс — `t-1`, `t-2`, `t-3` в `waiting`;
  - слушатель очищен;
  - `s1` переключает режим в `auto`;
  - события по порядку: `assignment.mode-changed`, назначение `t-1` для `op-1`, назначение `t-2` для `op-2`;
  - `t-3` в снапшоте в `waiting`: свободных операторов не осталось.
- [x] **`a closed ticket frees the operator for a waiting ticket`**
  - `start()`, время прокручено на 9 000 мс — `t-1` у `op-1`, `t-2` у `op-2`, `t-3` в `waiting`;
  - слушатель очищен;
  - `s2` (`op-1`) присылает `ticket.close` для `t-1`;
  - события по порядку: `ticket.closed` для `t-1`, `operator.status-changed` (`op-1` в `online`), назначение `t-3` для `op-1`.
- [x] **`an operator back online gets a waiting ticket`**
  - `s2` (`op-1`) присылает `operator.set-status` с `break`;
  - `start()`, время прокручено на 6 000 мс — `t-1` у `op-2`, `t-2` в `waiting`: `op-1` на перерыве;
  - слушатель очищен;
  - `s2` присылает `operator.set-status` с `online`;
  - события по порядку: `operator.status-changed` (`op-1` в `online`), назначение `t-2` для `op-1`.

### Шаг 3.16. Симуляция виртуальных операторов

#### `simulation/desk-engine.simulation.spec.ts`

**Подготовка** (одинаковая для всех тестов файла, удобно вынести в помощник с параметрами `breakChance` и режимом):

1. Конфиг: два оператора, `op-1` Anna и `op-2` Boris; `breakChance` задаёт тест: `0` — перерыва не бывает, `1` — перерыв всегда.
2. Интервал тикетов в конфиге — от 4 000 мс (а не 3 000), чтобы закрытие и возвращение оператора не совпадали по времени с созданием тикета: иначе тикет оператору назначило бы автоназначение генератора, и тест не заметил бы пропущенного автоназначения симуляции.
3. `FakeRandom` с числом `0`: тикет каждые 4 000 мс, все длительности минимальные — работа над тикетом 15 000 мс, перерыв 20 000 мс.
4. Сессия `s1` отправляет `session.identify` с ролью `supervisor`. Режим `manual`, если в тесте не сказано `auto`.
5. Операторских сессий нет, поэтому оба оператора виртуальные.
6. `start()`, прокрутить 4 000 мс — появляется `t-1`. В режиме `manual` супервайзер назначает `t-1` оператору `op-1`. Очистить слушатель.

Генератор продолжает создавать тикеты, поэтому события проверяются по имени через `getEvents`, а не все подряд.

**Как читать пункты:** строка «Сделать» — действие, `expect` для неё не пишется. Строка «Проверить» — это `expect`. Текст в скобках только поясняет, что происходит, проверять его не нужно.

- [x] **`a virtual operator closes the ticket after handlingTime`** (`breakChance` 0, режим `manual`)
  - Сделать: прокрутить 14 999 мс.
  - Проверить: `ticket.closed` нет.
  - Сделать: прокрутить 1 мс.
  - Проверить: `ticket.closed` с `t-1`, `closedAt` — текущее время.
  - Проверить: `operator.status-changed` с `op-1`: `online`, `currentTicketId` — `null`, `idleSince` — текущее время.
- [x] **`a virtual operator takes a break after a close`** (`breakChance` 1, режим `manual`)
  - Сделать: прокрутить 15 000 мс.
  - Проверить: `ticket.closed` с `t-1`.
  - Проверить: ровно одно `operator.status-changed`: `op-1`, `break`, `currentTicketId` — `null`, `idleSince` — `null` (через `online` оператор не проходит).
  - Сделать: очистить слушатель, прокрутить 19 999 мс.
  - Проверить: `operator.status-changed` нет.
  - Сделать: прокрутить 1 мс.
  - Проверить: `operator.status-changed` с `op-1`: `online`, `idleSince` — текущее время.
- [x] **`after a close in auto mode the operator gets a waiting ticket`** (`breakChance` 0, режим `auto`)
  - Сделать: прокрутить 4 000 мс (время 8 000; `t-2` назначается `op-2`, оба оператора заняты).
  - Сделать: очистить слушатель.
  - Сделать: прокрутить 11 000 мс (время 19 000; `t-3` и `t-4` ждут; `op-1` закрывает `t-1`; новых тикетов на 19 000 нет).
  - Проверить: `ticket.closed` с `t-1`.
  - Проверить: ровно одно `ticket.assigned`: `t-3`, `assignedOperatorId` — `op-1`.
- [x] **`a return from a break in auto mode gets a waiting ticket`** (`breakChance` 1, режим `auto`)
  - Сделать: прокрутить 4 000 мс (время 8 000; `t-2` назначается `op-2`, оба оператора заняты).
  - Сделать: прокрутить 11 000 мс (время 19 000; `op-1` закрывает `t-1` и уходит на перерыв).
  - Сделать: очистить слушатель.
  - Сделать: прокрутить 20 000 мс (время 39 000; на 23 000 `op-2` закрывает `t-2` и уходит на перерыв; на 39 000 `op-1` возвращается в `online`; новых тикетов на 39 000 нет).
  - Проверить: ровно одно `ticket.assigned`: `t-3`, `assignedOperatorId` — `op-1`.
- [x] **`the simulation does not close the ticket of an operator who became real`** (`breakChance` 0, режим `manual`)
  - Сделать: сессия `s2` подключается и отправляет `session.identify` с ролью `operator` и `operatorId` `op-1`.
  - Сделать: прокрутить 15 000 мс.
  - Проверить: `ticket.closed` нет.
  - Проверить: в снапшоте `t-1` в `in_progress`, `op-1` в `busy`.
- [x] **`the break of an operator who became real does not end by timer`** (`breakChance` 1, режим `manual`)
  - Сделать: прокрутить 15 000 мс (`op-1` уходит на перерыв).
  - Сделать: сессия `s2` подключается и отправляет `session.identify` с ролью `operator` и `operatorId` `op-1`.
  - Сделать: очистить слушатель, прокрутить 20 000 мс.
  - Проверить: `operator.status-changed` нет.
  - Проверить: в снапшоте `op-1` в `break`.
- [x] **`stop() cancels the work timer and start() sets it again`** (`breakChance` 0, режим `manual`)
  - Сделать: `stop()`, прокрутить 60 000 мс.
  - Проверить: `ticket.closed` нет.
  - Сделать: `start()`, прокрутить 14 999 мс.
  - Проверить: `ticket.closed` нет.
  - Сделать: прокрутить 1 мс.
  - Проверить: `ticket.closed` с `t-1`.
- [x] **`stop() cancels the return timer and start() sets it again`** (`breakChance` 1, режим `manual`)
  - Сделать: прокрутить 15 000 мс (`op-1` уходит на перерыв).
  - Сделать: очистить слушатель, `stop()`, прокрутить 60 000 мс.
  - Проверить: `operator.status-changed` нет.
  - Сделать: `start()`, прокрутить 20 000 мс.
  - Проверить: `operator.status-changed` с `op-1`: `online`.

Возвращение виртуального оператора из `offline` проверяется в шаге 3.17: в `offline` виртуальный оператор попадает только после грейс-периода.

### Шаг 3.17. Грейс-период

**Как читать пункты:** строка «Сделать» — действие, `expect` для неё не пишется. Строка «Проверить» — это `expect`. Текст в скобках только поясняет, что происходит, проверять его не нужно.

#### `sessions/grace-period.spec.ts` — класс `GracePeriod`

**Подготовка** (одинаковая для всех тестов файла):

- `FakeTime`; колбэк `onExpire` — `vi.fn()`.
- `new GracePeriod(time, 30000, onExpire)`.
- `start()`, если в тесте не сказано иначе.

- [x] **`calls onExpire after disconnectGraceMs`**
  - Сделать: `begin('op-1')`, прокрутить 29 999 мс.
  - Проверить: `onExpire` не вызван.
  - Сделать: прокрутить 1 мс.
  - Проверить: `onExpire` вызван один раз, с `'op-1'`.
- [x] **`isRunning is true only while the grace period runs`**
  - Проверить: `isRunning('op-1')` — `false`.
  - Сделать: `begin('op-1')`.
  - Проверить: `isRunning('op-1')` — `true`.
  - Сделать: прокрутить 30 000 мс.
  - Проверить: `isRunning('op-1')` — `false`.
- [x] **`cancel stops the grace period`**
  - Сделать: `begin('op-1')`, `cancel('op-1')`, прокрутить 60 000 мс.
  - Проверить: `onExpire` не вызван.
  - Проверить: `isRunning('op-1')` — `false`.
- [x] **`a second begin does not restart the timer`**
  - Сделать: `begin('op-1')`, прокрутить 10 000 мс, снова `begin('op-1')`, прокрутить 20 000 мс.
  - Проверить: `onExpire` вызван один раз (через 30 000 мс от первого `begin`).
- [x] **`begin before start does nothing`** (без `start()` в подготовке)
  - Сделать: `begin('op-1')`, прокрутить 60 000 мс.
  - Проверить: `onExpire` не вызван.
  - Проверить: `isRunning('op-1')` — `false`.
- [x] **`stop cancels all grace periods`**
  - Сделать: `begin('op-1')`, `begin('op-2')`, `stop()`, прокрутить 60 000 мс.
  - Проверить: `onExpire` не вызван.
  - Проверить: `isRunning('op-1')` и `isRunning('op-2')` — `false`.

#### `sessions/desk-engine.grace-period.spec.ts` — грейс-период в движке

**Подготовка** (удобно вынести в помощник с параметрами: режим, назначать ли `t-1`, `disconnectGraceMs`):

1. Конфиг: два оператора, `op-1` Anna и `op-2` Boris; `breakChance` 0; интервал тикетов от 4 000 мс; `disconnectGraceMs` — 30 000 мс, если в тесте не сказано иначе.
2. `FakeRandom` с числом `0`: тикет каждые 4 000 мс, работа над тикетом 15 000 мс, перерыв 20 000 мс.
3. Сессия `s1` отправляет `session.identify` с ролью `supervisor`. Режим `manual`, если в тесте не сказано `auto`.
4. Сессия `s2` подключается и отправляет `session.identify` с ролью `operator` и `operatorId` `op-1`: `op-1` реальный, `op-2` виртуальный.
5. `start()`, прокрутить 4 000 мс — появляется `t-1`.
   (Время в комментариях тестов считается от создания движка; часы `FakeTime` при этом показывают на 5 000 больше, см. `CREATED_AT` в `testing-kit/engine-test-kit.ts`.)
6. Если в тесте сказано «с назначением»: супервайзер назначает `t-1` оператору `op-1`.
7. Очистить слушатель.

Генератор продолжает создавать тикеты, поэтому события проверяются по имени через `getEvents`.

- [x] **`after the grace period the ticket returns to the queue and the operator goes offline`** (`manual`, с назначением)
  - Сделать: `disconnect('s2')`, прокрутить 29 999 мс.
  - Проверить: `ticket.requeued` нет.
  - Проверить: `operator.status-changed` нет.
  - Сделать: прокрутить 1 мс.
  - Проверить: `ticket.requeued` с `t-1`: `waiting`, `assignedOperatorId` — `null`, `assignedAt` — `null`, `createdAt` — `CREATED_AT + 4000` (9 000: часы `FakeTime` начинают с `CREATED_AT` = 5 000).
  - Проверить: `operator.status-changed` с `op-1`: `offline`, `currentTicketId` — `null`, `idleSince` — `null`.
- [x] **`an operator who returns within the grace period keeps the ticket`** (`manual`, с назначением)
  - Сделать: `disconnect('s2')`, прокрутить 29 999 мс.
  - Сделать: сессия `s3` подключается и отправляет `session.identify` с ролью `operator` и `operatorId` `op-1`.
  - Сделать: прокрутить 60 000 мс.
  - Проверить: `ticket.requeued` нет.
  - Проверить: `operator.status-changed` нет.
  - Проверить: в снапшоте `t-1` в `in_progress`, `op-1` в `busy`.
- [x] **`a second session keeps the operator real`** (`manual`, с назначением)
  - Сделать: сессия `s3` подключается и отправляет `session.identify` с ролью `operator` и `operatorId` `op-1`.
  - Сделать: `disconnect('s2')`, прокрутить 60 000 мс.
  - Проверить: `ticket.requeued` нет.
  - Проверить: в снапшоте `op-1` в `busy`.
- [x] **`a return within the grace period cancels it`** (`manual`, с назначением)
  - Сделать: `disconnect('s2')`, прокрутить 20 000 мс.
  - Сделать: сессия `s3` подключается и отправляет `session.identify` с ролью `operator` и `operatorId` `op-1`, затем `disconnect('s3')` (начинается новый грейс-период, на 30 000 мс).
  - Сделать: прокрутить 29 999 мс.
  - Проверить: `ticket.requeued` нет (если старый грейс-период не отменён, он истечёт через 10 000 мс).
  - Сделать: прокрутить 1 мс.
  - Проверить: `ticket.requeued` с `t-1`.
- [x] **`the grace period starts when the last session closes`** (`manual`, с назначением)
  - Сделать: сессия `s3` подключается и отправляет `session.identify` с ролью `operator` и `operatorId` `op-1`.
  - Сделать: `disconnect('s2')`, прокрутить 20 000 мс.
  - Сделать: `disconnect('s3')`, прокрутить 29 999 мс.
  - Проверить: `ticket.requeued` нет (если грейс-период начался уже при закрытии `s2`, он истечёт через 10 000 мс).
  - Сделать: прокрутить 1 мс.
  - Проверить: `ticket.requeued` с `t-1`.
- [x] **`re-identifying as a supervisor starts the grace period`** (`manual`, с назначением)
  - Сделать: `s2` отправляет `session.identify` с ролью `supervisor`, прокрутить 30 000 мс.
  - Проверить: `ticket.requeued` с `t-1`.
  - Проверить: `operator.status-changed` с `op-1`: `offline`.
- [x] **`re-identifying as another operator starts the grace period`** (`manual`, с назначением)
  - Сделать: `s2` отправляет `session.identify` с ролью `operator` и `operatorId` `op-2`, прокрутить 30 000 мс.
  - Проверить: `ticket.requeued` с `t-1`.
  - Проверить: `operator.status-changed` с `op-1`: `offline`.
- [x] **`a supervisor disconnect starts no grace period`** (`manual`, с назначением)
  - Сделать: `disconnect('s1')`, прокрутить 60 000 мс.
  - Проверить: `ticket.requeued` нет.
  - Проверить: в снапшоте `op-1` в `busy`.
- [x] **`an online operator goes offline after the grace period and the simulation returns them`** (`manual`, без назначения)
  - Сделать: `disconnect('s2')`, прокрутить 30 000 мс.
  - Проверить: `ticket.requeued` нет.
  - Проверить: `operator.status-changed` с `op-1`: `offline`.
  - Сделать: очистить слушатель, прокрутить 19 999 мс.
  - Проверить: `operator.status-changed` нет.
  - Сделать: прокрутить 1 мс.
  - Проверить: `operator.status-changed` с `op-1`: `online`.
- [x] **`an operator who was already offline sends no event and the simulation returns them`** (`manual`, без назначения)
  - Сделать: `s2` отправляет `operator.set-status` со статусом `offline`.
  - Сделать: очистить слушатель, `disconnect('s2')`, прокрутить 30 000 мс.
  - Проверить: `operator.status-changed` нет (оператор уже был `offline`).
  - Сделать: прокрутить 20 000 мс.
  - Проверить: `operator.status-changed` с `op-1`: `online` (таймер поставил `syncOperator`).
- [x] **`the requeued ticket is auto-assigned`** (`auto`, `disconnectGraceMs` 2 000)
  - (После подготовки `t-1` уже у `op-1`: в режиме `auto` подготовка его не назначает, его назначило автоназначение.)
  - Сделать: `disconnect('s2')`, прокрутить 2 000 мс.
  - Проверить: `ticket.assigned` с `t-1`, `assignedOperatorId` — `op-2`.
- [x] **`the simulation does not touch an operator during the grace period`** (`manual`, без назначения)
  - Сделать: супервайзер назначает `t-1` оператору `op-2` (`op-2` виртуальный, симуляция ставит таймер работы на 19 000).
  - Сделать: сессия `s3` подключается и отправляет `session.identify` с ролью `operator` и `operatorId` `op-2`, затем `disconnect('s3')` (грейс-период до 34 000).
  - Сделать: прокрутить 15 000 мс (время 19 000).
  - Проверить: `ticket.closed` нет.
  - Сделать: прокрутить 15 000 мс (время 34 000).
  - Проверить: `ticket.requeued` с `t-1`.
- [x] **`stop() cancels the grace period`** (`manual`, с назначением)
  - Сделать: `disconnect('s2')`, `stop()`, прокрутить 60 000 мс.
  - Проверить: `ticket.requeued` нет.
  - Проверить: `operator.status-changed` нет.

#### Доработка после код-ревью

Файл `sessions/desk-engine.grace-period.spec.ts`, та же подготовка.

- [x] **`an operator in the grace period gets no ticket from auto-assign`** (`manual`, без назначения)
  - Сделать: `disconnect('s2')`.
  - Сделать: супервайзер переключает режим в `auto`.
  - Проверить: `ticket.assigned` с `t-1`, `assignedOperatorId` — `op-2` (без доработки получил бы `op-1`: `idleSince` у обоих равны, `op-1` первый в списке).
- [x] **`an operator who returns within the grace period gets a waiting ticket`** (`manual`, без назначения)
  - Сделать: `disconnect('s2')` (грейс-период `op-1` до 34 000).
  - Сделать: супервайзер назначает `t-1` оператору `op-2`.
  - Сделать: супервайзер переключает режим в `auto`.
  - Сделать: очистить слушатель (иначе в нём останется `ticket.assigned` от ручного назначения `t-1`).
  - Сделать: прокрутить 4 000 мс (время 8 000; появляется `t-2` и остаётся в очереди: `op-2` занят, `op-1` в грейс-периоде).
  - Проверить: `ticket.assigned` нет.
  - Сделать: сессия `s3` подключается и отправляет `session.identify` с ролью `operator` и `operatorId` `op-1`.
  - Проверить: `ticket.assigned` с `t-2`, `assignedOperatorId` — `op-1`.
