# LiveDesk

A real-time support desk: a live ticket queue for a supervisor and operators, built with Angular, NgRx and a NestJS WebSocket server.

![Supervisor view of the queue](docs/images/queue-supervisor.png)

![Operator desk](docs/images/operator-desk.png)

## Features (v1)

- **Live queue.** Customer tickets (calls and chats) arrive, wait, get assigned and are closed, all in real time. Waiting times tick every second, and a bar on each card fills up as the ticket approaches its SLA threshold.
- **Automatic and manual assignment.** In `Auto` mode the server assigns tickets to free operators. In `Manual` mode the supervisor assigns them from a menu.
- **Operator desk.** An operator sees their current ticket, closes it and switches their status: online, on break, offline.
- **Connection awareness.** An indicator shows `Connected` or `Reconnecting…`. Action buttons are turned off while there is no connection, and the client reconnects with exponential backoff.
- **Demo mode.** The whole desk runs in the browser without a server, with simulated customers and operators.

## Quick start

```bash
npm install
```

Demo mode, no server needed:

```bash
npx nx serve web
```

Open `http://localhost:4200` and sign in as the supervisor or as any operator.

Server mode, in two terminals:

```bash
npx nx serve server
npx nx serve web --configuration=server
```

The server listens on `ws://localhost:3000/ws`. Open several browser windows to see them stay in sync.

## Architecture

An Nx monorepo:

```
apps/
  web/                 Angular app for the supervisor and operators
  server/              NestJS WebSocket gateway, a thin wrapper around the desk engine
libs/
  shared/models/       zod schemas for the domain and for every message on the wire
  shared/desk-engine/  framework-free desk logic: tickets, assignment, statuses, simulation
  shared/realtime/     SocketTransport with WebSocket and demo implementations
  queue/               NgRx Store for tickets, operators and the connection
  ui/                  presentational components and design tokens
```

Module boundaries are enforced with Nx tags: `models` and `desk-engine` have no framework dependencies, and `ui` has no access to the store.

### Data flow

The server is the source of truth. A click never changes the screen directly: it sends a command, and the screen changes when the resulting event comes back.

```mermaid
flowchart LR
  screen[Screen] -->|action| cmdEffect[Command effect]
  cmdEffect -->|command| transport[SocketTransport]
  transport --> engine[Desk engine]
  engine -->|event| transport
  transport -->|event| sockEffect[Socket effect]
  sockEffect -->|action| reducer[Reducer]
  reducer --> selectors[Selectors]
  selectors -->|signals| screen
```

In server mode the engine runs in NestJS and the transport is a WebSocket. In demo mode the same engine runs in the browser behind the same `SocketTransport` interface. The app does not know which one it uses: the build configuration picks it through dependency injection.

## Key decisions

- **One engine for the server and the demo.** All desk logic lives in `libs/shared/desk-engine`, with no Angular or NestJS imports. The NestJS gateway and the demo transport only deliver commands and events, so both modes behave the same.
- **Native WebSocket, no Socket.IO.** The server uses `@nestjs/platform-ws`, the client uses the browser `WebSocket`. Reconnection with exponential backoff is written by hand and covered by tests.
- **A typed, validated contract.** Every message has the shape `{ event, data }`. Server events and client commands are discriminated unions described with zod schemas, and TypeScript types are inferred from them. Every incoming message is parsed from `unknown`, and invalid ones are dropped.
- **Snapshots on connect.** On every connect and reconnect the client identifies itself and requests a snapshot, which fully replaces its state. Commands are not buffered while offline.
- **Zoneless Angular.** zone.js is not loaded. Everything shown on screen is a signal, and components read the store through `selectSignal()`.
- **Classic NgRx Store for the queue.** The queue is global, shared by several screens and the mobile app, driven by a stream of server events, and benefits from Redux DevTools and explicit action history. The chat in v2 will use NgRx SignalStore, since its state is local to a feature and short-lived.

## Tech stack

Angular 22, NgRx 22 (store, effects, entity), Angular CDK, NestJS 12, Nx 24, zod 4, Vitest 4, TypeScript in strict mode.

## Testing

```bash
npx nx run-many -t lint test build
```

Unit tests cover the desk engine, reducers, selectors, effects, the transports with reconnection, and the components. Time, randomness and timers are injected, so no test depends on the real clock.

## Roadmap (v2)

- Operator chat with optimistic sending, on NgRx SignalStore
- Live dashboard with charts
- Ionic + Capacitor operator app
- End-to-end tests with Playwright
- Demo deployed to GitHub Pages
