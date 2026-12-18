# Тесты LiveDesk, этап 7: чеклисты веб-приложения (`apps/web` + `libs/ui`)

Часть `docs/testing.md`, вынесенная в отдельный файл. Общие правила тестов — `docs/testing.md`, раздел 1. План этапа — `docs/plans/v1-stage-7.md`.

Источник случаев — `docs/how-it-works.md`, раздел 7.

Чеклисты идут в порядке шагов плана. У каждого шага указан spec-файл. Пути — как в плане: в шагах про `libs/ui` от `libs/ui/src`, в шагах про приложение от `apps/web/src`.

**Как тестируются компоненты.** Тест создаёт компонент через `TestBed.createComponent`, задаёт входы через `fixture.componentRef.setInput(...)` и ждёт перерисовки (`await fixture.whenStable()`). Проверяется только то, что видит юзер: текст (`host.textContent`), атрибуты, выключенные кнопки. `output` компонента тест слушает подпиской (`fixture.componentInstance.<output>.subscribe(...)`). Приложение работает без zone.js, поэтому после каждого изменения — нового входа, нажатия, экшена — нужен `await fixture.whenStable()`.

**Как тестируются экраны.** Экраны берут данные из настоящего store очереди (`provideStore()`, `provideState(queueFeature)`). Тест кладёт данные в store теми же экшенами, что и effects: снапшот (`SocketActions.snapshotReceived`) и смену соединения (`ConnectionActions.stateChanged`). Экшены экрана тест ловит шпионом на `store.dispatch`: `vi.spyOn` не мешает экшену дойти до reducer. Сервис сессии и источник времени подменяются объектами с сигналами.

**Тестовые данные** — `makeTicket`, `makeOperator`, `makeSnapshot` из `@livedesk/models/testing` (шаг 7.8).

---

### Шаг 7.4. Сервис сессии — `app/session/session.service.spec.ts`

**Подготовка.**

**Идея.** Сервис читает localStorage, когда создаётся. Поэтому тест сначала кладёт запись в localStorage, а потом создаёт сервис. Перед каждым тестом localStorage очищается, чтобы тесты не видели записи друг друга. Ключ сервис не экспортирует, тест пишет его строкой.

- Очистка перед каждым тестом (`beforeEach(() => localStorage.clear())`).
- Константа ключа (`const KEY = 'livedesk.session'`).
- Константа роли (`const OPERATOR_ROLE: SessionRole = { role: 'operator', operatorId: 'op-1' }`).
- Создание сервиса — в каждом тесте, после записи в localStorage (`const service = TestBed.inject(SessionService)`).

- [x] **`starts without a role when nothing is stored`**
  - Сервис создаётся (`TestBed.inject(SessionService)`).
  - Проверить: роли нет (`service.role()` — `toBeNull()`).
- [x] **`signIn sets the role and stores it`**
  - Сервис создаётся, юзер входит оператором (`service.signIn(OPERATOR_ROLE)`).
  - Проверить: роль в сигнале (`service.role()` — `toEqual(OPERATOR_ROLE)`).
  - Проверить: роль в localStorage (`localStorage.getItem(KEY)` — `toBe(JSON.stringify(OPERATOR_ROLE))`).
- [x] **`a stored role is restored on start`**
  - В localStorage уже есть роль, как после прошлого входа (`localStorage.setItem(KEY, JSON.stringify(OPERATOR_ROLE))`).
  - Сервис создаётся (`TestBed.inject(SessionService)`).
  - Проверить: роль восстановлена (`service.role()` — `toEqual(OPERATOR_ROLE)`).
- [x] **`a broken record is removed`** — таблица из 2 строк (`it.each`):
  - строки (имя и запись в localStorage):
    - `{ name: 'not JSON', stored: '{oops' }`
    - `{ name: 'wrong shape', stored: JSON.stringify({ role: 'operator' }) }` — роль оператора без `operatorId`, всё остальное как у правильной
  - Название теста — `'$name: the record is removed'`.
  - В localStorage лежит запись строки (`localStorage.setItem(KEY, stored)`), сервис создаётся.
  - Проверить: роли нет (`service.role()` — `toBeNull()`).
  - Проверить: запись удалена (`localStorage.getItem(KEY)` — `toBeNull()`).

### Шаг 7.5. Источник «текущее время» — `app/time/now.service.spec.ts`

**Подготовка.**

**Идея.** Сервис берёт часы и таймеры из `ENGINE_PORTS`. Тест подставляет туда `FakeTime` и двигает время сам. Часы сдвигаются на 5 секунд ещё до создания сервиса: так видно, что начальное значение взято из часов, а не равно нулю.

- **Функция `prepare()`**, вызывается в начале каждого теста.
1. Тестовые часы, сдвинутые на 5 секунд (`const time = new FakeTime()`, `time.advance(5_000)`).
2. Провайдер портов в `TestBed`: часы и таймеры — `time` (`TestBed.configureTestingModule({ providers: [{ provide: ENGINE_PORTS, useValue: { clock: time, random: new FakeRandom(), scheduler: time } }] })`).
3. Сервис (`const service = TestBed.inject(NowService)`).
4. Возвращает `{ time, service }`.

