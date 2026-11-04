import { test, expect } from 'vitest';
import { httpUrl, monthSchema, parseList, parseCves, parseSingleton } from './content';

test('monthSchema accepts month strings, full dates and Date objects', () => {
  expect(monthSchema.parse('2025-09')).toBe('2025-09');
  expect(monthSchema.parse('2025-09-01')).toBe('2025-09');   // what the yaml package yields for an unquoted 2025-09-01
  expect(monthSchema.parse(new Date('2025-09-01'))).toBe('2025-09');
  expect(() => monthSchema.parse('2025-13')).toThrow();
  expect(() => monthSchema.parse('2025-09-32')).toThrow();
  expect(() => monthSchema.parse('Sep 2025')).toThrow();
});
test('parseList handles empty and comment-only files', () => {
  expect(parseList('')).toEqual([]);
  expect(parseList('# none yet\n')).toEqual([]);
  expect(parseList('[]')).toEqual([]);
});
test('parseList assigns index ids', () => {
  expect(parseList('- title: a\n- title: b\n')).toEqual([{ id: '0', title: 'a' }, { id: '1', title: 'b' }]);
});
test('parseList rejects a non-list file', () => {
  expect(() => parseList('title: a')).toThrow(/must be a YAML list/);
});
test('parseCves uses the CVE id and rejects duplicates', () => {
  expect(parseCves('- id: CVE-2025-1001\n')[0].id).toBe('CVE-2025-1001');
  expect(() => parseCves('- id: CVE-2025-1001\n- id: CVE-2025-1001\n')).toThrow('Duplicate CVE id in cves.yaml: CVE-2025-1001');
});
test('parseCves gives each `id: none` entry its own internal id', () => {
  expect(parseCves('- id: CVE-2025-1001\n- id: none\n- id: none\n').map((c) => c.id)).toEqual(['CVE-2025-1001', 'none-1', 'none-2']);
});
test('parseSingleton returns one item with the given id', () => {
  expect(parseSingleton('site')('name: A\n')).toEqual([{ id: 'site', name: 'A' }]);
  expect(() => parseSingleton('site')('- a\n')).toThrow(/must be a YAML mapping/);
});
test('monthSchema gives a helpful message for a bad month', () => {
  const r = monthSchema.safeParse('Sep 2025');
  expect(r.success).toBe(false);
  expect(r.error?.issues.map((i) => i.message)).toContain('Use YYYY-MM or YYYY-MM-DD');
});
test('parseCves reports a missing id with its 0-based index', () => {
  expect(() => parseCves('- id: CVE-2025-1001\n- title: x\n')).toThrow('cves.yaml entry 1 is missing id');
  expect(() => parseCves('- id: ""\n')).toThrow('cves.yaml entry 0 is missing id');
});
test('httpUrl accepts http(s) and rejects other schemes', () => {
  expect(httpUrl().safeParse('https://example.com/a').success).toBe(true);
  expect(httpUrl().safeParse('http://example.com').success).toBe(true);
  expect(httpUrl().safeParse('javascript:alert(1)').success).toBe(false);
  expect(httpUrl().safeParse('data:text/html,hi').success).toBe(false);
  expect(httpUrl().safeParse('mailto:a@b.c').success).toBe(false);
});
