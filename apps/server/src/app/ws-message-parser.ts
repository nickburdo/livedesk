import { Logger } from '@nestjs/common';

type WsFrame = string | Buffer | ArrayBuffer | Buffer[];
type ParsedFrame = { event: 'client.message'; data: unknown } | undefined;

const logger = new Logger('WsMessageParser');

export function parseWsFrame(frame: WsFrame): ParsedFrame {
  const frameString = frame.toString();
  try {
    const frameJson = JSON.parse(frameString);
    return {
      event: 'client.message',
      data: frameJson,
    };
  } catch {
    logger.warn(`invalid JSON: ${JSON.stringify(frameString.slice(0, 200))}`);
  }
}