- [x] **`starts with the current time`**
  - Проверить: «сейчас» — время часов (`service.now()` — `5_000`).
- [x] **`ticks once a second`**
  - Проходит почти секунда (`time.advance(999)`).
  - Проверить: время ещё старое (`service.now()` — `5_000`).
  - Проходит последняя миллисекунда (`time.advance(1)`).
  - Проверить: время обновилось (`service.now()` — `6_000`).
- [x] **`keeps ticking`**
  - Проходят три секунды (`time.advance(3_000)`).
  - Проверить: время обновлялось каждую секунду (`service.now()` — `8_000`). Если следующий тик не ставится, здесь будет `6_000`.
- [x] **`stops when destroyed`**
  - Проходит секунда, сервис успевает тикнуть (`time.advance(1_000)`).
  - Окружение уничтожается, вместе с ним сервис (`TestBed.resetTestingModule()`).
  - Проходят пять секунд (`time.advance(5_000)`).
  - Проверить: время осталось таким, каким было при последнем тике (`service.now()` — `6_000`). Тик нужен до уничтожения: если `tick` не сохраняет новый таймер в `timerId`, отменится уже сработавший таймер из конструктора, и здесь будет `11_000`.

### Шаг 7.7. Guard — `app/session/session.guard.spec.ts`

**Подготовка.**

**Идея.** Guard — функция, которой нужен контекст внедрения: она берёт сервис сессии и роутер через `inject`. Тест подставляет сервис сессии с готовым сигналом роли и вызывает guard внутри `TestBed.runInInjectionContext`. Маршрут guard не читает, поэтому ему передаются пустые объекты.

- **Функция `prepare(role: SessionRole | null)`**, вызывается в начале каждого теста.
1. Провайдеры в `TestBed`: роутер и сервис сессии с этой ролью (`providers: [provideRouter([]), { provide: SessionService, useValue: { role: signal(role) } }]`).
2. Результат guard (`const result = TestBed.runInInjectionContext(() => sessionGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot))`).
3. Роутер (`const router = TestBed.inject(Router)`).
4. Возвращает `{ result, router }`.

- [x] **`lets a signed-in user through`**
  - Юзер вошёл супервайзером (`prepare({ role: 'supervisor' })`).
  - Проверить: guard пропускает (`result` — `toBe(true)`).
- [x] **`sends a user without a role to login`**
  - Роли нет (`prepare(null)`).
  - Проверить: guard ведёт на экран входа (`result` — экземпляр `UrlTree`, `router.serializeUrl(result as UrlTree)` — `'/login'`).

### Шаг 7.9. Индикатор соединения — `lib/connection-indicator/connection-indicator.spec.ts`

**Подготовка.**

**Идея.** Компонент получает состояние входом и показывает лампу и подпись. Тест задаёт состояние и читает текст и атрибут лампы.

- **Функция `prepare(state: ConnectionState)`**, асинхронная, вызывается в начале каждого теста.
1. Компонент (`const fixture = TestBed.createComponent(ConnectionIndicator)`).
2. Вход состояния (`fixture.componentRef.setInput('state', state)`), ожидание перерисовки (`await fixture.whenStable()`).
3. Элемент компонента (`const host = fixture.nativeElement as HTMLElement`).
4. Лампа (`const lamp = () => host.querySelector('.lamp')`).
5. Возвращает `{ fixture, host, lamp }`.

- [x] **`each state shows its label and lamp`** — таблица из 3 строк (`it.each`):
  - строки (состояние и подпись):
    - `{ state: 'connected', label: 'Connected' }`
    - `{ state: 'reconnecting', label: 'Reconnecting…' }`
    - `{ state: 'offline', label: 'Offline' }`
  - Название теста — `'$state shows $label'`.
  - Компонент показывает состояние строки (`await prepare(state)`).
  - Проверить: подпись (`host.textContent` — `toContain(label)`).
  - Проверить: цвет лампы задан состоянием (`lamp()?.getAttribute('data-state')` — `state`).
- [x] **`follows state changes`**
  - Компонент показывает `connected` (`await prepare('connected')`).
  - Состояние меняется на `offline` (`fixture.componentRef.setInput('state', 'offline')`, `await fixture.whenStable()`).
  - Проверить: подпись сменилась (`host.textContent` — `toContain('Offline')`).
- [x] **`is announced to screen readers`**
  - Компонент показывает любое состояние (`await prepare('connected')`).
  - Проверить: у элемента роль `status` (`host.getAttribute('role')` — `'status'`).

### Шаг 7.10. Бейджи — `lib/priority-badge/priority-badge.spec.ts`, `lib/status-badge/status-badge.spec.ts`

**Подготовка.** Как в шаге 7.9: компонент, вход (`'priority'` или `'status'`), `await fixture.whenStable()`, элемент компонента `host`.

#### `priority-badge.spec.ts`

