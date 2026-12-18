# План v1, этап 7. Web-приложение (`apps/web` + `libs/ui`)

Часть плана `docs/plans/v1-plan.md`, вынесенная в отдельный файл. Журнал решений (D1–D17, P1–P29) и остальные этапы — там. Чеклисты тестов этапа — `docs/testing-stage-7.md`.

Приложение для супервайзера и операторов: экран входа и экран очереди. Компоненты, которые только показывают данные, лежат в `libs/ui`. Экраны и сервисы лежат в `apps/web`.

**Описание:** `docs/how-it-works.md`, раздел 7; P15, P18, P19, P26–P29.

**Ссылки.** Если часть упоминается раньше, чем описана, рядом стоит «см. ниже «раздел»». Код прошлых этапов указан номером шага и файлом.

**Пути.** В шагах про `libs/ui` пути отсчитываются от `libs/ui/src`, в шагах про приложение — от `apps/web/src`. Файлы вне этих папок указаны от корня репозитория.

**Тексты интерфейса** на английском, они пишутся прямо в шаблонах (P26).

**Тесты компонентов** проверяют то, что видит юзер: текст, атрибуты, выключенные кнопки, отправленные `output` и экшены. Внутренние поля компонента тесты не читают.

---

## 7.0. HTML-макет.

Файл — `docs/design/mockup.html`.

**Описание:** P29.

Статический макет без Angular: экран входа и экран очереди в обеих ролях. В нём настоящие токены из шага 7.2 и базовые стили из шага 7.3, а данные взяты из конфига движка (имена операторов и клиентов). Время на карточках идёт, поэтому видно, как растёт и меняет цвет «запал».

Панель «Mockup» сверху — только для макета, в приложении её нет:
- `Login`, `Queue · supervisor`, `Queue · operator` — переключают экран
- `Drop connection` — состояние `Reconnecting…`: кнопки действий выключаются
- `Show rejection` — плашка отказа

Открыть: двойной щелчок по файлу. Шрифт макет берёт из Google Fonts, без сети будет системный.

Макет делается до кода, чтобы оценить визуальное направление. Если по нему что-то меняется, токены и описания в шагах этапа правятся сразу, до шага 7.1.

**Тесты:** нет (макет).

---

## 7.1. Environment-файлы и конфигурации `demo` и `server`.

Файлы — `environments/environment.ts`, `environments/environment.server.ts`, `apps/web/project.json`, `docs/console-commands.md`.

**Описание:** D11.

**Константа `environment`** в `environment.ts` — режим `demo`, он работает по умолчанию. `RealtimeConfig` — шаг 5.8, `@livedesk/realtime`.

```ts
export const environment: { readonly realtime: RealtimeConfig } = {
  realtime: { mode: 'demo' },
};
```

**Та же константа в `environment.server.ts`** — режим `server`:

```ts
export const environment: { readonly realtime: RealtimeConfig } = {
  realtime: { mode: 'server', url: 'ws://localhost:3000/ws' },
};
```

Адрес — тот, на котором слушает сервер (шаг 4.2).

**Обновление `project.json`:**
- в `targets.build.configurations` добавить конфигурацию `server`:
  ```json
  "server": {
    "fileReplacements": [
      {
        "replace": "apps/web/src/environments/environment.ts",
        "with": "apps/web/src/environments/environment.server.ts"
      }
    ]
  }
  ```
- в `targets.serve.configurations` добавить конфигурацию `server`:
  ```json
  "server": {
    "buildTarget": "web:build:development,server"
  }
  ```

Конфигурация `server` только подменяет environment-файл, поэтому её можно сочетать с `development` и `production`. `web:build:development,server` — сборка для разработки, которая подключается к серверу.

**Обновление `docs/console-commands.md`** — добавить команды запуска:
- `npx nx serve web` — демо
- `npx nx serve web --configuration=server` — с сервером

**Тесты:** нет (конфигурация). Проверка — в шаге 7.6, когда транспорт подключён.

**Выполнено 2026-12-17.**

---

## 7.2. Дизайн-токены и шрифт.

Файлы — `libs/ui/src/styles/tokens.scss`, корневой `package.json`, `apps/web/project.json`.

**Описание:** P29.

**Визуальное направление — «коммутатор».** Экран очереди похож на пульт: спокойный холодный фон, сигнальные лампы статусов и один яркий элемент — «запал» на карточке ожидающего тикета (см. ниже «7.12»). Остальное тихое: без теней и градиентов, карточки отделены тонкой линией, подписи не в верхнем регистре.

**Установка шрифта:**
```
npm install @fontsource/ibm-plex-sans
```

У IBM Plex Sans есть цифры одинаковой ширины: с `font-variant-numeric: tabular-nums` таймеры не дёргаются, когда меняются цифры.

**Файл `tokens.scss`** — CSS custom properties в `:root`. Компоненты и экраны используют только их, без «сырых» значений цвета и размеров.

Цвета основы:
```scss
--color-canvas: #e9edf2;      // page background
--color-surface: #ffffff;     // cards, panels
--color-ink: #1b2430;         // main text
--color-ink-muted: #5b6676;   // secondary text
--color-line: #cdd4dd;        // borders and dividers
--color-accent: #1d5fd1;      // primary buttons, focus ring, busy
```

Сигнальные цвета:
```scss
--color-signal-ok: #17895a;     // online, connected
--color-signal-warn: #c27a00;   // break, reconnecting, fuse above 75%
--color-signal-alert: #c9372c;  // high priority, overdue, rejection
--color-signal-idle: #8792a2;   // offline, low priority
```

Цвета статусов и приоритетов — ссылки на сигнальные:
```scss
--color-status-online: var(--color-signal-ok);
--color-status-busy: var(--color-accent);
--color-status-break: var(--color-signal-warn);
--color-status-offline: var(--color-signal-idle);
--color-priority-high: var(--color-signal-alert);
--color-priority-normal: var(--color-accent);
--color-priority-low: var(--color-signal-idle);
```

Типографика:
```scss
--font-family: 'IBM Plex Sans', system-ui, sans-serif;
--font-size-s: 0.8125rem;   // 13px: badges, meta
--font-size-m: 0.9375rem;   // 15px: body
--font-size-l: 1.125rem;    // 18px: section titles
--font-size-xl: 1.5rem;     // 24px: page title
--font-weight-regular: 400;
--font-weight-medium: 500;
--font-weight-bold: 600;
--line-height: 1.45;
```

Отступы, скругления, линии:
```scss
--space-1: 4px;
--space-2: 8px;
--space-3: 12px;
--space-4: 16px;
--space-6: 24px;
--space-8: 32px;
--radius-s: 4px;    // badges, buttons
--radius-m: 8px;    // cards, panels
--border: 1px solid var(--color-line);
--focus-ring: 2px solid var(--color-accent);
--content-max-width: 1300px;   // page content and header width
```

**Обновление `apps/web/project.json`** — в `targets.build.options.styles` перед `apps/web/src/styles.scss` добавить:
```json
"node_modules/@fontsource/ibm-plex-sans/400.css",
"node_modules/@fontsource/ibm-plex-sans/500.css",
"node_modules/@fontsource/ibm-plex-sans/600.css",
"libs/ui/src/styles/tokens.scss"
```

**Тесты:** нет (стили). Проверка — в шаге 7.3.

**Выполнено 2026-12-17.**

---

## 7.3. Базовые стили.

Файлы — `libs/ui/src/styles/base.scss`, `apps/web/project.json`.

**Описание:** P29.

**Файл `base.scss`** — стили элементов для всего приложения:
- `body`: фон `--color-canvas`, цвет `--color-ink`, шрифт `--font-family`, размер `--font-size-m`, высота строки `--line-height`, `margin: 0`
- `h1` и `h2`: размеры `--font-size-xl` и `--font-size-l`, вес `--font-weight-bold`, `margin: 0`
- `button`: шрифт наследуется (`font: inherit`), курсор `pointer`
- класс `.ld-button` — кнопка действия: фон `--color-surface`, рамка `--border`, скругление `--radius-s`, отступы `--space-1` по вертикали и `--space-3` по горизонтали
- модификатор `.ld-button--primary`: фон `--color-accent`, белый текст, рамка цвета `--color-accent`
- `.ld-button:disabled`: `opacity: 0.45`, курсор `not-allowed`
- `:focus-visible`: `outline: var(--focus-ring)`, `outline-offset: 2px` — фокус с клавиатуры виден всегда
- `@media (prefers-reduced-motion: reduce)`: у всех элементов `animation: none` и `transition: none`
- класс `.ld-numeric`: `font-variant-numeric: tabular-nums` — для таймеров и счётчиков
- класс `.ld-container`: `max-width: var(--content-max-width)`, `margin: 0 auto`, `box-sizing: border-box` — содержимое страницы по центру, не шире 1300px

