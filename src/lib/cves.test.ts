import { test, expect } from 'vitest';
import {
  severityFromCvss, searchText, compareNew, filterAndSort, paginate, pageWindow, VULN_ID, NO_ID, publicId, vulnCountLabel,
  type CveRecord, type CveQuery,
} from './cves';

test('VULN_ID accepts CVE and GHSA ids only', () => {
  expect(['CVE-2026-9795', 'CVE-2026-109618', 'GHSA-w996-f2wq-x9c6'].every((id) => VULN_ID.test(id))).toBe(true);
  expect(['CVE-2026-123', 'GHSA-w996-f2wq', 'GHSA-W996-F2WQ-X9C6', 'GHSA-aaaa-bbbb-1111', 'cve-2026-9795'].some((id) => VULN_ID.test(id))).toBe(false);
});

test('vulnCountLabel counts GHSA ids separately', () => {
  expect(vulnCountLabel(['CVE-2026-1'])).toBe('1 CVE');
  expect(vulnCountLabel(['CVE-2026-1', 'CVE-2026-2'])).toBe('2 CVEs');
  expect(vulnCountLabel(['CVE-2026-1', 'CVE-2026-2', 'GHSA-w996-f2wq-x9c6'])).toBe('2 CVEs and 1 GitHub advisory');
  expect(vulnCountLabel(['CVE-2026-1', 'GHSA-w996-f2wq-x9c6', 'GHSA-xxxx-yyyy-zzzz'])).toBe('1 CVE and 2 GitHub advisories');
  expect(vulnCountLabel(['CVE-2026-1', 'none-1'])).toBe('1 CVE and 1 credited fix');
  expect(vulnCountLabel(['CVE-2026-1', 'GHSA-w996-f2wq-x9c6', 'none-1', 'none-2'])).toBe('1 CVE, 1 GitHub advisory and 2 credited fixes');
});

test('publicId hides internal ids of entries without a CVE or advisory', () => {
  expect([publicId('CVE-2026-9795'), publicId('GHSA-w996-f2wq-x9c6'), publicId('none-4')])
    .toEqual(['CVE-2026-9795', 'GHSA-w996-f2wq-x9c6', undefined]);
  expect(NO_ID.test('none-4')).toBe(true);
});

const rec = (id: string, date: string, cvss: number, extra = ''): CveRecord =>
  ({ id, date, cvss, search: searchText(id, extra) });

test('severity bands', () => {
  expect([10, 9.0, 8.9, 7.0, 6.9, 4.0, 3.9, 0.1].map(severityFromCvss))
    .toEqual(['Critical', 'Critical', 'High', 'High', 'Medium', 'Medium', 'Low', 'Low']);
});
test('searchText lowercases and skips empties', () => {
  expect(searchText('CVE-2024-1003', 'Example-HTTP', undefined, 'Rust', '')).toBe('cve-2024-1003 example-http rust');
});
const all: CveQuery = { year: 'all', q: '', sort: 'new' };
const list = [rec('CVE-2023-1001', '2023-10', 6.1, 'cms'), rec('CVE-2025-1002', '2025-09', 9.8, 'example-xml'),
              rec('CVE-2024-1003', '2024-11', 8.1, 'example-http'), rec('CVE-2025-1004', '2025-04', 9.8, 'router')];
test('newest first by default', () => {
  expect(filterAndSort(list, all).map(r => r.id)).toEqual(['CVE-2025-1002', 'CVE-2025-1004', 'CVE-2024-1003', 'CVE-2023-1001']);
});
test('cvss sort breaks ties newest first', () => {
  expect(filterAndSort(list, { ...all, sort: 'cvss' }).map(r => r.id)).toEqual(['CVE-2025-1002', 'CVE-2025-1004', 'CVE-2024-1003', 'CVE-2023-1001']);
});
test('filters combine', () => {
  expect(filterAndSort(list, { ...all, year: '2025', q: 'router' }).map(r => r.id)).toEqual(['CVE-2025-1004']);
});
test('search trims, ignores case, matches id fragments', () => {
  expect(filterAndSort(list, { ...all, q: '  Example-HTTP ' }).map(r => r.id)).toEqual(['CVE-2024-1003']);
  expect(filterAndSort(list, { ...all, q: '1003' }).map(r => r.id)).toEqual(['CVE-2024-1003']);
});
test('filterAndSort does not mutate input', () => {
  const copy = [...list]; filterAndSort(list, { ...all, sort: 'cvss' }); expect(list).toEqual(copy);
});
test('pages hold 50 by default', () => {
  expect(paginate(Array.from({ length: 60 }, (_, i) => i), 1)).toMatchObject({ pages: 2, from: 1, to: 50 });
});
test('paginate slices and reports range', () => {
  const p = paginate(Array.from({ length: 46 }, (_, i) => i), 2, 10);
  expect(p).toMatchObject({ page: 2, pages: 5, total: 46, from: 11, to: 20 });
  expect(p.items).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
});
test('paginate clamps page to available pages', () => {
  expect(paginate(Array.from({ length: 12 }, (_, i) => i), 5, 10)).toMatchObject({ page: 2, pages: 2, from: 11, to: 12 });
  expect(paginate([], 3)).toMatchObject({ page: 1, pages: 1, total: 0, from: 0, to: 0, items: [] });
  expect(paginate([1, 2], 0)).toMatchObject({ page: 1 });
});
test('pageWindow', () => {
  expect(pageWindow(1, 1)).toEqual([1]);
  expect(pageWindow(1, 5)).toEqual([1, 2, '…', 5]);
  expect(pageWindow(3, 5)).toEqual([1, 2, 3, 4, 5]);
  expect(pageWindow(5, 8)).toEqual([1, '…', 4, 5, 6, '…', 8]);
  expect(pageWindow(8, 8)).toEqual([1, '…', 7, 8]);
});

test('compareNew orders by date desc then id desc', () => {
  const rows = [
    { date: '2025-01', id: 'CVE-2025-1' },
    { date: '2026-02', id: 'CVE-2026-1' },
    { date: '2026-02', id: 'CVE-2026-2' },
  ];
  expect(rows.sort(compareNew).map((r) => r.id)).toEqual(['CVE-2026-2', 'CVE-2026-1', 'CVE-2025-1']);
});