- [x] **`each priority shows its label`** — таблица из 3 строк (`it.each`):
  - строки: `{ priority: 'high', label: 'High' }`, `{ priority: 'normal', label: 'Normal' }`, `{ priority: 'low', label: 'Low' }`
  - Название теста — `'$priority shows $label'`.
  - Проверить: текст (`host.textContent?.trim()` — `label`).
  - Проверить: цвет задан приоритетом (`host.getAttribute('data-priority')` — `priority`).

#### `status-badge.spec.ts`

- [x] **`each status shows its label`** — таблица из 4 строк (`it.each`):
  - строки: `{ status: 'online', label: 'Online' }`, `{ status: 'busy', label: 'Busy' }`, `{ status: 'break', label: 'On break' }`, `{ status: 'offline', label: 'Offline' }`
  - Название теста — `'$status shows $label'`.
  - Проверить: текст (`host.textContent?.trim()` — `label`).
  - Проверить: цвет задан статусом (`host.getAttribute('data-status')` — `status`).

### Шаг 7.11. Формат длительности — `lib/format-duration.spec.ts`

**Подготовка.** Не нужна: функция чистая.

- [x] **`formats milliseconds as a clock`** — таблица из 7 строк (`it.each`):
  - строки (миллисекунды и текст):
    - `{ ms: 0, text: '0:00' }`
    - `{ ms: 59_999, text: '0:59' }` — неполная секунда отбрасывается
    - `{ ms: 60_000, text: '1:00' }`
    - `{ ms: 605_000, text: '10:05' }` — секунды двумя цифрами
    - `{ ms: 3_600_000, text: '1:00:00' }` — с часа появляются часы
    - `{ ms: 3_725_000, text: '1:02:05' }` — при часах минуты двумя цифрами
    - `{ ms: -5_000, text: '0:00' }` — отрицательное время
  - Название теста — `'$ms ms is $text'`.
  - Проверить: текст (`formatDuration(ms)` — `text`).

### Шаг 7.12. Карточка тикета — `lib/ticket-card/ticket-card.spec.ts`

**Подготовка.**

**Идея.** Карточка получает тикет, время и признак просрочки входами. Тест задаёт их и проверяет текст, запал и подсветку. Порог SLA для `normal` — 60 секунд (`SLA_THRESHOLD_MS`), поэтому 30 секунд — ровно половина запала, а 45 секунд — граница жёлтого цвета. Место для действий проверяется отдельным тестовым компонентом-обёрткой: только так в карточку можно что-то вложить.

- **Функция `prepare(ticket: Ticket, elapsedMs: number, overdue = false)`**, асинхронная, вызывается в начале каждого теста.
1. Компонент (`const fixture = TestBed.createComponent(TicketCard)`).
2. Входы (`setInput('ticket', ticket)`, `setInput('elapsedMs', elapsedMs)`, `setInput('overdue', overdue)`), ожидание перерисовки (`await fixture.whenStable()`).
3. Элемент компонента (`const host = fixture.nativeElement as HTMLElement`).
4. Запал (`const fuse = () => host.querySelector<HTMLElement>('.fuse')`).
5. Возвращает `{ host, fuse }`.

- **Тестовый компонент `Host`** — вне `prepare`: карточка с вложенной кнопкой.
```ts
@Component({
  imports: [TicketCard],
  template: `<ld-ticket-card [ticket]="ticket" [elapsedMs]="0"><button>Act</button></ld-ticket-card>`,
})
class Host {
  ticket = makeTicket({ id: 't-1' });
}
```

- [x] **`shows the customer, channel, priority and waiting time`**
  - Ожидающий тикет: клиент «Ada», звонок, высокий приоритет; ждёт 65 секунд (`await prepare(makeTicket({ id: 't-1', customerName: 'Ada', channel: 'call', priority: 'high' }), 65_000)`).
  - Проверить: всё на карточке (`host.textContent` содержит `'Ada'`, `'Call'`, `'High'`, `'Waiting 1:05'`).
- [x] **`a ticket in progress shows time in work and no fuse`**
  - Тикет в работе 30 секунд (`await prepare(makeTicket({ id: 't-1', status: 'in_progress' }), 30_000)`).
  - Проверить: подпись времени (`host.textContent` — `toContain('In progress 0:30')`).
  - Проверить: запала нет (`fuse()` — `toBeNull()`).
- [x] **`the fuse shows the share of the SLA threshold`**
  - Тикет с приоритетом `normal` ждёт 30 секунд (`await prepare(makeTicket({ id: 't-1', priority: 'normal' }), 30_000)`).
  - Проверить: запал на половине (`fuse()?.style.getPropertyValue('--fuse')` — `'0.5'`).
- [x] **`the fuse turns yellow from 75%`** — таблица из 2 строк (`it.each`):
  - строки: `{ elapsedMs: 44_999, warn: false }`, `{ elapsedMs: 45_000, warn: true }`
  - Название теста — `'$elapsedMs ms: warn is $warn'`.
  - Тикет с приоритетом `normal` ждёт время строки (`await prepare(makeTicket({ id: 't-1', priority: 'normal' }), elapsedMs)`).
  - Проверить: цвет запала (`fuse()?.classList.contains('warn')` — `warn`).
