# Протокол LiveDesk (v1)

Контракт обмена между клиентом (web-приложение) и движком (`libs/shared/desk-engine`).
Движок работает либо в NestJS-сервере (через WebSocket), либо в браузере внутри `DemoTransport`. Протокол в обоих случаях один и тот же.

Связанные документы: ADR-002, ADR-003, ADR-004, ADR-006 в `docs/decisions.md`; решения D1–D16 и P1–P21 в `docs/plans/v1-plan.md`.

---

## 1. Общие правила

- **Транспорт:** нативный WebSocket, текстовые JSON-сообщения. Авторизации нет.
- **Конверт:** каждое сообщение — объект с двумя полями:

  | Поле | Тип | Описание |
  |---|---|---|
  | `event` | string | Имя события или команды. Дискриминант union-типов. |
  | `data` | зависит от `event` | Данные. Если данных нет — `null`. |

- **Направления:** сервер шлёт **события** (раздел 4), клиент шлёт **команды** (раздел 5).
- **Источник истины — сервер.** Клиент не меняет состояние сам: он отправляет команду и ждёт события.
- **Время:** epoch-миллисекунды (`number`), время сервера.
- **Id:** строки, их генерирует движок. Клиент id не создаёт.
- **Некорректные сообщения.** Невалидный JSON, неизвестный `event`, неверная форма `data`: сообщение отбрасывается и логируется получателем, ответа нет. Это касается обеих сторон.
- **Нарушение правил.** Валидная команда, которую нельзя выполнить, получает ответ `command.rejected` (раздел 6).

---

## 2. Сущности

### 2.1. Ticket — обращение

| Поле | Тип | Описание |
|---|---|---|
| `id` | string | |
| `customerName` | string | Имя клиента. |
| `channel` | `'call'` \| `'chat'` | Канал обращения. |
| `priority` | `'low'` \| `'normal'` \| `'high'` | Приоритет. |
| `status` | `'waiting'` \| `'in_progress'` \| `'closed'` | Статус. |
| `createdAt` | number | Когда обращение появилось. |
| `assignedOperatorId` | string \| null | Назначенный оператор. |
| `assignedAt` | number \| null | Когда назначено. |
| `closedAt` | number \| null | Когда закрыто. |

Инварианты по статусу:

| `status` | `assignedOperatorId` | `assignedAt` | `closedAt` |
|---|---|---|---|
| `waiting` | null | null | null |
| `in_progress` | задан | задан | null |
| `closed` | задан | задан | задан |

Время ожидания обращения в статусе `waiting` = «сейчас» − `createdAt`. Возврат в очередь (`ticket.requeued`) `createdAt` не сбрасывает.

### 2.2. Operator — оператор

| Поле | Тип | Описание |
|---|---|---|
| `id` | string | |
| `name` | string | |
| `status` | `'online'` \| `'busy'` \| `'break'` \| `'offline'` | Статус. |
| `currentTicketId` | string \| null | Обращение в работе. |
| `idleSince` | number \| null | С какого момента свободен. |

Инварианты по статусу:

| `status` | `currentTicketId` | `idleSince` |
|---|---|---|
| `online` | null | задан |
| `busy` | задан | null |
| `break` | null | null |
| `offline` | null | null |

### 2.3. AssignmentMode — режим назначения

`'auto'` \| `'manual'`. Начальное значение — `'auto'`.

### 2.4. Snapshot — снимок состояния

| Поле | Тип | Описание |
|---|---|---|
| `tickets` | Ticket[] | Все обращения `waiting` и `in_progress` и не больше 200 последних `closed`. |
| `operators` | Operator[] | Все операторы. |
| `assignmentMode` | AssignmentMode | Текущий режим назначения. |

Клиент, получив снимок, **полностью заменяет** им своё состояние (P6).

### 2.5. SLA

Порог ожидания, после которого обращение `waiting` считается просроченным:

| Приоритет | Порог |
|---|---|
| `high` | 30 с |
| `normal` | 60 с |
| `low` | 120 с |

Просрочку вычисляет клиент. Сервер её не сообщает.

---

## 3. Сессии и роли

Сессия — одно WebSocket-соединение (в демо-режиме — один экземпляр `DemoTransport`).

| Роль | Данные | Может |
|---|---|---|
| нет (не identified) | — | только `session.identify` и `snapshot.request` |
| `supervisor` | — | `ticket.assign`, `assignment.set-mode` |
| `operator` | `operatorId` | `ticket.close`, `operator.set-status` (только для себя) |

Правила:
- `session.identify` можно отправлять повторно. Новая роль заменяет прежнюю (это и есть «сменить пользователя»).
- Оператор считается **управляемым человеком**, пока жива хотя бы одна сессия с его `operatorId` (P21). Пока это так, движок его не симулирует.
- Когда закрывается последняя такая сессия — обрывом соединения или сменой роли — начинается **грейс-период 30 с** (P10):
  - если за это время приходит `session.identify` с тем же `operatorId`, ничего не меняется;
  - иначе: если у оператора было обращение, оно возвращается в очередь (`ticket.requeued`); оператор переходит в `offline` (`operator.status-changed`); его снова симулирует движок.
- Сессии супервайзера на симуляцию не влияют.

---

## 4. События сервера → клиент

Адресат: **все** — каждая подключённая сессия, в том числе без роли; **отправитель** — только сессия, приславшая команду.