**Обновление `apps/web/project.json`** — в `targets.build.options.styles` сразу после `tokens.scss` добавить:
```json
"libs/ui/src/styles/base.scss"
```

Проверка: `npx nx serve web`, у заготовки страницы шрифт IBM Plex Sans и фон `--color-canvas`.

**Тесты:** нет (стили).

**Выполнено 2026-12-17.** Шрифт на заготовке страницы пока системный: его перебивают глобальные стили `nx-welcome.ts` (`ViewEncapsulation.None`), заготовка удаляется в шаге 7.7.

---

## 7.4. Сервис сессии.

Файл — `app/session/session.service.ts`.

**Описание:** P18, P27.

**Константа `SESSION_STORAGE_KEY`** — ключ в localStorage:

```ts
const SESSION_STORAGE_KEY = 'livedesk.session';
```

**Функция `readStoredRole`** — не экспортируется: роль из localStorage или `null`.

```ts
function readStoredRole(): SessionRole | null
```

- читает строку: `localStorage.getItem(SESSION_STORAGE_KEY)`
- строки нет — возвращает `null`
- разбирает строку через `JSON.parse` внутри `try`; при исключении удаляет ключ и возвращает `null`
- проверяет результат: `SessionRole.safeParse(...)` (`SessionRole` — шаг 2.4, `@livedesk/models`)
- проверка не прошла — удаляет ключ и возвращает `null`
- прошла — возвращает `result.data`

Ключ удаляется, чтобы испорченная запись не разбиралась при каждом запуске.

**Класс `SessionService`** — кто вошёл.

```ts
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly currentRole = signal<SessionRole | null>(readStoredRole());
  readonly role = this.currentRole.asReadonly();

  signIn(role: SessionRole): void
}
```

**Метод `signIn`:**
- записывает роль в localStorage: `localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(role))`
- обновляет сигнал: `this.currentRole.set(role)`

Метода «выйти» нет: «Switch user» ведёт на экран входа, и новый выбор заменяет роль (P27).

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.4, файл `app/session/session.service.spec.ts`.

**Выполнено 2026-12-17.** Тесты: 5.

---

## 7.5. Источник «текущее время».

Файл — `app/time/now.service.ts`.

**Описание:** P19, P27.

**Константа `TICK_MS`:**

```ts
const TICK_MS = 1000;
```

**Класс `NowService`** — сигнал «сейчас», меняется раз в секунду.

```ts
@Injectable({ providedIn: 'root' })
export class NowService {
  private readonly ports = inject(ENGINE_PORTS);
  private readonly current = signal(this.ports.clock.now());
  private timerId: TimerId | null = null;
  readonly now = this.current.asReadonly();

  constructor()
  private tick(): void
}
```

- `ENGINE_PORTS` — шаг 5.3, `@livedesk/realtime`: часы и таймеры. В тестах их заменяет `FakeTime` (шаг 5.1, `@livedesk/desk-engine/testing`).
- `TimerId` — шаг 3.1, `@livedesk/desk-engine`.

**Метод `tick`:**
- записывает время: `this.current.set(this.ports.clock.now())`
- ставит следующий тик: `this.timerId = this.ports.scheduler.schedule(() => this.tick(), TICK_MS)`

**Конструктор:**
- ставит первый тик: `this.timerId = this.ports.scheduler.schedule(() => this.tick(), TICK_MS)`
- при уничтожении сервиса отменяет таймер: `inject(DestroyRef).onDestroy(...)`, внутри — `this.ports.scheduler.cancel(this.timerId)`, если `timerId` не `null`

Следующий тик ставится, когда сработал предыдущий, — так же, как в генераторе тикетов (шаг 3.11).

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.5, файл `app/time/now.service.spec.ts`.

**Выполнено 2026-12-17.** Тесты: 4.

---

## 7.6. Корневые провайдеры.

Файл — `app/app.config.ts`.

**Описание:** D11, P25, P27.

**Константа `appConfig`** — в `providers` после `provideBrowserGlobalErrorListeners()` и `provideRouter(appRoutes)` добавить:
- `provideStore()` (`@ngrx/store`) — корневой store
- `isDevMode() ? provideStoreDevtools({ maxAge: 50 }) : []` (`provideStoreDevtools` из `@ngrx/store-devtools`, `isDevMode` из `@angular/core`) — Redux DevTools только при разработке
- `provideRealtime(environment.realtime)` — транспорт по режиму (`provideRealtime` — шаг 5.8, `@livedesk/realtime`; `environment` — шаг 7.1)
- `provideQueue()` — store очереди (шаг 6.10, `@livedesk/queue`)
- `{ provide: CURRENT_ROLE, useFactory: () => inject(SessionService).role }` — роль для effects очереди (`CURRENT_ROLE` — шаг 6.7, `@livedesk/queue`; `SessionService` — шаг 7.4)
- `provideAppInitializer(() => inject(SocketTransport).connect())` — подключение при запуске (`provideAppInitializer` из `@angular/core`, `SocketTransport` — шаг 5.2)

Подключение начинается при запуске, ещё до экрана входа: экрану входа нужен снапшот со списком операторов (P25, P27).

Проверка:
- `npx nx serve web` — в Redux DevTools видны `[Connection] State Changed` и `[Socket] Snapshot Received`;
- `npx nx serve server` и `npx nx serve web --configuration=server` — то же, события приходят с сервера.

**Тесты:** нет (сборка провайдеров; связка store и транспорта проверена в шаге 6.10).

**Выполнено 2026-12-17.**

---

## 7.7. Роутинг и guard.

Файлы — `app/session/session.guard.ts`, `app/app.routes.ts`, `app/app.ts`, `app/app.html`, `app/login/login-page.ts`, `app/queue/queue-page.ts`.

**Описание:** P27.

**Удалить заготовку Nx:**
- файл `app/nx-welcome.ts`
- в `app.ts` — импорт `NxWelcome` и поле `title`
- в `app.html` — всё содержимое
- файл `app/app.spec.ts`: он проверяет заготовку

**Константа `sessionGuard`** — функциональный guard (`CanActivateFn` и `Router` из `@angular/router`): без роли — на экран входа.

```ts
export const sessionGuard: CanActivateFn = () =>
  inject(SessionService).role() !== null
    ? true
    : inject(Router).createUrlTree(['/login']);
```

**Константа `appRoutes`:**
- `{ path: '', pathMatch: 'full', redirectTo: 'queue' }`
- `{ path: 'login', loadComponent: () => import('./login/login-page').then((m) => m.LoginPage) }`
- `{ path: 'queue', canActivate: [sessionGuard], loadComponent: () => import('./queue/queue-page').then((m) => m.QueuePage) }`
- `{ path: '**', redirectTo: 'queue' }`

Экран входа открывается всегда, даже если роль уже есть (P27).

**Заготовки страниц** — чтобы сборка проходила до шагов 7.18 и 7.20:
- `login/login-page.ts` — компонент `LoginPage`, селектор `ld-login-page`, шаблон `<p>Login</p>`
- `queue/queue-page.ts` — компонент `QueuePage`, селектор `ld-queue-page`, шаблон `<p>Queue</p>`

**Класс `App`** — в `imports` только `RouterOutlet` (`@angular/router`). Шаблон `app.html`:
```html
<router-outlet />
```

Плашку отказа сюда добавит шаг 7.17.

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.7, файл `app/session/session.guard.spec.ts`.

**Выполнено 2026-12-17.** Тесты: 2.

---

## 7.8. Тестовые данные моделей — для других проектов.

Файлы — `libs/shared/models/src/lib/testing/model-fixtures.ts`, `libs/shared/models/src/testing.ts`, `tsconfig.base.json`; в `libs/queue` — `src/lib/testing/queue-fixtures.ts` и все spec-файлы, которые его импортируют.

**Описание:** тестам компонентов и экранов нужны тикеты, операторы и снапшоты. Помощники `makeTicket`, `makeOperator`, `makeSnapshot` уже есть в `libs/queue` (шаг 6.3), но `libs/ui` не может импортировать `libs/queue` (P20). Помощники переезжают в `libs/shared/models`: их могут импортировать все проекты.

**Перенести файл:** `libs/queue/src/lib/testing/queue-fixtures.ts` в `libs/shared/models/src/lib/testing/model-fixtures.ts`, содержимое без изменений, кроме импорта. Внутри библиотеки она не импортирует сама себя по имени, поэтому `import { Operator, Snapshot, Ticket } from '@livedesk/models';` заменить на три относительных импорта:
```ts
import { Operator } from '../operator';
import { Snapshot } from '../snapshot';
import { Ticket } from '../ticket';
```