- [x] **`the fuse stops at full`**
  - Тикет с приоритетом `normal` ждёт вдвое дольше порога (`await prepare(makeTicket({ id: 't-1', priority: 'normal' }), 120_000)`).
  - Проверить: запал полный, не больше (`fuse()?.style.getPropertyValue('--fuse')` — `'1'`).
- [x] **`an overdue ticket is highlighted`**
  - Просроченный тикет (`await prepare(makeTicket({ id: 't-1' }), 0, true)`).
  - Проверить: карточка подсвечена (`host.querySelector('.card')?.classList.contains('overdue')` — `true`).
- [x] **`a ticket on time is not highlighted`**
  - Тикет без просрочки (`await prepare(makeTicket({ id: 't-1' }), 0, false)`).
  - Проверить: подсветки нет (`host.querySelector('.card')?.classList.contains('overdue')` — `false`).
- [x] **`actions go inside the card`**
  - Обёртка с кнопкой создаётся (`const fixture = TestBed.createComponent(Host)`, `await fixture.whenStable()`).
  - Проверить: кнопка в месте для действий (`fixture.nativeElement.querySelector('.actions button')?.textContent` — `'Act'`).

### Шаг 7.13. Строка оператора — `lib/operator-row/operator-row.spec.ts`

**Подготовка.** Функция `prepare(operator: Operator, ticket: Ticket | null)`, асинхронная: компонент, входы `operator` и `ticket`, `await fixture.whenStable()`, возвращает `host`.

- [x] **`shows the name, status and current ticket`**
  - Занятый оператор «Bob» с тикетом клиента «Ada» (`await prepare(makeOperator({ id: 'op-1', name: 'Bob', status: 'busy' }), makeTicket({ id: 't-1', customerName: 'Ada' }))`).
  - Проверить: всё в строке (`host.textContent` содержит `'Bob'`, `'Busy'`, `'Ada'`).
- [x] **`without a ticket shows a dash`**
  - Свободный оператор без тикета (`await prepare(makeOperator({ id: 'op-1' }), null)`).
  - Проверить: вместо тикета прочерк (`host.textContent` — `toContain('—')`).

### Шаг 7.14. Переключатель статуса — `lib/status-switch/status-switch.spec.ts`

**Подготовка.**

**Идея.** Тест задаёт статус и признак «выключен», нажимает кнопки и собирает то, что компонент отправил в `statusChange`. Кнопки ищутся по тексту.

- **Функция `prepare(status: OperatorStatus, disabled = false)`**, асинхронная, вызывается в начале каждого теста.
1. Компонент (`const fixture = TestBed.createComponent(StatusSwitch)`).
2. Входы (`setInput('status', status)`, `setInput('disabled', disabled)`), ожидание перерисовки (`await fixture.whenStable()`).
3. Элемент компонента (`const host = fixture.nativeElement as HTMLElement`).
4. Массив отправленных статусов (`const emitted: SettableStatus[] = []`), подписка (`fixture.componentInstance.statusChange.subscribe((status) => emitted.push(status))`).
5. Все кнопки (`const buttons = () => [...host.querySelectorAll('button')]`).
6. Кнопка по тексту; если такой нет — ошибка, чтобы тест не прошёл молча (`` const button = (label: string) => { const found = buttons().find((b) => b.textContent?.trim() === label); if (!found) throw new Error(`No button "${label}"`); return found; } ``).
7. Возвращает `{ host, emitted, button, buttons }`.

- [x] **`the current status is pressed`**
  - Оператор на перерыве (`await prepare('break')`).
  - Проверить: нажата кнопка перерыва (`button('On break').getAttribute('aria-pressed')` — `'true'`).
  - Проверить: остальные не нажаты (`button('Online').getAttribute('aria-pressed')` — `'false'`).
- [x] **`choosing another status emits it`**
  - Оператор свободен, нажимает «On break» (`await prepare('online')`, `button('On break').click()`).
  - Проверить: отправлен перерыв (`emitted` — `toEqual(['break'])`).
- [x] **`choosing the current status emits nothing`**
  - Оператор свободен, нажимает «Online» (`await prepare('online')`, `button('Online').click()`).
  - Проверить: ничего не отправлено (`emitted` — `toEqual([])`).
- [x] **`a busy operator can't change status`**
  - Оператор занят (`await prepare('busy')`).
  - Проверить: все кнопки выключены (`buttons().every((b) => b.disabled)` — `true`).
  - Проверить: подсказка видна (`host.textContent` — `toContain('Close your ticket to change status.')`).
- [x] **`a disabled switch can't be used`**
  - Оператор свободен, соединения нет (`await prepare('online', true)`).
  - Проверить: все кнопки выключены (`buttons().every((b) => b.disabled)` — `true`).
  - Проверить: подсказки про тикет нет — дело не в тикете (`host.textContent` — `not.toContain('Close your ticket')`).

### Шаг 7.15. Переключатель режима — `lib/mode-switch/mode-switch.spec.ts`

