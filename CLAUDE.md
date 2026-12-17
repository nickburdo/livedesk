# CLAUDE.md — LiveDesk

Real-time support desk: live ticket queue, operator chat, live dashboard, and an Ionic operator app.
This is a portfolio project. Code quality, clarity, and explainable architecture matter more than feature count.

See `docs/PROJECT_PLAN.md` for scope and roadmap.

---

## Workflow

- **Plan first.** Before writing code for any non-trivial task, write a short plan: files to touch, state changes, events involved, tests to add. Wait for approval.
- **Small steps.** One feature or refactor per change. Keep diffs reviewable.
- **Ask, don't guess.** If a requirement is ambiguous, ask instead of inventing behavior.
- **Verify.** After changes, run lint, type-check, and the affected tests. Do not report a task as done if anything fails.
- **Use current APIs.** Angular and NgRx evolve fast. When unsure about an API, check the official docs (Context7 MCP if available) instead of relying on memory.

---

## Stack

- **Angular** (latest stable): standalone components, Signals, new control flow
- **NgRx**: `@ngrx/store`, `@ngrx/effects`, `@ngrx/entity` for the queue; `@ngrx/signals` (SignalStore) for chat
- **RxJS** for transport and effects only
- **Ionic + Capacitor** for the mobile operator app
- **Charting library** for the dashboard: a third-party library, chosen when the dashboard is planned (candidates: Apache ECharts, Chart.js, Highcharts)
- **NestJS** WebSocket gateway as the fake backend
- **Nx** monorepo
- **TypeScript** in strict mode
- **Testing**: unit tests with Vitest across the repo: `vitest-angular` for Angular projects (`@angular/build:unit-test` in apps, its Nx wrapper `@nx/angular:unit-test` in libraries), so Angular libraries are buildable; `@nx/vitest` for the NestJS app and TypeScript libraries. e2e with Playwright

---

## Repository structure

```
apps/
  web/        Angular operator & supervisor panel
  mobile/     Ionic + Capacitor operator app
  server/     NestJS WebSocket gateway, a thin wrapper around the desk engine
libs/
  shared/models/    Domain zod schemas, inferred types and socket event union (no Angular imports)
  shared/desk-engine/  Framework-free desk engine: server-side domain logic and simulation,
                       shared by apps/server and DemoTransport
  shared/realtime/  SocketTransport interface + WebSocket and Demo implementations
  queue/            NgRx Store: tickets & operators
  chat/             NgRx SignalStore: conversations & messages
  ui/               Presentational components
```

Dependency rules:
- `apps/*` may import from `libs/*`. `libs/*` never import from `apps/*`.
- `libs/shared/models` has zero framework dependencies (no Angular, no NestJS, no NgRx, no RxJS); its only dependency is `zod`.
- `libs/shared/desk-engine` has zero framework dependencies (no Angular, no NestJS, no NgRx, no RxJS) and depends only on `libs/shared/models`.
- Module boundaries are enforced with Nx project tags and the `enforce-module-boundaries` lint rule.
- `libs/ui` contains presentational components only: no store, no services with side effects.
- Respect Nx module boundaries. Do not add deep imports into another library's internals.

---

## Angular conventions

- Standalone components only. No NgModules.
- Apps are zoneless: zone.js is not loaded, and `provideZoneChangeDetection()` is never used.
- `OnPush` everywhere. It is the default in Angular 22+, so components do not set `changeDetection`; `ChangeDetectionStrategy.Eager` is never used.
- Any state shown in a template lives in a signal (or comes from `store.selectSignal()` / `toSignal()`). Without zone.js, assigning a plain field in an async callback does not update the view.
- Use `inject()` instead of constructor injection.
- Use signal APIs: `input()`, `input.required()`, `output()`, `model()`, `viewChild()`.
- Use built-in control flow: `@if`, `@for` (always with `track`), `@switch`, `@defer`.
- Local UI state lives in `signal()`; derived values in `computed()`.
- `effect()` only for side effects that touch the outside world (DOM, storage, logging). Never use `effect()` to sync one signal into another — use `computed()`.
- No manual `subscribe()` in components. Use `store.selectSignal()` or `toSignal()`.
- Templates stay simple: no complex expressions or method calls with logic in templates.
- One component per file. Keep components small; extract presentational parts into `libs/ui`.

---

## State management