**Файл `testing.ts`** — отдельная точка входа моделей только для тестов, как в шаге 5.1:

```ts
export * from './lib/testing/model-fixtures';
```

**Обновление `tsconfig.base.json`** — в `paths` добавить:
```
"@livedesk/models/testing": ["./libs/shared/models/src/testing.ts"]
```

**Обновление spec-файлов `libs/queue`:** импорт `from './testing/queue-fixtures'` заменить на `from '@livedesk/models/testing'`. Пустую папку `libs/queue/src/lib/testing/` удалить.

Проверка: `npx nx run-many -t lint test -p queue models` — все тесты проходят.

**Тесты:** нет (перенос без изменений; проверка — тесты `libs/queue`).

**Выполнено 2026-12-17.**

---

## 7.9. Подготовка `libs/ui` и индикатор соединения.

Файлы — `lib/connection-indicator/connection-indicator.ts`, `.html`, `.scss`, `index.ts`, `package.json`.

**Описание:** `docs/how-it-works.md`, раздел 7, «Компоненты в `libs/ui`».

**Удалить заготовку Nx:** папку `lib/ui/` (`ui.ts`, `ui.html`, `ui.scss`, `ui.spec.ts`).

**Константа `CONNECTION_LABELS`** — подписи состояний (`ConnectionState` — шаг 2.9, `@livedesk/models`):

```ts
const CONNECTION_LABELS: Readonly<Record<ConnectionState, string>> = {
  connected: 'Connected',
  reconnecting: 'Reconnecting…',
  offline: 'Offline',
};
```

**Класс `ConnectionIndicator`** — лампа и подпись.

```ts
@Component({
  selector: 'ld-connection-indicator',
  templateUrl: './connection-indicator.html',
  styleUrl: './connection-indicator.scss',
  host: { role: 'status' },
})
export class ConnectionIndicator {
  readonly state = input.required<ConnectionState>();
  protected readonly label = computed(() => CONNECTION_LABELS[this.state()]);
}
```

`role: 'status'` — экранный диктор объявляет смену состояния.

**Шаблон** — `connection-indicator.html`:

```html
<span class="lamp" [attr.data-state]="state()"></span>
<span>{{ label() }}</span>
```

**Стили** — `connection-indicator.scss`:

```scss
:host {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-s);
}

.lamp {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-signal-idle);

  &[data-state='connected'] {
    background: var(--color-signal-ok);
  }

  &[data-state='reconnecting'] {
    background: var(--color-signal-warn);
    // base.scss turns this off for prefers-reduced-motion
    animation: blink 1s infinite alternate;
  }
}

@keyframes blink {
  from {
    opacity: 1;
  }

  to {
    opacity: 0.3;
  }
}
```

**Обновление `index.ts`** — заменить экспорт заготовки:
```ts
export * from './lib/connection-indicator/connection-indicator';
```

**Обновление `package.json`** — в `peerDependencies` добавить:
```json
"@livedesk/models": "0.0.1"
```

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.9, файл `lib/connection-indicator/connection-indicator.spec.ts`.

**Выполнено 2026-12-17.** Тесты: 5.

---

## 7.10. Бейджи приоритета и статуса оператора.

Файлы — `lib/priority-badge/priority-badge.ts`, `.scss`, `lib/status-badge/status-badge.ts`, `.scss`, `index.ts`.

**Константа `PRIORITY_LABELS`** (`TicketPriority` — шаг 2.1):

```ts
const PRIORITY_LABELS: Readonly<Record<TicketPriority, string>> = {
  high: 'High',
  normal: 'Normal',
  low: 'Low',
};
```

**Класс `PriorityBadge`:**

```ts
@Component({
  selector: 'ld-priority-badge',
  template: '{{ label() }}',
  styleUrl: './priority-badge.scss',
  host: { '[attr.data-priority]': 'priority()' },
})
export class PriorityBadge {
  readonly priority = input.required<TicketPriority>();
  protected readonly label = computed(() => PRIORITY_LABELS[this.priority()]);
}
```

**Константа `STATUS_LABELS`** (`OperatorStatus` — шаг 2.3):

```ts
const STATUS_LABELS: Readonly<Record<OperatorStatus, string>> = {
  online: 'Online',
  busy: 'Busy',
  break: 'On break',
  offline: 'Offline',
};
```

**Класс `StatusBadge`** — устроен как `PriorityBadge`:

```ts
@Component({
  selector: 'ld-status-badge',
  template: '{{ label() }}',
  styleUrl: './status-badge.scss',
  host: { '[attr.data-status]': 'status()' },
})
export class StatusBadge {
  readonly status = input.required<OperatorStatus>();
  protected readonly label = computed(() => STATUS_LABELS[this.status()]);
}
```

**Стили** — `priority-badge.scss`:

```scss
:host {
  display: inline-block;
  padding: 0 var(--space-1);
  border: 1px solid currentColor;
  border-radius: var(--radius-s);
  font-size: var(--font-size-s);
  font-weight: var(--font-weight-medium);
}

:host([data-priority='high']) {
  color: var(--color-priority-high);
}

:host([data-priority='normal']) {
  color: var(--color-priority-normal);
}

:host([data-priority='low']) {
  color: var(--color-priority-low);
}
```

**Стили** — `status-badge.scss`:

```scss
:host {
  display: inline-block;
  padding: 0 var(--space-1);
  border: 1px solid currentColor;
  border-radius: var(--radius-s);
  font-size: var(--font-size-s);
  font-weight: var(--font-weight-medium);
}

:host([data-status='online']) {
  color: var(--color-status-online);
}

:host([data-status='busy']) {
  color: var(--color-status-busy);
}

:host([data-status='break']) {
  color: var(--color-status-break);
}

:host([data-status='offline']) {
  color: var(--color-status-offline);
}
```

**Обновление `index.ts`:**
```ts
export * from './lib/priority-badge/priority-badge';
export * from './lib/status-badge/status-badge';
```

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.10, файлы `lib/priority-badge/priority-badge.spec.ts` и `lib/status-badge/status-badge.spec.ts`.

**Выполнено 2026-12-17.** Тесты: 7.

---

## 7.11. Формат длительности.

Файлы — `lib/format-duration.ts`, `index.ts`.

**Функция `formatDuration`** — миллисекунды в `m:ss`, от часа — в `h:mm:ss`.

```ts
export function formatDuration(ms: number): string
```

- `totalSeconds = Math.floor(Math.max(ms, 0) / 1000)` — отрицательное время показывается как `0:00`
- `hours = Math.floor(totalSeconds / 3600)`
- `minutes = Math.floor((totalSeconds % 3600) / 60)`
- `seconds = totalSeconds % 60`, всегда двумя цифрами: `String(seconds).padStart(2, '0')`
- `hours > 0` — возвращает `h:mm:ss`, минуты тоже двумя цифрами
- иначе — возвращает `m:ss`

Отрицательное время бывает, когда часы браузера отстают от часов сервера.

**Обновление `index.ts`:**
```ts
export * from './lib/format-duration';
```

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.11, файл `lib/format-duration.spec.ts`.

**Выполнено 2026-12-17.** Тесты: 7.

---

## 7.12. Карточка тикета.

Файлы — `lib/ticket-card/ticket-card.ts`, `.html`, `.scss`, `index.ts`.

**Описание:** P19, P29.

**Константы подписей** (`TicketChannel`, `TicketStatus` — шаг 2.1):

```ts
const CHANNEL_LABELS: Readonly<Record<TicketChannel, string>> = {
  call: 'Call',
  chat: 'Chat',
};

const ELAPSED_LABELS: Readonly<Record<TicketStatus, string>> = {
  waiting: 'Waiting',
  in_progress: 'In progress',
  closed: 'Closed',
};
```

**Константа `FUSE_WARN_RATIO`** — с какой доли порога SLA «запал» становится жёлтым:

```ts
const FUSE_WARN_RATIO = 0.75;
```

**Класс `TicketCard`** — карточка с местом для кнопок действий (`Ticket` — шаг 2.2).

```ts
@Component({
  selector: 'ld-ticket-card',
  imports: [PriorityBadge],
  templateUrl: './ticket-card.html',
  styleUrl: './ticket-card.scss',
})
export class TicketCard {
  readonly ticket = input.required<Ticket>();
  readonly elapsedMs = input.required<number>();
  readonly overdue = input(false);

  protected readonly fuse = computed<number | null>(...);
  protected readonly fuseWarn = computed(() => (this.fuse() ?? 0) >= FUSE_WARN_RATIO);
  protected readonly elapsedLabel = computed(() => ELAPSED_LABELS[this.ticket().status]);
  protected readonly channelLabel = computed(() => CHANNEL_LABELS[this.ticket().channel]);
  protected readonly elapsed = computed(() => formatDuration(this.elapsedMs()));
}
```

