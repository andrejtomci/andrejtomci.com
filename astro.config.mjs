import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://andrejtomci.com',
  // The one stylesheet is small (~18 KB, ~4 KB compressed); inlining it removes a render-blocking request.
  build: { inlineStylesheets: 'always' },
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
});
