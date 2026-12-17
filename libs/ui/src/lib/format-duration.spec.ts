import { formatDuration } from './format-duration';

describe('FormatDuration', () => {
  const MS_TEXT = [
    { ms: 0, text: '0:00' },
    { ms: 59_999, text: '0:59' },
    { ms: 60_000, text: '1:00' },
    { ms: 605_000, text: '10:05' },
    { ms: 3_600_000, text: '1:00:00' },
    { ms: 3_725_000, text: '1:02:05' },
    { ms: -5_000, text: '0:00' },
  ];
  it.each(MS_TEXT)('$ms ms is $text', ({ ms, text }) => {
    expect(formatDuration(ms)).toBe(text);
  });
});