- `elapsedMs` — сколько тикет ждёт (`waiting`) или сколько он в работе (`in_progress`). Считает экран: карточка времени не знает (P19).
- `overdue` — тикет просрочен. Считает экран функцией `isOverdue` (шаг 6.6): `libs/ui` не может импортировать `libs/queue` (P20).

**Сигнал `fuse`** — доля порога SLA, которую тикет уже прождал, от 0 до 1:
- статус не `waiting` — `null`: запала нет
- иначе — `Math.min(this.elapsedMs() / SLA_THRESHOLD_MS[this.ticket().priority], 1)` (`SLA_THRESHOLD_MS` — шаг 2.5)

**Шаблон** — `ticket-card.html`:

```html
<article class="card" [class.overdue]="overdue()">
  @if (fuse() !== null) {
    <div class="fuse" [class.warn]="fuseWarn()" [style.--fuse]="fuse()"></div>
  }
  <div class="title">
    <span class="name">{{ ticket().customerName }}</span>
    <ld-priority-badge [priority]="ticket().priority" />
  </div>
  <div class="meta">
    <span>{{ channelLabel() }}</span>
    <span class="ld-numeric">{{ elapsedLabel() }} {{ elapsed() }}</span>
  </div>
  <div class="actions"><ng-content /></div>
</article>
```

**Стили** — `ticket-card.scss`:

```scss
:host {
  display: block;
}

.card {
  position: relative;
  overflow: hidden;
  display: grid;
  gap: var(--space-1);
  padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4);
  background: var(--color-surface);
  border: var(--border);
  border-radius: var(--radius-m);
}

.title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-2);
}

.name {
  font-weight: var(--font-weight-medium);
}

.meta {
  display: flex;
  justify-content: space-between;
  color: var(--color-ink-muted);
  font-size: var(--font-size-s);
}

// Grows from the bottom up as the ticket approaches its SLA threshold
.fuse {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 4px;
  height: calc(var(--fuse) * 100%);
  background: var(--color-signal-ok);
  transition: height 1s linear;

  &.warn {
    background: var(--color-signal-warn);
  }
}

.card.overdue {
  border-color: var(--color-signal-alert);

  .fuse {
    background: var(--color-signal-alert);
  }
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  margin-top: var(--space-1);

  &:empty {
    display: none;
  }
}
```

**Обновление `index.ts`:**
```ts
export * from './lib/ticket-card/ticket-card';
```

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.12, файл `lib/ticket-card/ticket-card.spec.ts`.

**Выполнено 2026-12-17.** Тесты: 9.

---

## 7.13. Строка оператора.

Файлы — `lib/operator-row/operator-row.ts`, `.html`, `.scss`, `index.ts`.

**Класс `OperatorRow`** (`Operator` — шаг 2.3, `Ticket` — шаг 2.2):

```ts
@Component({
  selector: 'ld-operator-row',
  imports: [StatusBadge],
  templateUrl: './operator-row.html',
  styleUrl: './operator-row.scss',
})
export class OperatorRow {
  readonly operator = input.required<Operator>();
  readonly ticket = input<Ticket | null>(null);
}
```

Пару «оператор и тикет» экран берёт из селектора `selectOperatorsWithTickets` (шаг 6.5).

**Шаблон** — `operator-row.html`:

```html
<span>{{ operator().name }}</span>
<ld-status-badge [status]="operator().status" />
<span class="ticket">{{ ticket()?.customerName ?? '—' }}</span>
```

**Стили** — `operator-row.scss`:

```scss
:host {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: var(--space-2);
  align-items: center;
  padding: var(--space-2) 0;
  border-bottom: var(--border);
}

.ticket {
  overflow: hidden;
  color: var(--color-ink-muted);
  text-align: right;
  white-space: nowrap;
  text-overflow: ellipsis;
}
```

**Обновление `index.ts`:**
```ts
export * from './lib/operator-row/operator-row';
```

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.13, файл `lib/operator-row/operator-row.spec.ts`.

**Выполнено 2026-12-17.** Тесты: 2.

---

## 7.14. Переключатель статуса оператора.

Файлы — `lib/status-switch/status-switch.ts`, `.html`, `.scss`, `index.ts`.

**Описание:** P15.

**Тип `SettableStatus`** — статусы, которые оператор выбирает сам. Он совпадает с `SettableOperatorStatus` из шага 6.2, но объявлен здесь заново: `libs/ui` не импортирует `libs/queue` (P20).

```ts
export type SettableStatus = Exclude<OperatorStatus, 'busy'>;
```

**Константа `STATUS_OPTIONS`:**

```ts
const STATUS_OPTIONS: readonly { value: SettableStatus; label: string }[] = [
  { value: 'online', label: 'Online' },
  { value: 'break', label: 'On break' },
  { value: 'offline', label: 'Offline' },
];
```

**Класс `StatusSwitch`:**

```ts
@Component({
  selector: 'ld-status-switch',
  templateUrl: './status-switch.html',
  styleUrl: './status-switch.scss',
})
export class StatusSwitch {
  readonly status = input.required<OperatorStatus>();
  readonly disabled = input(false);
  readonly statusChange = output<SettableStatus>();

  protected readonly options = STATUS_OPTIONS;
  protected readonly locked = computed(() => this.disabled() || this.status() === 'busy');

  protected choose(value: SettableStatus): void
}
```

**Метод `choose`:** если `value` не равен `status()`, отправляет `this.statusChange.emit(value)`. Нажатие на текущий статус ничего не отправляет.

**Шаблон** — `status-switch.html`:

```html
<div class="switch" role="group" aria-label="Your status">
  @for (option of options; track option.value) {
    <button
      class="ld-button"
      [attr.aria-pressed]="status() === option.value"
      [disabled]="locked()"
      (click)="choose(option.value)"
    >
      {{ option.label }}
    </button>
  }
</div>
@if (status() === 'busy') {
  <p class="hint">Close your ticket to change status.</p>
}
```

**Стили** — `status-switch.scss`:

```scss
:host {
  display: block;
}

// Buttons sit side by side with a shared border; only the outer corners are rounded
.switch {
  display: inline-flex;

  .ld-button {
    border-radius: 0;

    & + .ld-button {
      margin-left: -1px;
    }

    &:first-child {
      border-radius: var(--radius-s) 0 0 var(--radius-s);
    }

    &:last-child {
      border-radius: 0 var(--radius-s) var(--radius-s) 0;
    }

    &[aria-pressed='true'] {
      background: var(--color-ink);
      border-color: var(--color-ink);
      color: #fff;
    }
  }
}

.hint {
  margin: var(--space-1) 0 0;
  color: var(--color-ink-muted);
  font-size: var(--font-size-s);
}
```

**Обновление `index.ts`:**
```ts
export * from './lib/status-switch/status-switch';
```

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.14, файл `lib/status-switch/status-switch.spec.ts`.

**Выполнено 2026-12-17.** Тесты: 5.

---

## 7.15. Переключатель режима назначения.

Файлы — `lib/mode-switch/mode-switch.ts`, `.html`, `.scss`, `index.ts`.

**Константа `MODE_OPTIONS`** (`AssignmentMode` — шаг 2.4):

```ts
const MODE_OPTIONS: readonly { value: AssignmentMode; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'manual', label: 'Manual' },
];
```

**Класс `ModeSwitch`** — устроен как `StatusSwitch` (шаг 7.14), но без блокировки по `busy`:

```ts
@Component({
  selector: 'ld-mode-switch',
  templateUrl: './mode-switch.html',
  styleUrl: './mode-switch.scss',
})
export class ModeSwitch {
  readonly mode = input.required<AssignmentMode>();
  readonly disabled = input(false);
  readonly modeChange = output<AssignmentMode>();

  protected readonly options = MODE_OPTIONS;

  protected choose(value: AssignmentMode): void
}
```

**Метод `choose`:** если `value` не равен `mode()`, отправляет `this.modeChange.emit(value)`.

**Шаблон** — `mode-switch.html`:

```html
<div class="switch" role="group" aria-label="Assignment mode">
  @for (option of options; track option.value) {
    <button
      class="ld-button"
      [attr.aria-pressed]="mode() === option.value"
      [disabled]="disabled()"
      (click)="choose(option.value)"
    >
      {{ option.label }}
    </button>
  }
</div>
```

**Стили** — `mode-switch.scss`:

```scss
// Same look as StatusSwitch
.switch {
  display: inline-flex;

  .ld-button {
    border-radius: 0;

    & + .ld-button {
      margin-left: -1px;
    }

    &:first-child {
      border-radius: var(--radius-s) 0 0 var(--radius-s);
    }

    &:last-child {
      border-radius: 0 var(--radius-s) var(--radius-s) 0;
    }

    &[aria-pressed='true'] {
      background: var(--color-ink);
      border-color: var(--color-ink);
      color: #fff;
    }
  }
}
```