**Подготовка.** Как в шаге 7.14: функция `prepare(mode: AssignmentMode, disabled = false)`, массив `emitted: AssignmentMode[]` с подпиской на `modeChange`, помощники `button` и `buttons`.

- [x] **`the current mode is pressed`**
  - Режим `auto` (`await prepare('auto')`).
  - Проверить: нажата «Auto» (`button('Auto').getAttribute('aria-pressed')` — `'true'`), «Manual» — нет (`'false'`).
- [x] **`choosing the other mode emits it`**
  - Режим `auto`, нажатие «Manual» (`await prepare('auto')`, `button('Manual').click()`).
  - Проверить: отправлен ручной режим (`emitted` — `toEqual(['manual'])`).
- [x] **`choosing the current mode emits nothing`**
  - Режим `auto`, нажатие «Auto» (`button('Auto').click()`).
  - Проверить: ничего не отправлено (`emitted` — `toEqual([])`).
- [x] **`a disabled switch can't be used`**
  - Соединения нет (`await prepare('auto', true)`).
  - Проверить: обе кнопки выключены (`buttons().every((b) => b.disabled)` — `true`).

### Шаг 7.16. Меню назначения — `lib/assign-menu/assign-menu.spec.ts`

**Подготовка.**

**Идея.** Меню CDK открывается не внутри компонента, а в отдельном слое в конце `document.body`. Поэтому пункты меню тест ищет во всём документе по роли `menuitem`. Тест открывает меню нажатием на кнопку «Assign», выбирает пункт и смотрит, что отправил `assign`.

- Константы операторов — вне `prepare` (`const ANN = makeOperator({ id: 'op-1', name: 'Ann', status: 'online' })`, `const BOB = makeOperator({ id: 'op-2', name: 'Bob', status: 'busy' })`, `const CID = makeOperator({ id: 'op-3', name: 'Cid', status: 'break' })`, `const DAN = makeOperator({ id: 'op-4', name: 'Dan', status: 'offline' })`).

- **Функция `prepare(operators: Operator[], disabled = false)`**, асинхронная, вызывается в начале каждого теста.
1. Компонент (`const fixture = TestBed.createComponent(AssignMenu)`).
2. Входы (`setInput('operators', operators)`, `setInput('disabled', disabled)`), ожидание перерисовки (`await fixture.whenStable()`).
3. Массив отправленных id (`const emitted: string[] = []`), подписка (`fixture.componentInstance.assign.subscribe((id) => emitted.push(id))`).
4. Кнопка «Assign»; если её нет — ошибка (`const trigger = (fixture.nativeElement as HTMLElement).querySelector('button')`, `if (!trigger) throw new Error('No Assign button')`).
5. Открытие меню (`const openMenu = async () => { trigger.click(); await fixture.whenStable(); }`).
6. Пункты меню во всём документе (`const menuItems = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]`).
7. Возвращает `{ emitted, trigger, openMenu, menuItems }`.

- [x] **`lists only online operators`**
  - Операторы во всех четырёх статусах, меню открывается (`await prepare([ANN, BOB, CID, DAN])`, `await openMenu()`).
  - Проверить: в меню только свободная «Ann» (`menuItems().map((item) => item.textContent?.trim())` — `toEqual(['Ann'])`).
- [x] **`choosing an operator emits its id`**
  - Меню открывается, выбирается «Ann» (`await prepare([ANN, BOB])`, `await openMenu()`, `menuItems()[0].click()`).
  - Проверить: отправлен id «Ann» (`emitted` — `toEqual(['op-1'])`).
- [x] **`without free operators the menu says so`**
  - Свободных нет, меню открывается (`await prepare([BOB, CID])`, `await openMenu()`).
  - Проверить: пунктов нет (`menuItems()` — `toHaveLength(0)`).
  - Проверить: подпись видна (`document.body.textContent` — `toContain('No free operators')`).
- [x] **`a disabled menu can't be opened`**
  - Соединения нет (`await prepare([ANN], true)`).
  - Проверить: кнопка выключена (`trigger.disabled` — `true`).

### Шаг 7.17. Плашка отказа — `app/notifications/rejection-message.spec.ts`, `app/notifications/rejection-banner.spec.ts`

#### `rejection-message.spec.ts`

**Подготовка.** Не нужна: функция чистая.

- [x] **`returns the text for the reason`**
  - Отказ «оператор занят» (`rejectionMessage({ command: 'operator.set-status', reason: 'operator-busy' })`).
  - Проверить: текст этой причины (`'Close your current ticket first.'`).

Тексты остальных причин — константа без логики, по тесту на каждую она не проверяется (`docs/testing.md`, раздел 1). Что у каждой причины есть текст, проверяет TypeScript: тип `Record<RejectionReason, string>`.

#### `rejection-banner.spec.ts`

**Подготовка.**

**Идея.** Плашка читает отказ из настоящего store. Тест кладёт отказ экшеном, как это делает effect событий сервера, и нажимает «Dismiss».

- Константа отказа (`const REJECTION: Rejection = { command: 'operator.set-status', reason: 'operator-busy' }`).

