export function byDateDesc<T extends { date: string }>(items: T[]): T[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => (a.item.date < b.item.date ? 1 : a.item.date > b.item.date ? -1 : a.index - b.index))
    .map(({ item }) => item);
}

export function workTitle(hasWriteups: boolean, hasTools: boolean): 'Writing' | 'Tools' | 'Writing & tools' {
  if (hasWriteups && hasTools) return 'Writing & tools';
  return hasWriteups ? 'Writing' : 'Tools';
}

export function plural(n: number, one: string, many: string = one + 's'): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function hostLabel(url: string): string {
  const host = new URL(url).hostname;
  if (host === 'github.com' || host === 'www.github.com') return 'GitHub';
  return host.replace(/^www\./, '');
}

export function readingMinutes(markdown: string): number {
  const words = markdown.split(/\s+/).filter(w => w.length > 0).length;
  return Math.max(1, Math.ceil(words / 220));
}

export function splitHeadline(text: string): { before: string; mark: string; after: string } {
  const match = /\{([^}]*)\}/.exec(text);
  if (!match) return { before: text, mark: '', after: '' };
  return {
    before: text.slice(0, match.index),
    mark: match[1],
    after: text.slice(match.index + match[0].length),
  };
}

export function writeupLinks(
  cveIds: string[],
  writeups: { slug: string; href: string; cves: string[] }[],
): Map<string, string> {
  const map = new Map<string, string>();
  for (const w of writeups) {
    for (const cve of w.cves) {
      if (!cveIds.includes(cve)) throw new Error(`Writeup "${w.slug}" lists unknown CVE ${cve}`);
      map.set(cve, w.href);
    }
  }
  return map;
}

export function yearSpan(dates: string[]): string {
  if (dates.length === 0) return '';
  const years = dates.map(d => Number(d.slice(0, 4)));
  const min = Math.min(...years);
  const max = Math.max(...years);
  return min === max ? String(min) : `${min}–${max}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// '2026-11' -> 'Nov 2026' (or 'November 2026' with long = true).
export function monthLabel(date: string, long = false): string {
  const month = Number(date.slice(5, 7));
  return `${(long ? LONG_MONTHS : MONTHS)[month - 1]} ${date.slice(0, 4)}`;
}

// ['a', 'b', 'c'] -> 'a, b and c'
export function listJoin(items: string[]): string {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

// One sentence for the intro, e.g. "20 CVEs since March 2026, in Keycloak, Gitea and others."
// Lists `featured` products when given, otherwise the products with the most CVEs.
export function cveSummary(cves: { id: string; date: string; product: string }[], featured: string[] = [], limit = 6): string {
  const real = cves.filter((c) => c.id.startsWith('CVE-'));
  if (real.length === 0) return '';
  const earliest = real.map((c) => c.date).sort()[0];
  const counts = new Map<string, number>();
  for (const c of real) counts.set(c.product, (counts.get(c.product) ?? 0) + 1);
  const byCount = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!);
  const shown = (featured.length > 0 ? featured : byCount).slice(0, limit);
  const more = byCount.some((p) => !shown.includes(p));
  const products = more ? `${shown.join(', ')} and others` : listJoin(shown);
  return `${plural(real.length, 'CVE')} since ${monthLabel(earliest, true)}, in ${products}.`;
}

// Attributes that open external (http/https) links in a new tab; site links stay in the same tab.
export function newTab(href: string): { target?: '_blank'; rel?: 'noopener' } {
  return /^https?:\/\//.test(href) ? { target: '_blank', rel: 'noopener' } : {};
}