**Обновление `index.ts`:**
```ts
export * from './lib/mode-switch/mode-switch';
```

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.15, файл `lib/mode-switch/mode-switch.spec.ts`.

**Выполнено 2026-12-17.** Тесты: 4.

---

## 7.16. Меню назначения.

Файлы — `lib/assign-menu/assign-menu.ts`, `.html`, `.scss`, `index.ts`, `package.json`, `apps/web/project.json`.

**Класс `AssignMenu`** — кнопка «Assign» и список свободных операторов (`CdkMenu`, `CdkMenuItem`, `CdkMenuTrigger` из `@angular/cdk/menu`).

```ts
@Component({
  selector: 'ld-assign-menu',
  imports: [CdkMenu, CdkMenuItem, CdkMenuTrigger],
  templateUrl: './assign-menu.html',
  styleUrl: './assign-menu.scss',
})
export class AssignMenu {
  readonly operators = input.required<readonly Operator[]>();
  readonly disabled = input(false);
  readonly assign = output<string>();

  protected readonly available = computed(() =>
    this.operators().filter((operator) => operator.status === 'online'),
  );
}
```

`assign` отправляет id выбранного оператора.

**Шаблон** — `assign-menu.html`:

```html
<button class="ld-button" [cdkMenuTriggerFor]="menu" [disabled]="disabled()">
  Assign
</button>
<ng-template #menu>
  <div cdkMenu class="menu">
    @for (operator of available(); track operator.id) {
      <button cdkMenuItem (cdkMenuItemTriggered)="assign.emit(operator.id)">
        {{ operator.name }}
      </button>
    } @empty {
      <p class="empty">No free operators</p>
    }
  </div>
</ng-template>
```

**Стили** — `assign-menu.scss`:

```scss
// The menu is rendered in the CDK overlay, outside the host element,
// but it still belongs to this component's template, so these styles apply.
.menu {
  min-width: 160px;
  padding: var(--space-1);
  background: var(--color-surface);
  border: var(--border);
  border-radius: var(--radius-m);

  button {
    display: block;
    width: 100%;
    padding: var(--space-2);
    border: 0;
    border-radius: var(--radius-s);
    background: none;
    text-align: left;

    &:hover,
    &:focus-visible {
      background: var(--color-canvas);
    }
  }
}

.empty {
  margin: 0;
  padding: var(--space-2);
  color: var(--color-ink-muted);
}
```

**Обновление `index.ts`:**
```ts
export * from './lib/assign-menu/assign-menu';
```

**Обновление `package.json`** — в `peerDependencies` добавить:
```json
"@angular/cdk": "^22.2.0"
```

**Обновление `apps/web/project.json`** — в `targets.build.options.styles` первым элементом добавить:
```json
"node_modules/@angular/cdk/overlay-prebuilt.css"
```

Без этих стилей меню CDK открывается без позиционирования.

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.16, файл `lib/assign-menu/assign-menu.spec.ts`.

**Выполнено 2026-12-17.** Тесты: 4.

---

## 7.17. Плашка отказа.

Файлы — `app/notifications/rejection-message.ts`, `app/notifications/rejection-banner.ts`, `.html`, `.scss`, `app/app.ts`, `app/app.html`.

**Описание:** P28.

**Константа `REJECTION_MESSAGES`** — текст для каждой причины отказа (`RejectionReason` — шаг 2.7, `@livedesk/models`; причины — `docs/messages.md`, раздел 5):

```ts
const REJECTION_MESSAGES: Readonly<Record<RejectionReason, string>> = {
  'not-identified': 'Choose who you are before taking actions.',
  'forbidden-for-role': 'Your role can’t do this.',
  'operator-not-found': 'This operator no longer exists.',
  'ticket-not-found': 'This ticket no longer exists.',
  'ticket-not-waiting': 'This ticket was already taken.',
  'operator-not-online': 'This operator isn’t available right now.',
  'ticket-not-in-progress': 'This ticket is no longer in progress.',
  'not-assigned-operator': 'This ticket belongs to another operator.',
  'operator-busy': 'Close your current ticket first.',
};
```

**Функция `rejectionMessage`** (`Rejection` — шаг 6.1, `@livedesk/queue`):

```ts
export function rejectionMessage(rejection: Rejection): string {
  return REJECTION_MESSAGES[rejection.reason];
}
```

**Класс `RejectionBanner`:**

```ts
@Component({
  selector: 'ld-rejection-banner',
  templateUrl: './rejection-banner.html',
  styleUrl: './rejection-banner.scss',
})
export class RejectionBanner {
  private readonly store = inject(Store);
  private readonly rejection = this.store.selectSignal(queueFeature.selectLastRejection);
  protected readonly message = computed(() => {
    const rejection = this.rejection();
    return rejection ? rejectionMessage(rejection) : null;
  });

  protected dismiss(): void
}
```

`selectLastRejection` создаёт `createFeature` для поля `lastRejection` (шаг 6.3).

**Метод `dismiss`:** `this.store.dispatch(NotificationActions.rejectionDismissed())` (шаг 6.2).

**Шаблон** — `rejection-banner.html`:

```html
@if (message(); as text) {
  <div class="banner" role="alert">
    <p>{{ text }}</p>
    <button class="ld-button" (click)="dismiss()">Dismiss</button>
  </div>
}
```

**Стили** — `rejection-banner.scss`:

```scss
// Fixed at the bottom center, so a rejection is visible on any screen
.banner {
  position: fixed;
  bottom: var(--space-6);
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-3);
  background: var(--color-surface);
  border: var(--border);
  border-left: 4px solid var(--color-signal-alert);
  border-radius: var(--radius-m);

  p {
    margin: 0;
  }
}
```

**Обновление `App`:**
- в `imports` добавить `RejectionBanner`
- в `app.html` после `<router-outlet />` добавить `<ld-rejection-banner />`

Плашка стоит в корне, поэтому отказ виден на любом экране.

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.17, файлы `app/notifications/rejection-message.spec.ts` и `app/notifications/rejection-banner.spec.ts`.

**Выполнено 2026-12-17.** Тесты: 4.

---

## 7.18. Экран входа.

Файлы — `app/login/login-page.ts`, `.html`, `.scss`.

**Описание:** `docs/how-it-works.md`, раздел 7, «Экран входа»; P25, P27.

**Класс `LoginPage`** — заменяет заготовку из шага 7.7.

```ts
@Component({
  selector: 'ld-login-page',
  imports: [StatusBadge],
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss',
})
export class LoginPage {
  private readonly store = inject(Store);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  protected readonly operators = this.store.selectSignal(queueFeature.selectAllOperators);
  protected readonly synced = this.store.selectSignal(queueFeature.selectSynced);

  protected signInAsSupervisor(): void
  protected signInAsOperator(operatorId: string): void
  private signIn(role: SessionRole): void
}
```

**Метод `signIn`:**
- сохраняет роль: `this.session.signIn(role)`
- переходит на экран очереди: `this.router.navigateByUrl('/queue')`

**Метод `signInAsSupervisor`:** `this.signIn({ role: 'supervisor' })`.

**Метод `signInAsOperator`:** `this.signIn({ role: 'operator', operatorId })`.

**Шаблон** — `login-page.html`:

```html
<main class="login">
  <h1>Who’s at the desk?</h1>
  <button
    class="ld-button ld-button--primary supervisor"
    (click)="signInAsSupervisor()"
  >
    Supervisor
  </button>
  <h2>Operators</h2>
  @if (!synced()) {
    <p>Loading operators…</p>
  }
  <div class="operators">
    @for (operator of operators(); track operator.id) {
      <button class="ld-button" (click)="signInAsOperator(operator.id)">
        <span>{{ operator.name }}</span>
        <ld-status-badge [status]="operator.status" />
      </button>
    }
  </div>
</main>
```

**Стили** — `login-page.scss`:

```scss
.login {
  display: grid;
  gap: var(--space-4);
  max-width: 480px;
  margin: var(--space-8) auto;
  padding: 0 var(--space-6);
}

// Keeps its own width instead of stretching across the page
.supervisor {
  justify-self: start;
}

.operators {
  display: grid;
  gap: var(--space-2);

  // Name on the left, status badge on the right
  .ld-button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: var(--space-2) var(--space-3);
  }
}
```

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.18, файл `app/login/login-page.spec.ts`.

**Выполнено 2026-12-18.** Тесты: 1.

---

## 7.19. Шапка.

Файлы — `app/header/app-header.ts`, `.html`, `.scss`.

**Описание:** `docs/how-it-works.md`, раздел 7.