| `event` | `data` | Адресат | Когда |
|---|---|---|---|
| `snapshot` | Snapshot | отправитель | Ответ на `snapshot.request`. |
| `ticket.created` | Ticket (`waiting`) | все | Появилось новое обращение. |
| `ticket.assigned` | Ticket (`in_progress`) | все | Обращение назначено вручную или автоматически. |
| `ticket.requeued` | Ticket (`waiting`) | все | Обращение вернулось в очередь (грейс-период истёк). |
| `ticket.closed` | Ticket (`closed`) | все | Обращение закрыто. |
| `operator.status-changed` | Operator | все | Изменился статус или текущее обращение оператора. |
| `assignment.mode-changed` | `{ mode: AssignmentMode }` | все | Изменился режим назначения. |
| `command.rejected` | `{ command, reason }` | отправитель | Команду нельзя выполнить (раздел 6). |

Правила:
- `data` событий об обращениях и операторах — **полная** сущность в новом состоянии, а не разница. Клиент заменяет сущность целиком.
- Одно изменение может породить несколько событий. Они отправляются подряд в фиксированном порядке: **сначала событие обращения, затем событие оператора**. Между ними состояние клиента ненадолго несогласовано (обращение уже назначено, оператор ещё `online`). Это допустимо.
- События симулируемых операторов ничем не отличаются от событий живых.

---

## 5. Команды клиент → сервер

| `event` | `data` | Роль | Успех (события) |
|---|---|---|---|
| `session.identify` | `{ role: 'supervisor' }` или `{ role: 'operator', operatorId }` | любая | Событий нет. |
| `snapshot.request` | `null` | любая | `snapshot` отправителю. |
| `ticket.assign` | `{ ticketId, operatorId }` | `supervisor` | `ticket.assigned`, затем `operator.status-changed` (→ `busy`). |
| `ticket.close` | `{ ticketId }` | `operator` | `ticket.closed`, затем `operator.status-changed` (→ `online`); затем, возможно, автоназначение. |
| `operator.set-status` | `{ status: 'online' \| 'break' \| 'offline' }` | `operator` | `operator.status-changed`; при переходе в `online` — возможно, автоназначение. |
| `assignment.set-mode` | `{ mode: AssignmentMode }` | `supervisor` | `assignment.mode-changed`; при переходе в `auto` — возможно, автоназначение. |

Правила:
- Команда без изменений — `operator.set-status` на текущий статус, `assignment.set-mode` на текущий режим — выполняется без событий и без отказа.
- `operator.set-status` со статусом `busy` — некорректное сообщение: отбрасывается (раздел 1), а не отклоняется.
- Команды, отправленные без соединения, клиент не буферизует (P15).

---

## 6. Отказы

`command.rejected` содержит:

| Поле | Тип | Описание |
|---|---|---|
| `command` | string | `event` отклонённой команды. |
| `reason` | RejectionReason | Причина. |

Причины (`RejectionReason`) и когда они возникают:

| `reason` | Команды | Условие |
|---|---|---|
| `not-identified` | `ticket.*`, `operator.set-status`, `assignment.set-mode` | Сессия ещё не отправила `session.identify`. |
| `forbidden-for-role` | `ticket.assign`, `ticket.close`, `operator.set-status`, `assignment.set-mode` | Роль сессии не допускает команду (раздел 3). |
| `operator-not-found` | `session.identify`, `ticket.assign` | Оператора с таким id нет. |
| `ticket-not-found` | `ticket.assign`, `ticket.close` | Обращения с таким id нет. |
| `ticket-not-waiting` | `ticket.assign` | Обращение не в статусе `waiting`. |
| `operator-not-online` | `ticket.assign` | Оператор не в статусе `online`. |
| `ticket-not-in-progress` | `ticket.close` | Обращение не в статусе `in_progress`. |
| `not-assigned-operator` | `ticket.close` | Обращение назначено другому оператору. |
| `operator-busy` | `operator.set-status` | Оператор в `busy`: сначала нужно закрыть обращение. |

Если нарушено несколько условий, возвращается первая причина в порядке этой таблицы.

---

## 7. Автоназначение

Работает только в режиме `auto` (P8, P9).

**Когда проверяется:**
- появилось обращение `waiting` (`ticket.created`, `ticket.requeued`);
- оператор перешёл в `online` (закрыл обращение или сменил статус);
- режим переключился в `auto`.

**Что делает.** Пока есть и обращение `waiting`, и оператор `online`:
1. Выбирается обращение: наивысший приоритет, среди равных — самое раннее `createdAt`.
2. Выбирается оператор: самое раннее `idleSince` (простаивает дольше всех).
3. Назначение — те же изменения и события, что при `ticket.assign`.

---

## 8. Типовые последовательности

**Первое подключение (экран входа, роли нет)**
1. Соединение установлено.
2. Клиент → `snapshot.request`.
3. Сервер → `snapshot`. Клиент показывает список операторов.

**Вход оператором**
1. Клиент → `session.identify` `{ role: 'operator', operatorId }`.
2. Клиент → `snapshot.request`.
3. Сервер → `snapshot`. Дальше — поток событий «всем».

**Переподключение после обрыва**
1. Клиент: `reconnecting`, попытки с backoff (P14).
2. Соединение восстановлено, клиент: `connected`.
3. Если сессия есть: клиент → `session.identify` с той же ролью (P17).
4. Клиент → `snapshot.request`.
5. Сервер → `snapshot`. Клиент полностью заменяет состояние.

**Ручное назначение**
1. Супервайзер → `ticket.assign` `{ ticketId, operatorId }`.
2. Сервер → всем: `ticket.assigned`, затем `operator.status-changed` (`busy`).
3. Если правило нарушено: сервер → супервайзеру `command.rejected`.

**Закрытие обращения в режиме `auto`**
1. Оператор → `ticket.close` `{ ticketId }`.
2. Сервер → всем: `ticket.closed`, `operator.status-changed` (`online`).
3. Если в очереди есть обращения: `ticket.assigned`, `operator.status-changed` (`busy`).
