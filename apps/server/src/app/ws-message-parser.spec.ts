import { Logger } from '@nestjs/common';
import { parseWsFrame } from './ws-message-parser';
import { MockInstance } from 'vitest';

describe('WsMessageParser', () => {
  let warn: MockInstance;

  beforeEach(() => {
    warn = vi.spyOn(Logger.prototype, 'warn');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const JSON_FRAMES = [
    {
      name: 'command',
      frame: '{"event":"snapshot.request","data":null}',
      json: { event: 'snapshot.request', data: null },
    },
    {
      name: 'unknown event',
      frame: '{"event":"foo","data":1}',
      json: { event: 'foo', data: 1 },
    },
    {
      name: 'not an object',
      frame: '42',
      json: 42,
    },
  ];
  it.each(JSON_FRAMES)(
    'wraps any JSON frame as client.message: $name',
    ({ frame, json }) => {
      expect(parseWsFrame(frame)).toEqual({
        event: 'client.message',
        data: json,
      });
      expect(warn).not.toHaveBeenCalled();
    },
  );

  it('drops an invalid JSON frame and logs a warning', () => {
    expect(parseWsFrame('not json')).toBeUndefined();
    expect(warn).toHaveBeenCalledOnce();
  });

  it('logs an invalid frame on one line', () => {
    parseWsFrame('x\nfake entry');

    expect(warn).toHaveBeenCalledOnce();
    const [message] = warn.mock.calls[0];
    expect(message).not.toContain('\n');
    expect(message).toContain('\\n');
  });
});