**Класс `AppHeader`:**

```ts
@Component({
  selector: 'ld-app-header',
  imports: [ConnectionIndicator, RouterLink],
  templateUrl: './app-header.html',
  styleUrl: './app-header.scss',
})
export class AppHeader {
  private readonly store = inject(Store);
  private readonly role = inject(SessionService).role;
  private readonly operators = this.store.selectSignal(queueFeature.selectOperatorEntities);

  protected readonly connectionState = this.store.selectSignal(queueFeature.selectConnectionState);
  protected readonly who = computed(...);
}
```

**Сигнал `who`** — подпись «кто вошёл»:
- роль `supervisor` — `'Supervisor'`
- роль `operator` — имя `this.operators()[role.operatorId]?.name`; до снапшота имени нет — `role.operatorId`
- роли нет — `''`

**Шаблон** — `app-header.html`:

```html
<header class="header">
  <div class="ld-container">
    <span class="brand">LiveDesk</span>
    <span class="who">{{ who() }}</span>
    <ld-connection-indicator [state]="connectionState()" />
    <a class="ld-button switch-user" routerLink="/login">Switch user</a>
  </div>
</header>
```

**Стили** — `app-header.scss`:

```scss
:host {
  display: block;
  // Stays on top while the page scrolls, above cards and the assign menu
  position: sticky;
  top: 0;
  z-index: 20;
}

// Full-width background; the content is centered by .ld-container from base.scss
.header {
  background: var(--color-surface);
  border-bottom: var(--border);

  .ld-container {
    display: flex;
    align-items: center;
    gap: var(--space-4);
    padding: var(--space-3) var(--space-6);
  }
}

.brand {
  font-weight: var(--font-weight-bold);
}

.who {
  color: var(--color-ink-muted);
}

.switch-user {
  margin-left: auto;
}
```

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.19, файл `app/header/app-header.spec.ts`.

**Выполнено 2026-12-18.** Тесты: 1.

---

## 7.20. Экран очереди.

Файлы — `app/queue/queue-page.ts`, `.html`, `.scss`.

**Описание:** `docs/how-it-works.md`, раздел 7, «Экран очереди»; P19, P24.

**Код** — `queue-page.ts`:

```ts
import { Component, computed, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { Ticket } from '@livedesk/models';
import { isOverdue, queueFeature, waitingMs } from '@livedesk/queue';
import { OperatorRow, TicketCard } from '@livedesk/ui';
import { AppHeader } from '../header/app-header';
import { NowService } from '../time/now.service';

interface TicketView {
  readonly ticket: Ticket;
  readonly elapsedMs: number;
  readonly overdue: boolean;
}

@Component({
  selector: 'ld-queue-page',
  imports: [AppHeader, TicketCard, OperatorRow],
  templateUrl: './queue-page.html',
  styleUrl: './queue-page.scss',
})
export class QueuePage {
  private readonly store = inject(Store);
  private readonly now = inject(NowService).now;
  private readonly waiting = this.store.selectSignal(
    queueFeature.selectWaitingTickets,
  );
  private readonly inProgress = this.store.selectSignal(
    queueFeature.selectInProgressTickets,
  );

  protected readonly operatorsWithTickets = this.store.selectSignal(
    queueFeature.selectOperatorsWithTickets,
  );
  protected readonly closedCount = this.store.selectSignal(
    queueFeature.selectClosedCount,
  );

  protected readonly waitingViews = computed<TicketView[]>(() => {
    const now = this.now();
    return this.waiting().map((ticket) => ({
      ticket,
      elapsedMs: waitingMs(ticket, now),
      overdue: isOverdue(ticket, now),
    }));
  });

  protected readonly inProgressViews = computed<TicketView[]>(() => {
    const now = this.now();
    return this.inProgress().map((ticket) => ({
      ticket,
      elapsedMs: now - (ticket.assignedAt ?? now),
      overdue: false,
    }));
  });
}
```

Время ожидания и просрочку считают функции `waitingMs` и `isOverdue` (шаг 6.6); просрочка бывает только у ожидающих тикетов.

**Шаблон** — `queue-page.html`:

```html
<ld-app-header />
<div class="ld-container">
  <main class="board">
    <section class="column" aria-label="Waiting">
      <h2>
        Waiting
        <span class="count ld-numeric">{{ waitingViews().length }}</span>
      </h2>
      <div class="cards">
        @for (view of waitingViews(); track view.ticket.id) {
          <ld-ticket-card
            [ticket]="view.ticket"
            [elapsedMs]="view.elapsedMs"
            [overdue]="view.overdue"
          />
        } @empty {
          <p class="empty-note">No one is waiting.</p>
        }
      </div>
    </section>
    <section class="column" aria-label="In progress">
      <h2>
        In progress
        <span class="count ld-numeric">{{ inProgressViews().length }}</span>
      </h2>
      <div class="cards">
        @for (view of inProgressViews(); track view.ticket.id) {
          <ld-ticket-card
            [ticket]="view.ticket"
            [elapsedMs]="view.elapsedMs"
            [overdue]="view.overdue"
          />
        } @empty {
          <p class="empty-note">No tickets in progress.</p>
        }
      </div>
    </section>
    <aside class="panel" aria-label="Operators">
      <h2>Operators</h2>
      <div>
        @for (row of operatorsWithTickets(); track row.operator.id) {
          <ld-operator-row [operator]="row.operator" [ticket]="row.ticket" />
        }
      </div>
      <p class="closed">
        Closed <span class="ld-numeric">{{ closedCount() }}</span>
      </p>
    </aside>
  </main>
</div>
```

**Стили** — `queue-page.scss`:

```scss
.board {
  display: grid;
  grid-template-columns: 1fr 1fr 320px;
  gap: var(--space-6);
  align-items: start;
  padding: var(--space-6);
}

.column {
  display: grid;
  gap: var(--space-2);

  h2 {
    display: flex;
    gap: var(--space-2);
    align-items: baseline;
  }
}

.count {
  color: var(--color-ink-muted);
  font-weight: var(--font-weight-regular);
}

.cards {
  display: grid;
  gap: var(--space-2);
}

.empty-note {
  margin: 0;
  color: var(--color-ink-muted);
}

.panel {
  padding: var(--space-4);
  background: var(--color-surface);
  border: var(--border);
  border-radius: var(--radius-m);
}

.closed {
  margin: var(--space-3) 0 0;
  color: var(--color-ink-muted);
}

@media (max-width: 1024px) {
  .board {
    grid-template-columns: 1fr 1fr;
  }

  .panel {
    grid-column: 1 / -1;
  }
}

@media (max-width: 720px) {
  .board {
    grid-template-columns: 1fr;
  }
}
```

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.20, файл `app/queue/queue-page.spec.ts`.

**Выполнено 2026-12-18.** Тесты: 2.

---

## 7.21. Действия супервайзера.

Файлы — `app/queue/queue-page.ts`, `.html`, `.scss`.

**Описание:** P15.

**Код** — `queue-page.ts`:

```ts
import { Component, computed, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { AssignmentMode, Ticket } from '@livedesk/models';
import {
  isOverdue,
  QueuePageActions,
  queueFeature,
  waitingMs,
} from '@livedesk/queue';
import { AssignMenu, ModeSwitch, OperatorRow, TicketCard } from '@livedesk/ui';
import { AppHeader } from '../header/app-header';
import { NowService } from '../time/now.service';
import { SessionService } from '../session/session.service';

interface TicketView {
  readonly ticket: Ticket;
  readonly elapsedMs: number;
  readonly overdue: boolean;
}

@Component({
  selector: 'ld-queue-page',
  imports: [AppHeader, TicketCard, OperatorRow, ModeSwitch, AssignMenu],
  templateUrl: './queue-page.html',
  styleUrl: './queue-page.scss',
})
export class QueuePage {
  private readonly store = inject(Store);
  private readonly now = inject(NowService).now;
  private readonly role = inject(SessionService).role;
  private readonly waiting = this.store.selectSignal(
    queueFeature.selectWaitingTickets,
  );
  private readonly inProgress = this.store.selectSignal(
    queueFeature.selectInProgressTickets,
  );

  protected readonly operatorsWithTickets = this.store.selectSignal(
    queueFeature.selectOperatorsWithTickets,
  );
  protected readonly closedCount = this.store.selectSignal(
    queueFeature.selectClosedCount,
  );

  protected readonly isSupervisor = computed(
    () => this.role()?.role === 'supervisor',
  );
  protected readonly mode = this.store.selectSignal(
    queueFeature.selectAssignmentMode,
  );
  protected readonly isConnected = this.store.selectSignal(
    queueFeature.selectIsConnected,
  );
  protected readonly operators = this.store.selectSignal(
    queueFeature.selectAllOperators,
  );

  protected readonly waitingViews = computed<TicketView[]>(() => {
    const now = this.now();
    return this.waiting().map((ticket) => ({
      ticket,
      elapsedMs: waitingMs(ticket, now),
      overdue: isOverdue(ticket, now),
    }));
  });

  protected readonly inProgressViews = computed<TicketView[]>(() => {
    const now = this.now();
    return this.inProgress().map((ticket) => ({
      ticket,
      elapsedMs: now - (ticket.assignedAt ?? now),
      overdue: false,
    }));
  });

  protected setMode(mode: AssignmentMode): void {
    this.store.dispatch(QueuePageActions.setAssignmentMode({ mode }));
  }

  protected assign(ticketId: string, operatorId: string): void {
    this.store.dispatch(
      QueuePageActions.assignTicket({ ticketId, operatorId }),
    );
  }
}
```

