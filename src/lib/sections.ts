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