### Queue — classic NgRx Store (`libs/queue`)
- Tickets and operators are entities (`@ngrx/entity`).
- Actions are grouped with `createActionGroup` and named by source, e.g. `[Socket] Ticket Created`, `[Queue Page] Assign Ticket`.
- Reducers are pure. No side effects, no dates generated inside reducers.
- All derived data goes through selectors. Components read via `store.selectSignal(selector)`.
- Socket events enter the store only through effects.

**Why Store here:** the queue is global, shared by several screens and the mobile app, driven by a stream of server events, and benefits from Redux DevTools and explicit action history.

### Chat — NgRx SignalStore (`libs/chat`)
- One SignalStore per conversation scope, provided at the chat feature level.
- Use `withState`, `withComputed`, `withMethods`; async work via `rxMethod`.
- Optimistic sending: a message is added with status `sending`, then confirmed or marked `failed` by the server ack.

**Why SignalStore here:** chat state is local to a feature, short-lived, and signal-native; it does not need global actions.

Keep the "why" explanations above in sync with the README.

---

## Realtime

- All realtime traffic goes through the `SocketTransport` interface in `libs/shared/realtime`.
- Transport is native WebSocket: `@nestjs/platform-ws` (`WsAdapter`) on the server, the browser `WebSocket` on the client. No Socket.IO.
- Two implementations: `WebSocketTransport` (real server) and `DemoTransport` (desk engine running in the browser). The app must not know which one it uses; the build configuration (`demo` / `server`) selects it via DI.
- Every message on the wire has the shape `{ event, data }` (the native `WsAdapter` format), e.g. `{ event: 'ticket.created', data: Ticket }`. Server events and client commands are typed discriminated unions in `libs/shared/models`, discriminated by `event`. No untyped messages; incoming messages are parsed from `unknown` with zod schemas. Schemas in `libs/shared/models` are the single source: types are inferred with `z.infer` and share the schema's name.
- The server (desk engine) is the source of truth. Clients send commands; state changes only in response to server events.
- Server-side logic (ticket generation, assignment, operator statuses, simulation) lives in `libs/shared/desk-engine`. `apps/server` and `DemoTransport` are thin wrappers around it, so demo and server modes behave identically.
- Reconnect with exponential backoff and a max delay. Expose connection state (`connected` / `reconnecting` / `offline`) as a signal for the UI.
- On connect and on every reconnect, the client identifies itself and requests a fresh snapshot; a snapshot fully replaces client state.
- The transport knows nothing about the domain; domain reactions to connection changes live in effects.
- Server (`apps/server`) and client share event types from `libs/shared/models`.
- Every message between client and server is documented in `docs/messages.md`. How the parts of the system work together is described in `docs/how-it-works.md`.

---

## TypeScript

- `strict: true`. No `any`. Use `unknown` and narrow it.
- Prefer `readonly` types and immutable updates.
- Discriminated unions over enums for event and status types.
- Exhaustive `switch` on unions with a `never` check.

---

## Styling

- SCSS, component-scoped styles.
- Design tokens (colors, spacing) as CSS custom properties in one place.
- The mobile app uses Ionic components; the web app does not depend on Ionic.

---

## Testing

- Unit tests are written together with the code of each step: a step is done only when its tests are done too.
- Test cases are listed in `docs/testing.md` (stage 3 and 7 checklists: `docs/testing-stage-3.md`, `docs/testing-stage-7.md`), one checklist per spec file. The checklist is written before the tests and kept in sync with them.
- Unit tests for: the desk engine, reducers, selectors, effects (with mocked transport), SignalStore methods, and the reconnect logic.
- Time, randomness and timers are injected, so tests never depend on the real clock or `Math.random`.
- Components: test behavior, not implementation details.
- e2e (Playwright) in demo mode: new ticket appears → assign → chat → close.
- Every bug fix gets a test that would have caught it.

---

## Commands

Prefer Nx commands. Typical:

```
npx nx serve web
npx nx serve server
npx nx test <project>
npx nx lint <project>
npx nx e2e web-e2e
npx nx affected -t lint test build
```

Check `nx show projects` for the actual project names before running commands.

The user-facing command reference is `docs/console-commands.md`; keep it in sync when commands or projects change.

---

## Git

- The main branch is `main`. Each plan stage is developed in its own branch from `main`.
- Conventional commits: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`.
- Scope by area: `feat(queue): ...`, `fix(realtime): ...`.
- Never commit secrets or `.env` files.

---

## Definition of done

- [ ] Plan was agreed before implementation
- [ ] Types are strict, no `any`
- [ ] Lint, type-check and affected tests pass
- [ ] New logic has tests
- [ ] Works in demo mode (no server)
- [ ] README updated if architecture or decisions changed
