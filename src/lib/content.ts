import { parse } from 'yaml';
import { z } from 'astro/zod';

export type Item = Record<string, unknown> & { id: string };

export const CONTENT_DIR: string = process.env.CONTENT_DIR ?? 'src/content';

// Accepts 'YYYY-MM' or 'YYYY-MM-DD' strings, or a Date; outputs 'YYYY-MM'.
export const monthSchema = z.union([
  z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/)
    .transform((s) => s.slice(0, 7)),
  z.date().transform((d) => d.toISOString().slice(0, 7)),
], { error: 'Use YYYY-MM or YYYY-MM-DD' });

// http(s) only: rejects javascript:, data:, mailto: etc. in URL fields.
export const httpUrl = () => z.url({ protocol: /^https?$/ });

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export function parseList(
  text: string,
  idOf: (item: Record<string, unknown>, index: number) => string = (_, i) => String(i),
): Item[] {
  const data: unknown = parse(text) ?? [];
  if (!Array.isArray(data)) throw new Error('must be a YAML list');
  return data.map((item, i) => {
    if (!isRecord(item)) throw new Error(`entry ${i} must be a YAML mapping`);
    return { ...item, id: idOf(item, i) };
  });
}

export function parseCves(text: string): Item[] {
  const seen = new Set<string>();
  return parseList(text, (item, index) => {
    const raw = String(item.id ?? '');
    if (raw === '') throw new Error(`cves.yaml entry ${index} is missing id`);
    // `id: none` marks a credited fix without a CVE or advisory; give it a unique internal id.
    const id = raw === 'none' ? `none-${index}` : raw;
    if (seen.has(id)) throw new Error(`Duplicate CVE id in cves.yaml: ${id}`);
    seen.add(id);
    return id;
  });
}

export function parseSingleton(id: string): (text: string) => Item[] {
  return (text) => {
    const data: unknown = parse(text);
    if (!isRecord(data)) throw new Error('must be a YAML mapping');
    return [{ id, ...data }];
  };
}
