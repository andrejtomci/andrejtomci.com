import { test, expect } from 'vitest';
import {
  byDateDesc, workTitle, plural, hostLabel, readingMinutes, splitHeadline, writeupLinks, yearSpan,
} from './sections';

test('byDateDesc mixes month and day dates and is stable', () => {
  const r = byDateDesc([{ date: '2025-02', n: 1 }, { date: '2026-08-14', n: 2 }, { date: '2026-08', n: 3 }, { date: '2025-02', n: 4 }]);
  expect(r.map(x => x.n)).toEqual([2, 3, 1, 4]);
});
test('workTitle', () => {
  expect([workTitle(true, true), workTitle(true, false), workTitle(false, true)]).toEqual(['Writing & tools', 'Writing', 'Tools']);
});
test('plural', () => {
  expect([plural(1, 'writeup'), plural(2, 'tool'), plural(4, 'entry', 'entries')]).toEqual(['1 writeup', '2 tools', '4 entries']);
});
test('hostLabel', () => {
  expect(hostLabel('https://github.com/a/b')).toBe('GitHub');
  expect(hostLabel('https://www.example.org/x')).toBe('example.org');
});
test('readingMinutes', () => {
  expect(readingMinutes('word '.repeat(10))).toBe(1);
  expect(readingMinutes('word '.repeat(441))).toBe(3);
});
test('splitHeadline', () => {
  expect(splitHeadline('I find the bugs before {attackers} do.')).toEqual({ before: 'I find the bugs before ', mark: 'attackers', after: ' do.' });
  expect(splitHeadline('No mark here')).toEqual({ before: 'No mark here', mark: '', after: '' });
});
test('writeupLinks maps CVEs and rejects unknown ids', () => {
  const m = writeupLinks(['CVE-2025-1001'], [{ slug: 'a', href: '/writeups/a/', cves: ['CVE-2025-1001'] }]);
  expect(m.get('CVE-2025-1001')).toBe('/writeups/a/');
  expect(() => writeupLinks(['CVE-2025-1001'], [{ slug: 'b', href: '/writeups/b/', cves: ['CVE-2025-9999'] }]))
    .toThrow('Writeup "b" lists unknown CVE CVE-2025-9999');
});
test('yearSpan', () => {
  expect([yearSpan(['2021-03', '2026-09', '2024-01']), yearSpan(['2025-01']), yearSpan([])]).toEqual(['2021–2026', '2025', '']);
});
