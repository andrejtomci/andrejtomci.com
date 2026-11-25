import { test, expect } from 'vitest';
import {
  byDateDesc, workTitle, plural, hostLabel, readingMinutes, splitHeadline, writeupLinks, yearSpan, monthLabel, listJoin, cveSummary, newTab,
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
test('monthLabel', () => {
  expect([monthLabel('2026-11'), monthLabel('2026-03', true)]).toEqual(['Nov 2026', 'March 2026']);
});
test('listJoin', () => {
  expect([listJoin([]), listJoin(['a']), listJoin(['a', 'b']), listJoin(['a', 'b', 'c'])]).toEqual(['', 'a', 'a and b', 'a, b and c']);
});
test('cveSummary counts only CVEs and lists featured or most frequent products', () => {
  const list = [
    { id: 'CVE-2026-1', date: '2026-05', product: 'Vim' },
    { id: 'CVE-2026-2', date: '2026-03', product: 'Gitea' },
    { id: 'CVE-2026-3', date: '2026-09', product: 'Gitea' },
    { id: 'GHSA-w996-f2wq-x9c6', date: '2026-01', product: 'Argo CD' },
  ];
  expect(cveSummary(list)).toBe('3 CVEs since March 2026, in Gitea and Vim.');
  expect(cveSummary(list, ['Vim'])).toBe('3 CVEs since March 2026, in Vim and others.');
  expect(cveSummary(list, [], 1)).toBe('3 CVEs since March 2026, in Gitea and others.');
  expect(cveSummary([{ id: 'none-1', date: '2026-01', product: 'X' }])).toBe('');
});
test('newTab opens only external links in a new tab', () => {
  expect(newTab('https://github.com/a')).toEqual({ target: '_blank', rel: 'noopener' });
  expect([newTab('/writeups/a/'), newTab('#talks'), newTab('mailto:a@b.c')]).toEqual([{}, {}, {}]);
});
