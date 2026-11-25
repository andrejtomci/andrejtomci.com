import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import type { Loader } from 'astro/loaders';
import { z } from 'astro/zod';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { NO_ID, severityFromCvss, VULN_ID } from './lib/cves';
import { CONTENT_DIR, httpUrl, monthSchema, parseCves, parseList, parseSingleton } from './lib/content';
import type { Item } from './lib/content';

// Astro's file() loader swallows parser errors and leaves the collection empty.
// This loader lets errors reach the build, naming the file.
function yamlFile(path: string, parse: (text: string) => Item[]): Loader {
  return {
    name: 'yaml-file',
    async load({ store, parseData, config, watcher }) {
      const url = new URL(path, config.root);
      watcher?.add(fileURLToPath(url));
      let items: Item[];
      try {
        items = parse(await readFile(url, 'utf8'));
      } catch (e) {
        throw new Error(`${path}: ${(e as Error).message}`);
      }
      store.clear();
      for (const item of items) {
        store.set({ id: item.id, data: await parseData({ id: item.id, data: item }) });
      }
    },
  };
}

const site = defineCollection({
  loader: yamlFile(`${CONTENT_DIR}/site.yaml`, parseSingleton('site')),
  schema: z.object({
    name: z.string(),
    role: z.string().optional(),
    location: z.string().optional(),
    headline: z.string().optional(),
    pitch: z.string().optional(),
    description: z.string().max(170).optional(),
    vulns_intro: z.string().optional(),
    email: z.string().optional(),
    linkedin: httpUrl().optional(),
    links: z.array(z.object({ label: z.string(), handle: z.string(), url: httpUrl() })).default([]),
    featured_products: z.array(z.string()).default([]),
    bounty_reports: z.string().optional(),
    contact_note: z.string().optional(),
  }),
});

const cves = defineCollection({
  loader: yamlFile(`${CONTENT_DIR}/cves.yaml`, parseCves),
  schema: z
    .object({
      id: z.string().refine((id) => VULN_ID.test(id) || NO_ID.test(id), {
        error: 'Use a CVE ID (CVE-2026-12345), a GitHub advisory ID (GHSA-xxxx-xxxx-xxxx), or none',
      }),
      date: monthSchema,
      product: z.string(),
      language: z.string().optional(),
      title: z.string(),
      cvss: z.number().min(0.1).max(10).optional(),
      severity: z.enum(['Critical', 'High', 'Medium', 'Low']).optional(),
      advisory: httpUrl(),
      poc: httpUrl().optional(),
    })
    .refine((c) => c.cvss !== undefined || c.severity !== undefined, {
      error: 'Set cvss, or severity when there is no CVSS score',
    })
    .transform((c) => ({ ...c, severity: c.severity ?? severityFromCvss(c.cvss ?? 0) })),
});

const talks = defineCollection({
  loader: yamlFile(`${CONTENT_DIR}/talks.yaml`, (t) => parseList(t)),
  schema: z.object({
    date: monthSchema,
    title: z.string(),
    event: z.string(),
    city: z.string().optional(),
    kind: z.enum(['Talk', 'Workshop', 'Panel']),
    event_url: httpUrl().optional(),
    slides: httpUrl().optional(),
    video: httpUrl().optional(),
  }),
});

const tools = defineCollection({
  loader: yamlFile(`${CONTENT_DIR}/tools.yaml`, (t) => parseList(t)),
  schema: z.object({
    name: z.string(),
    date: monthSchema,
    description: z.string(),
    url: httpUrl(),
    tags: z.array(z.string()).default([]),
  }),
});

const recognition = defineCollection({
  loader: yamlFile(`${CONTENT_DIR}/recognition.yaml`, (t) => parseList(t)),
  schema: z.object({
    date: monthSchema,
    title: z.string(),
    org: z.string(),
    kind: z.enum(['Ranking', 'Hall of fame', 'Award', 'Certification']),
    url: httpUrl().optional(),
  }),
});

const writeups = defineCollection({
  loader: glob({ pattern: '*.md', base: `${CONTENT_DIR}/writeups` }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string(),
    cves: z.array(z.string()).default([]),
    url: httpUrl().optional(),
  }),
});

export const collections = { site, cves, talks, tools, recognition, writeups };
