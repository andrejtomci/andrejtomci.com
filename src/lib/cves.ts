export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';

export const SEVERITIES: readonly Severity[] = ['Critical', 'High', 'Medium', 'Low'];

export const PER_PAGE = 10;

// A CVE ID, or a GitHub advisory ID for issues published without a CVE.
export const VULN_ID = /^(CVE-\d{4}-\d{4,}|GHSA(-[23456789cfghjmpqrvwx]{4}){3})$/;

// Entries written as `id: none` (a credited fix with no CVE or advisory) get this internal id.
export const NO_ID = /^none-\d+$/;

// The ID to show and search for, or undefined for an entry without one.
export function publicId(id: string): string | undefined {
  return VULN_ID.test(id) ? id : undefined;
}

// "11 CVEs", "11 CVEs · 1 GitHub advisory · 1 credited fix"; only CVE IDs count as CVEs.
export function vulnCountLabel(ids: string[]): string {
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const cves = ids.filter((id) => id.startsWith('CVE-')).length;
  const advisories = ids.filter((id) => id.startsWith('GHSA-')).length;
  const fixes = ids.length - cves - advisories;
  return [
    count(cves, 'CVE', 'CVEs'),
    advisories > 0 ? count(advisories, 'GitHub advisory', 'GitHub advisories') : '',
    fixes > 0 ? count(fixes, 'credited fix', 'credited fixes') : '',
  ].filter(Boolean).join(' · ');
}

export function severityFromCvss(cvss: number): Severity {
  if (cvss >= 9.0) return 'Critical';
  if (cvss >= 7.0) return 'High';
  if (cvss >= 4.0) return 'Medium';
  return 'Low';
}

export function searchText(...parts: Array<string | undefined>): string {
  return parts
    .filter((p): p is string => typeof p === 'string' && p.length > 0)
    .map(p => p.toLowerCase())
    .join(' ');
}

export interface CveRecord {
  id: string;
  date: string; // YYYY-MM
  cvss: number;
  severity: Severity;
  search: string;
}

export interface CveQuery {
  severity: Severity | 'all';
  year: string; // 'all' | 'YYYY'
  q: string;
  sort: 'new' | 'cvss';
}

export function compareNew<T extends { date: string; id: string }>(a: T, b: T): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  if (a.id !== b.id) return a.id < b.id ? 1 : -1;
  return 0;
}

function compareCvss(a: CveRecord, b: CveRecord): number {
  if (a.cvss !== b.cvss) return b.cvss - a.cvss;
  return compareNew(a, b);
}

export function filterAndSort<T extends CveRecord>(records: T[], query: CveQuery): T[] {
  const q = query.q.trim().toLowerCase();
  const filtered = records.filter(r =>
    (query.severity === 'all' || r.severity === query.severity) &&
    (query.year === 'all' || r.date.slice(0, 4) === query.year) &&
    (q === '' || r.search.includes(q)),
  );
  return filtered.sort(query.sort === 'cvss' ? compareCvss : compareNew);
}

export interface Page<T> {
  items: T[];
  page: number;
  pages: number;
  total: number;
  from: number; // 1-based inclusive; 0 when empty
  to: number;   // 1-based inclusive; 0 when empty
}

export function paginate<T>(items: T[], page: number, perPage: number = PER_PAGE): Page<T> {
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.max(1, Math.min(Math.floor(page) || 1, pages));
  const start = (current - 1) * perPage;
  const slice = items.slice(start, start + perPage);
  return {
    items: slice,
    page: current,
    pages,
    total,
    from: total === 0 ? 0 : start + 1,
    to: total === 0 ? 0 : start + slice.length,
  };
}

export function pageWindow(current: number, pages: number): Array<number | '…'> {
  const keep = new Set<number>([1, pages]);
  for (let p = current - 1; p <= current + 1; p++) {
    if (p >= 1 && p <= pages) keep.add(p);
  }
  const sorted = [...keep].sort((a, b) => a - b);
  const out: Array<number | '…'> = [];
  let prev = 0;
  for (const p of sorted) {
    if (prev > 0 && p - prev > 1) out.push('…');
    out.push(p);
    prev = p;
  }
  return out;
}