**Шаблон** — `queue-page.html`:

```html
<ld-app-header />
<div class="ld-container">
  @if (isSupervisor()) {
    <div class="toolbar">
      <span>Assignment</span>
      <ld-mode-switch
        [mode]="mode()"
        [disabled]="!isConnected()"
        (modeChange)="setMode($event)"
      />
    </div>
  }
  <main class="board">
    <section class="column" aria-label="Waiting">
      <h2>
        Waiting
        <span class="count ld-numeric">{{ waitingViews().length }}</span>
      </h2>
      <div class="cards">
        @for (view of waitingViews(); track view.ticket.id) {
          <ld-ticket-card
            [ticket]="view.ticket"
            [elapsedMs]="view.elapsedMs"
            [overdue]="view.overdue"
          >
            @if (isSupervisor()) {
              <ld-assign-menu
                [operators]="operators()"
                [disabled]="!isConnected()"
                (assign)="assign(view.ticket.id, $event)"
              />
            }
          </ld-ticket-card>
        } @empty {
          <p class="empty-note">No one is waiting.</p>
        }
      </div>
    </section>
    <section class="column" aria-label="In progress">
      <h2>
        In progress
        <span class="count ld-numeric">{{ inProgressViews().length }}</span>
      </h2>
      <div class="cards">
        @for (view of inProgressViews(); track view.ticket.id) {
          <ld-ticket-card
            [ticket]="view.ticket"
            [elapsedMs]="view.elapsedMs"
            [overdue]="view.overdue"
          />
        } @empty {
          <p class="empty-note">No tickets in progress.</p>
        }
      </div>
    </section>
    <aside class="panel" aria-label="Operators">
      <h2>Operators</h2>
      <div>
        @for (row of operatorsWithTickets(); track row.operator.id) {
          <ld-operator-row [operator]="row.operator" [ticket]="row.ticket" />
        }
      </div>
      <p class="closed">
        Closed <span class="ld-numeric">{{ closedCount() }}</span>
      </p>
    </aside>
  </main>
</div>
```

Назначать можно и в режиме `auto`: сервер это разрешает (`docs/messages.md`, раздел 4).

**Стили** — `queue-page.scss`:

```scss
.toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-6) 0;
}

.board {
  display: grid;
  grid-template-columns: 1fr 1fr 320px;
  gap: var(--space-6);
  align-items: start;
  padding: var(--space-6);
}

.column {
  display: grid;
  gap: var(--space-2);

  h2 {
    display: flex;
    gap: var(--space-2);
    align-items: baseline;
  }
}

.count {
  color: var(--color-ink-muted);
  font-weight: var(--font-weight-regular);
}

.cards {
  display: grid;
  gap: var(--space-2);
}

.empty-note {
  margin: 0;
  color: var(--color-ink-muted);
}

.panel {
  padding: var(--space-4);
  background: var(--color-surface);
  border: var(--border);
  border-radius: var(--radius-m);
}

.closed {
  margin: var(--space-3) 0 0;
  color: var(--color-ink-muted);
}

@media (max-width: 1024px) {
  .board {
    grid-template-columns: 1fr 1fr;
  }

  .panel {
    grid-column: 1 / -1;
  }
}

@media (max-width: 720px) {
  .board {
    grid-template-columns: 1fr;
  }
}
```

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.21, файл `app/queue/queue-page.spec.ts`.

**Выполнено 2026-12-18.** Тесты: 3.

---

## 7.22. Рабочее место оператора.

Файлы — `app/queue/operator-desk.ts`, `.html`, `.scss`, `app/queue/queue-page.ts`, `.html`.

**Описание:** `docs/how-it-works.md`, раздел 7, «Экран очереди»; P15.

**Код** — `operator-desk.ts`:

```ts
import { Component, computed, inject, input } from '@angular/core';
import { Store } from '@ngrx/store';
import { Ticket } from '@livedesk/models';
import { OperatorPanelActions, queueFeature } from '@livedesk/queue';
import { SettableStatus, StatusSwitch, TicketCard } from '@livedesk/ui';
import { NowService } from '../time/now.service';

@Component({
  selector: 'ld-operator-desk',
  imports: [TicketCard, StatusSwitch],
  templateUrl: './operator-desk.html',
  styleUrl: './operator-desk.scss',
})
export class OperatorDesk {
  readonly operatorId = input.required<string>();

  private readonly store = inject(Store);
  private readonly now = inject(NowService).now;
  private readonly operators = this.store.selectSignal(
    queueFeature.selectOperatorEntities,
  );
  private readonly tickets = this.store.selectSignal(
    queueFeature.selectTicketEntities,
  );

  protected readonly isConnected = this.store.selectSignal(
    queueFeature.selectIsConnected,
  );
  protected readonly synced = this.store.selectSignal(
    queueFeature.selectSynced,
  );
  protected readonly operator = computed(
    () => this.operators()[this.operatorId()] ?? null,
  );
  protected readonly ticket = computed<Ticket | null>(() => {
    const ticketId = this.operator()?.currentTicketId;
    if (!ticketId) return null;
    return this.tickets()[ticketId] ?? null;
  });
  protected readonly elapsedMs = computed(() => {
    const now = this.now();
    return now - (this.ticket()?.assignedAt ?? now);
  });

  protected setStatus(status: SettableStatus): void {
    this.store.dispatch(OperatorPanelActions.setStatus({ status }));
  }

  protected close(ticketId: string): void {
    this.store.dispatch(OperatorPanelActions.closeTicket({ ticketId }));
  }
}
```

`SettableStatus` (шаг 7.14) и `SettableOperatorStatus` (шаг 6.2) — один и тот же тип.

**Шаблон** — `operator-desk.html`:

```html
<section class="desk">
  <h2>Your desk</h2>
  @if (!synced()) {
    <p>Loading your desk…</p>
  } @else {
    @if (operator(); as operator) {
      <ld-status-switch
        [status]="operator.status"
        [disabled]="!isConnected()"
        (statusChange)="setStatus($event)"
      />
      @if (ticket(); as ticket) {
        <ld-ticket-card [ticket]="ticket" [elapsedMs]="elapsedMs()">
          <button
            class="ld-button ld-button--primary"
            [disabled]="!isConnected()"
            (click)="close(ticket.id)"
          >
            Close ticket
          </button>
        </ld-ticket-card>
      } @else {
        <p>
          No ticket right now. You’ll get the next one automatically or from the
          supervisor.
        </p>
      }
    } @else {
      <p>Operator not found. Use “Switch user” to choose again.</p>
    }
  }
</section>
```

**Стили** — `operator-desk.scss`:

```scss
:host {
  display: block;
  padding: var(--space-6) var(--space-6) 0;
}

.desk {
  display: grid;
  gap: var(--space-3);
  max-width: 480px;
  padding: var(--space-4);
  background: var(--color-surface);
  border: var(--border);
  border-radius: var(--radius-m);

  p {
    margin: 0;
    color: var(--color-ink-muted);
  }
}
```

**Код** — `queue-page.ts`:

```ts
import { Component, computed, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { AssignmentMode, Ticket } from '@livedesk/models';
import {
  isOverdue,
  QueuePageActions,
  queueFeature,
  waitingMs,
} from '@livedesk/queue';
import { AssignMenu, ModeSwitch, OperatorRow, TicketCard } from '@livedesk/ui';
import { AppHeader } from '../header/app-header';
import { OperatorDesk } from './operator-desk';
import { NowService } from '../time/now.service';
import { SessionService } from '../session/session.service';

interface TicketView {
  readonly ticket: Ticket;
  readonly elapsedMs: number;
  readonly overdue: boolean;
}

@Component({
  selector: 'ld-queue-page',
  imports: [
    AppHeader,
    TicketCard,
    OperatorRow,
    ModeSwitch,
    AssignMenu,
    OperatorDesk,
  ],
  templateUrl: './queue-page.html',
  styleUrl: './queue-page.scss',
})
export class QueuePage {
  private readonly store = inject(Store);
  private readonly now = inject(NowService).now;
  private readonly role = inject(SessionService).role;
  private readonly waiting = this.store.selectSignal(
    queueFeature.selectWaitingTickets,
  );
  private readonly inProgress = this.store.selectSignal(
    queueFeature.selectInProgressTickets,
  );

  protected readonly operatorsWithTickets = this.store.selectSignal(
    queueFeature.selectOperatorsWithTickets,
  );
  protected readonly closedCount = this.store.selectSignal(
    queueFeature.selectClosedCount,
  );

  protected readonly isSupervisor = computed(
    () => this.role()?.role === 'supervisor',
  );
  protected readonly operatorId = computed(() => {
    const role = this.role();
    return role?.role === 'operator' ? role.operatorId : null;
  });
  protected readonly mode = this.store.selectSignal(
    queueFeature.selectAssignmentMode,
  );
  protected readonly isConnected = this.store.selectSignal(
    queueFeature.selectIsConnected,
  );
  protected readonly operators = this.store.selectSignal(
    queueFeature.selectAllOperators,
  );

  protected readonly waitingViews = computed<TicketView[]>(() => {
    const now = this.now();
    return this.waiting().map((ticket) => ({
      ticket,
      elapsedMs: waitingMs(ticket, now),
      overdue: isOverdue(ticket, now),
    }));
  });

  protected readonly inProgressViews = computed<TicketView[]>(() => {
    const now = this.now();
    return this.inProgress().map((ticket) => ({
      ticket,
      elapsedMs: now - (ticket.assignedAt ?? now),
      overdue: false,
    }));
  });

  protected setMode(mode: AssignmentMode): void {
    this.store.dispatch(QueuePageActions.setAssignmentMode({ mode }));
  }

  protected assign(ticketId: string, operatorId: string): void {
    this.store.dispatch(
      QueuePageActions.assignTicket({ ticketId, operatorId }),
    );
  }
}
```

**Шаблон** — `queue-page.html`:

```html
<ld-app-header />
<div class="ld-container">
  @if (isSupervisor()) {
    <div class="toolbar">
      <span>Assignment</span>
      <ld-mode-switch
        [mode]="mode()"
        [disabled]="!isConnected()"
        (modeChange)="setMode($event)"
      />
    </div>
  }
  @if (operatorId(); as id) {
    <ld-operator-desk [operatorId]="id" />
  }
  <main class="board">
    <section class="column" aria-label="Waiting">
      <h2>
        Waiting
        <span class="count ld-numeric">{{ waitingViews().length }}</span>
      </h2>
      <div class="cards">
        @for (view of waitingViews(); track view.ticket.id) {
          <ld-ticket-card
            [ticket]="view.ticket"
            [elapsedMs]="view.elapsedMs"
            [overdue]="view.overdue"
          >
            @if (isSupervisor()) {
              <ld-assign-menu
                [operators]="operators()"
                [disabled]="!isConnected()"
                (assign)="assign(view.ticket.id, $event)"
              />
            }
          </ld-ticket-card>
        } @empty {
          <p class="empty-note">No one is waiting.</p>
        }
      </div>
    </section>
    <section class="column" aria-label="In progress">
      <h2>
        In progress
        <span class="count ld-numeric">{{ inProgressViews().length }}</span>
      </h2>
      <div class="cards">
        @for (view of inProgressViews(); track view.ticket.id) {
          <ld-ticket-card
            [ticket]="view.ticket"
            [elapsedMs]="view.elapsedMs"
            [overdue]="view.overdue"
          />
        } @empty {
          <p class="empty-note">No tickets in progress.</p>
        }
      </div>
    </section>
    <aside class="panel" aria-label="Operators">
      <h2>Operators</h2>
      <div>
        @for (row of operatorsWithTickets(); track row.operator.id) {
          <ld-operator-row [operator]="row.operator" [ticket]="row.ticket" />
        }
      </div>
      <p class="closed">
        Closed <span class="ld-numeric">{{ closedCount() }}</span>
      </p>
    </aside>
  </main>
</div>
```

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.22, файл `app/queue/operator-desk.spec.ts`.

**Выполнено 2026-12-18.** Тесты: 3.

---

## 7.23. Ручная проверка.

**Описание:** `docs/how-it-works.md`, раздел 7; P15.

Демо (`npx nx serve web`):
- Сделать: открыть `http://localhost:4200`. Проверить: открылся экран входа со списком из шести операторов.
- Сделать: войти супервайзером. Проверить: тикеты появляются в «Waiting», назначаются автоматически и закрываются; время на карточках идёт; запал растёт и желтеет.
- Сделать: переключить режим на `Manual`. Проверить: тикеты копятся в «Waiting», у просроченных красная рамка.
- Сделать: назначить тикет через «Assign». Проверить: тикет перешёл в «In progress», у оператора статус `Busy`.
- Сделать: «Switch user», войти оператором с тикетом. Проверить: на «Your desk» его тикет и кнопка «Close ticket».
- Сделать: закрыть тикет, потом выбрать `On break`. Проверить: статус сменился, оператору не назначают новых тикетов, симулятор его не трогает.
- Сделать: перезагрузить страницу. Проверить: открылся экран очереди под тем же оператором.

Сервер (`npx nx serve server` и `npx nx serve web --configuration=server`):
- Сделать: повторить вход и назначение. Проверить: всё работает так же.
- Сделать: остановить сервер. Проверить: индикатор `Reconnecting…` мигает, все кнопки действий выключены (P15).
- Сделать: запустить сервер снова. Проверить: индикатор `Connected`, данные обновились, кнопки включились.

Клавиатура:
- Сделать: пройти экран очереди клавишами Tab и Enter, в меню «Assign» — стрелками. Проверить: фокус виден на каждой кнопке, оператор назначается с клавиатуры.

**Тесты:** нет (ручная проверка).

**Выполнено 2026-12-18.** Этап 7 завершён.

---

## 7.24. Меню назначения выключается вместе с соединением.

Найдено на код-ревью этапа 7. Файлы — `lib/assign-menu/assign-menu.html`, `.scss`, `.spec.ts`.

**Описание:** P15.

**Ошибка:** `disabled` выключает только кнопку «Assign». Если меню уже открыто и соединение пропало, пункты меню остаются рабочими: выбор оператора отправляет команду, которую транспорт без соединения выбрасывает, и юзер ничего не видит.

**Шаблон** — `assign-menu.html`, пункт меню:

```html
<button
  cdkMenuItem
  [cdkMenuItemDisabled]="disabled()"
  (cdkMenuItemTriggered)="assign.emit(operator.id)"
>
  {{ operator.name }}
</button>
```

**Стили** — `assign-menu.scss`, внутри `.menu button`:

```scss
// Turned off while there is no connection (P15)
&[aria-disabled='true'] {
  opacity: 0.45;
  cursor: not-allowed;
}
```

**Тесты:** по чеклисту `docs/testing-stage-7.md`, шаг 7.24, файл `lib/assign-menu/assign-menu.spec.ts`.

**Выполнено 2026-12-18.** Тесты: 1.

---

## 7.25. Мелкие правки после код-ревью.

Файлы — `app/queue/operator-desk.html`, `app/login/login-page.ts`, `.html`, `.scss`, `libs/ui/src/lib/format-duration.ts`.

**Рабочее место оператора** — фраза про следующий тикет только для свободного оператора: на перерыве и офлайн новых тикетов не будет. В `operator-desk.html` ветка «нет тикета» делится на две:

```html
@if (ticket(); as ticket) {
  <!-- card with the Close ticket button, unchanged -->
} @else if (operator.status === 'online') {
  <p>
    No ticket right now. You’ll get the next one automatically or from the
    supervisor.
  </p>
} @else {
  <p>No ticket right now. Go online to get tickets.</p>
}
```

**Экран входа** — индикатор соединения рядом с заголовком «Operators»: без сервера юзер видит, почему список не загружается.

`login-page.ts`:
- в `imports` добавить `ConnectionIndicator`
- новое поле:

```ts
protected readonly connectionState = this.store.selectSignal(
  queueFeature.selectConnectionState,
);
```

`login-page.html` — вместо `<h2>Operators</h2>`:

```html
<div class="operators-title">
  <h2>Operators</h2>
  <ld-connection-indicator [state]="connectionState()" />
</div>
```

`login-page.scss`:

```scss
.operators-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}
```

**`formatDuration`** — `totalSeconds` уже целое, `Math.floor` для секунд лишний: `const seconds = totalSeconds % 60;`.

**Тесты:** нет (видно в браузере; поведение `formatDuration` не меняется, его тесты из шага 7.11 остаются).

**Выполнено 2026-12-18.**
