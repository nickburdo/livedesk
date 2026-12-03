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
- **Highcharts** (`highcharts-angular`) for the dashboard
- **NestJS** WebSocket gateway as the fake backend
- **Nx** monorepo
- **TypeScript** in strict mode
- **Testing**: unit tests with the workspace's configured runner (Jest or Vitest), e2e with Playwright

---

## Repository structure

```
apps/
  web/        Angular operator & supervisor panel
  mobile/     Ionic + Capacitor operator app
  server/     NestJS WebSocket gateway + fake event generator
libs/
  shared/models/    Domain types and socket event union (no Angular imports)
  shared/realtime/  SocketTransport interface + WebSocket and Demo implementations
  queue/            NgRx Store: tickets & operators
  chat/             NgRx SignalStore: conversations & messages
  ui/               Presentational components
```

Dependency rules:
- `apps/*` may import from `libs/*`. `libs/*` never import from `apps/*`.
- `libs/shared/models` has zero framework dependencies.
- `libs/ui` contains presentational components only: no store, no services with side effects.
- Respect Nx module boundaries. Do not add deep imports into another library's internals.

---

## Angular conventions

- Standalone components only. No NgModules.
- `ChangeDetectionStrategy.OnPush` everywhere (or zoneless, if enabled for the app).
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
- Two implementations: `WebSocketTransport` (real server) and `DemoTransport` (in-browser simulator). The app must not know which one it uses; select it via DI config.
- Every event is part of a typed discriminated union in `libs/shared/models` (e.g. `{ type: 'ticket.created', payload: Ticket }`). No untyped messages.
- Reconnect with exponential backoff and a max delay. Expose connection state (`connected` / `reconnecting` / `offline`) as a signal for the UI.
- On reconnect, request a fresh snapshot to resync state.
- Server (`apps/server`) and client share event types from `libs/shared/models`.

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

- Unit tests for: reducers, selectors, effects (with mocked transport), SignalStore methods, and the reconnect logic.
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

---

## Git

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