- **Функция `prepare()`**, асинхронная, вызывается в начале каждого теста.
1. Провайдеры в `TestBed`: корневой store и store очереди (`providers: [provideStore(), provideState(queueFeature)]`).
2. Store (`const store = TestBed.inject(Store)`).
3. Компонент (`const fixture = TestBed.createComponent(RejectionBanner)`), ожидание перерисовки (`await fixture.whenStable()`).
4. Элемент компонента (`const host = fixture.nativeElement as HTMLElement`).
5. Плашка (`const banner = () => host.querySelector('[role="alert"]')`).
6. Функция `rejectionArrives` — сервер отказал (`const rejectionArrives = async () => { store.dispatch(SocketActions.commandRejected({ rejection: REJECTION })); await fixture.whenStable(); }`).
7. Функция `dismiss` — юзер нажимает «Dismiss» (`const dismiss = async () => { host.querySelector('button')?.click(); await fixture.whenStable(); }`).
8. Возвращает `{ banner, rejectionArrives, dismiss }`.

- [x] **`shows nothing without a rejection`**
  - Проверить: плашки нет (`banner()` — `toBeNull()`).
- [x] **`shows the rejection text`**
  - Сервер отказал (`await rejectionArrives()`).
  - Проверить: плашка с текстом причины (`banner()?.textContent` — `toContain('Close your current ticket first.')`).
- [x] **`dismiss hides the banner`**
  - Сервер отказал, юзер нажимает «Dismiss» (`await rejectionArrives()`, `await dismiss()`).
  - Проверить: плашки нет (`banner()` — `toBeNull()`).

### Шаг 7.18. Экран входа — `app/login/login-page.spec.ts`

Тест один: то, что видно на экране (загрузка, список операторов, бейджи), проверяется в браузере. Тест ловит ошибку, которую в браузере не видно: если переход случится раньше, чем сохранится роль, guard вернёт юзера на вход. Руками это не заметить — роль уже лежит в localStorage с прошлого входа.

**Подготовка.**

**Идея.** Список операторов экран берёт из настоящего store, тест кладёт туда снапшот. Сервис сессии подменяется объектом со шпионом `signIn`, у роутера шпионом подменяется переход: настоящий переход на `/queue` в тесте не нужен.

- Константа оператора (`const ANN = makeOperator({ id: 'op-1', name: 'Ann' })`).

- **Функция `prepare()`**, асинхронная.
1. Шпион входа (`const signIn = vi.fn()`).
2. Провайдеры в `TestBed`: store, store очереди, роутер и поддельный сервис сессии (`providers: [provideStore(), provideState(queueFeature), provideRouter([]), { provide: SessionService, useValue: { signIn } }]`).
3. Store (`const store = TestBed.inject(Store)`).
4. Шпион перехода (`const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true)`).
5. Компонент (`const fixture = TestBed.createComponent(LoginPage)`), ожидание перерисовки (`await fixture.whenStable()`).
6. Элемент компонента (`const host = fixture.nativeElement as HTMLElement`).
7. Кнопка, текст которой содержит строку (`const button = (text: string) => [...host.querySelectorAll('button')].find((b) => b.textContent?.includes(text))`).
8. Функция `snapshotArrives` — пришёл снапшот с операторами (`const snapshotArrives = async (operators: Operator[]) => { store.dispatch(SocketActions.snapshotReceived({ snapshot: makeSnapshot({ operators }) })); await fixture.whenStable(); }`).
9. Возвращает `{ signIn, navigate, button, snapshotArrives }`.

- [x] **`choosing an operator signs in and opens the queue`**
  - Пришёл снапшот, юзер выбирает «Ann» (`await snapshotArrives([ANN])`, `button('Ann')?.click()`).
  - Проверить: вход оператором (`signIn` — `toHaveBeenCalledWith({ role: 'operator', operatorId: 'op-1' })`).
  - Проверить: переход на очередь (`navigate` — `toHaveBeenCalledWith('/queue')`).
  - Проверить: роль сохранена раньше перехода (`signIn` — `toHaveBeenCalledBefore(navigate)`).

### Шаг 7.19. Шапка — `app/header/app-header.spec.ts`

Тест один: подписи и индикатор видны в браузере. Тест ловит падение шапки до снапшота: если в `who` обратиться к имени без проверки, шапка упадёт при перезагрузке страницы оператором. В демо снапшот приходит почти сразу, поэтому руками это не поймать.

**Подготовка.**

**Идея.** Роль шапка берёт из сервиса сессии, имя оператора — из настоящего store. Тест подставляет сервис с ролью оператора и не кладёт снапшот.

- **Функция `prepare(role: SessionRole)`**, асинхронная.
1. Провайдеры в `TestBed`: store, store очереди, роутер (для ссылки) и сервис сессии с этой ролью (`providers: [provideStore(), provideState(queueFeature), provideRouter([]), { provide: SessionService, useValue: { role: signal(role) } }]`).
2. Компонент (`const fixture = TestBed.createComponent(AppHeader)`), ожидание перерисовки (`await fixture.whenStable()`).
3. Возвращает элемент компонента (`fixture.nativeElement as HTMLElement`).

