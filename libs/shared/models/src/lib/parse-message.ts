import * as z from 'zod';
import { ServerEvent } from './server-event';
import { ClientCommand } from './client-command';

export function parseServerEvent(
  value: unknown,
): z.ZodSafeParseResult<ServerEvent> {
  return ServerEvent.safeParse(value);
}

export function parseClientCommand(
  value: unknown,
): z.ZodSafeParseResult<ClientCommand> {
  return ClientCommand.safeParse(value);
}