- [x] **`before the snapshot shows the operator id`**
  - Вошёл оператор `op-1`, снапшота нет (`const host = await prepare({ role: 'operator', operatorId: 'op-1' })`).
  - Проверить: id вместо имени (`host.textContent` — `toContain('op-1')`).

### Шаги 7.20–7.21. Экран очереди — `app/queue/queue-page.spec.ts`

Тестов пять. То, что видно на экране сразу (тикеты по колонкам, панель операторов, подписи пустых колонок, переключатель режима у супервайзера), проверяется в браузере. Тесты ловят то, что в браузере трудно устроить: время идёт от общего источника, просрочка (руками ждать больше минуты в ручном режиме), чужие кнопки у оператора (руками перелогиниваться), перепутанные `ticketId` и `operatorId`, кнопки без соединения (руками ронять сервер).

**Подготовка.**

**Идея.** Экран берёт тикеты и операторов из настоящего store, роль — из сервиса сессии, «сейчас» — из источника времени. Тест подставляет сервис сессии с ролью и источник времени с сигналом, который можно двигать вручную, и кладёт в store снапшот. Колонки тест находит по `aria-label`. Экшены экрана ловит шпион на `store.dispatch`.

- Константа «сейчас» (`const NOW = 100_000`).

- **Функция `prepare(role: SessionRole)`**, асинхронная.
1. Сигнал «сейчас» (`const now = signal(NOW)`).
2. Провайдеры в `TestBed`: store, store очереди, роутер (для ссылки в шапке), сервис сессии и источник времени (`providers: [provideStore(), provideState(queueFeature), provideRouter([]), { provide: SessionService, useValue: { role: signal(role) } }, { provide: NowService, useValue: { now } }]`).
3. Store (`const store = TestBed.inject(Store)`) и шпион на отправку экшенов (`const dispatch = vi.spyOn(store, 'dispatch')`).
4. Компонент (`const fixture = TestBed.createComponent(QueuePage)`), ожидание перерисовки (`await fixture.whenStable()`).
5. Элемент компонента (`const host = fixture.nativeElement as HTMLElement`).
6. Колонка по названию; если такой нет — ошибка (`` const column = (label: string) => { const found = host.querySelector<HTMLElement>(`[aria-label="${label}"]`); if (!found) throw new Error(`No column "${label}"`); return found; } ``).
7. Функция `snapshotArrives` (`const snapshotArrives = async (snapshot: Snapshot) => { store.dispatch(SocketActions.snapshotReceived({ snapshot })); await fixture.whenStable(); }`).
8. Функция `connect` — соединение установлено (`const connect = async () => { store.dispatch(ConnectionActions.stateChanged({ state: 'connected' })); await fixture.whenStable(); }`).
9. Кнопка, текст которой равен строке (`const button = (text: string) => [...host.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)`).
10. Возвращает `{ now, dispatch, host, column, snapshotArrives, connect, button, fixture }`.

- Константы — вне `prepare`:
  - `const SUPERVISOR: SessionRole = { role: 'supervisor' }`
  - `const OPERATOR: SessionRole = { role: 'operator', operatorId: 'op-1' }`
  - ожидающий тикет «Ada», ждёт 65 секунд (`const ADA = makeTicket({ id: 't-1', customerName: 'Ada', createdAt: NOW - 65_000 })`)
  - свободный «Cid» (`const CID = makeOperator({ id: 'op-2', name: 'Cid', status: 'online' })`)

#### Шаг 7.20. Колонки и панель операторов

- [x] **`times move with the clock`**
  - Супервайзер, снапшот с «Ada» (`await prepare(SUPERVISOR)`, `await snapshotArrives(makeSnapshot({ tickets: [ADA] }))`).
  - Проверить: ожидание по общему времени (`column('Waiting').textContent` — `toContain('Waiting 1:05')`).
  - Проходит 10 секунд (`now.set(NOW + 10_000)`, `await fixture.whenStable()`).
  - Проверить: ожидание выросло (`column('Waiting').textContent` — `toContain('Waiting 1:15')`).
- [x] **`an overdue ticket is highlighted`**
  - Супервайзер, снапшот с «Ada» (ждёт 65 секунд при пороге 60) и тикетом, который ждёт 1 секунду (`makeTicket({ id: 't-3', createdAt: NOW - 1_000 })`).
  - Проверить: подсвечена одна карточка (`column('Waiting').querySelectorAll('.card.overdue')` — `toHaveLength(1)`), и это «Ada» (её `textContent` содержит `'Ada'`).

#### Шаг 7.21. Действия супервайзера

- [x] **`an operator sees no supervisor controls`**
  - Оператор, снапшот с «Ada» и «Cid» (`await prepare(OPERATOR)`, `await snapshotArrives(makeSnapshot({ tickets: [ADA], operators: [CID] }))`).
  - Проверить: переключателя режима нет (`host.querySelector('[aria-label="Assignment mode"]')` — `toBeNull()`).
  - Проверить: кнопки «Assign» нет (`button('Assign')` — `toBeUndefined()`).
- [x] **`assigning dispatches the action with the ticket and operator`**
  - Супервайзер, соединение есть, снапшот с «Ada» и свободным «Cid» (`await prepare(SUPERVISOR)`, `await connect()`, `await snapshotArrives(makeSnapshot({ tickets: [ADA], operators: [CID] }))`).
  - Меню открывается, выбирается «Cid» (`button('Assign')?.click()`, `await fixture.whenStable()`, пункт меню в документе `[role="menuitem"]` с текстом `Cid` — `click()`).
  - Проверить: экшен назначения (`dispatch` — `toHaveBeenCalledWith(QueuePageActions.assignTicket({ ticketId: 't-1', operatorId: 'op-2' }))`).
- [x] **`without a connection supervisor controls are off`**
  - Супервайзер, соединения нет, снапшот с «Ada» и «Cid» (`await prepare(SUPERVISOR)`, `await snapshotArrives(...)`, без `connect()`).
  - Проверить: кнопки режима выключены (`button('Auto')?.disabled` и `button('Manual')?.disabled` — `true`).
  - Проверить: «Assign» выключена (`button('Assign')?.disabled` — `true`).

### Шаг 7.22. Рабочее место оператора — `app/queue/operator-desk.spec.ts`

Тестов три. Свой тикет, время в работе, нажатия «Close ticket» и смену статуса видно в браузере с первого нажатия. Тесты ловят то, что руками трудно устроить: «Operator not found», мелькающее до снапшота; кнопки без соединения (руками ронять сервер); устаревшую роль в localStorage.

**Подготовка.**

**Идея.** Как у экрана очереди: настоящий store и источник времени с сигналом. Компоненту нужен только id оператора, он задаётся входом.

- Константа «сейчас» (`const NOW = 100_000`).
- Константы: тикет «Ada» в работе 30 секунд (`const ADA = makeTicket({ id: 't-1', customerName: 'Ada', status: 'in_progress', assignedOperatorId: 'op-1', assignedAt: NOW - 30_000 })`); занятый оператор с этим тикетом (`const BUSY = makeOperator({ id: 'op-1', status: 'busy', currentTicketId: 't-1' })`); свободный оператор (`const FREE = makeOperator({ id: 'op-1', status: 'online' })`).

- **Функция `prepare(operatorId = 'op-1')`**, асинхронная.
1. Провайдеры в `TestBed`: store, store очереди и источник времени (`providers: [provideStore(), provideState(queueFeature), { provide: NowService, useValue: { now: signal(NOW) } }]`).
2. Store (`const store = TestBed.inject(Store)`).
3. Компонент (`const fixture = TestBed.createComponent(OperatorDesk)`), вход (`fixture.componentRef.setInput('operatorId', operatorId)`), ожидание перерисовки (`await fixture.whenStable()`).
4. Элемент компонента (`const host = fixture.nativeElement as HTMLElement`).
5. Функции `snapshotArrives` и `button` — как в шагах 7.20–7.21.
6. Возвращает `{ host, snapshotArrives, button }`.

- [x] **`before the snapshot shows loading`**
  - Снапшота нет (`await prepare()`).
  - Проверить: загрузка (`host.textContent` — `toContain('Loading your desk…')`).
  - Проверить: сообщения «не найден» нет (`host.textContent` — `not.toContain('Operator not found')`).
- [x] **`without a connection actions are off`**
  - Соединения нет, оператор занят тикетом «Ada» (`await prepare()`, `await snapshotArrives(makeSnapshot({ operators: [BUSY], tickets: [ADA] }))`).
  - Проверить: закрыть нельзя (`button('Close ticket')?.disabled` — `true`).
  - Оператор освобождается (`await snapshotArrives(makeSnapshot({ operators: [FREE] }))`).
  - Проверить: статус сменить нельзя (`button('On break')?.disabled` — `true`). Статус проверяется у свободного оператора: у занятого переключатель выключен и так, и проверка не заметила бы, что соединение не учтено.
- [x] **`an unknown operator is reported`**
  - Компонент для оператора `op-9`, которого нет в снапшоте (`await prepare('op-9')`, `await snapshotArrives(makeSnapshot({ operators: [FREE] }))`).
  - Проверить: сообщение (`host.textContent` — `toContain('Operator not found.')`).

### Шаг 7.24. Меню назначения без соединения — `lib/assign-menu/assign-menu.spec.ts`

Подготовка — из шага 7.16; `prepare` дополнительно возвращает `fixture`, чтобы тест мог сменить вход после открытия меню.

- [x] **`an open menu turns off when the connection drops`**
  - Меню с «Ann» открывается (`await prepare([ANN])`, `await openMenu()`).
  - Соединение пропадает (`fixture.componentRef.setInput('disabled', true)`, `await fixture.whenStable()`).
  - Пункт меню; если меню закрылось — ошибка (`const [item] = menuItems()`, `if (!item) throw new Error('The menu closed')`), нажатие (`item.click()`).
  - Проверить: пункт выключен (`item.getAttribute('aria-disabled')` — `toBe('true')`).
  - Проверить: ничего не отправлено (`emitted` — `toEqual([])`).
