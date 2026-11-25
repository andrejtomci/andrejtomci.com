// Browser check: serves dist-fixtures/ and drives Chromium via Playwright.
// Run inside mcr.microsoft.com/playwright (see Task 10 brief). Env: OUT = screenshot dir.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('dist-fixtures');
const OUT = process.env.OUT || '/tmp/shots';
const BASE = 'http://localhost:4321';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.xml': 'application/xml', '.png': 'image/png', '.ico': 'image/x-icon',
};
fs.mkdirSync(OUT, { recursive: true });

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, BASE).pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'content-type': TYPES['.html'] });
    const nf = path.join(ROOT, '404.html');
    return res.end(fs.existsSync(nf) ? fs.readFileSync(nf) : 'not found');
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(4321, r));

const failures = [];
const problems = [];
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); if (!ok) failures.push(msg); };

const browser = await chromium.launch();

async function open(context, url, label) {
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`${label}: console error: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`${label}: page error: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`${label}: request failed: ${r.url()}`));
  page.on('request', (r) => { if (!r.url().startsWith(BASE)) problems.push(`${label}: external request: ${r.url()}`); });
  const resp = await page.goto(BASE + url, { waitUntil: 'networkidle' });
  return { page, resp };
}

try {
  for (const width of [320, 390, 1280]) {
    for (const colorScheme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme });
      const label = `${width}-${colorScheme}`;
      const { page } = await open(ctx, '/', label);
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      check(m.sw <= m.iw, `${label}: no horizontal overflow (scrollWidth ${m.sw} <= ${m.iw})`);
      await page.waitForTimeout(1500); // let the headline un-redact animation finish
      await page.screenshot({ path: `${OUT}/${label}.png`, fullPage: true });

      if (width === 1280 && colorScheme === 'light') {
        const year = await page.locator('[data-year] option').nth(1).getAttribute('value');
        const n = await page.locator(`.vuln[data-date^="${year}"]`).count();
        check(n > 0 && n < 46, `${year} rows in DOM: ${n} (filter must narrow 46)`);
        await page.selectOption('[data-year]', year);
        await page.waitForFunction((total) => document.querySelector('[data-showing]')?.textContent?.endsWith(`of ${total}`), n, { timeout: 5000 }).catch(() => {});
        const showing = await page.textContent('[data-showing]');
        const expected = `Showing 1–${Math.min(10, n)} of ${n}`;
        check(showing === expected, `${year} filter shows "${showing}" (expected "${expected}")`);
        await page.reload({ waitUntil: 'networkidle' });
        let outline = null;
        for (let i = 0; i < 60; i++) {
          await page.keyboard.press('Tab');
          outline = await page.evaluate(() => {
            const el = document.activeElement;
            return el && el.closest('[data-controls]') ? getComputedStyle(el).outlineStyle : null;
          });
          if (outline !== null) break;
        }
        check(outline !== null && outline !== 'none', `focused control inside [data-controls] has outline (${outline})`);
      }
      await ctx.close();
    }
  }

  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false });
    const { page } = await open(ctx, '/', 'nojs');
    const visible = await page.locator('.vuln').evaluateAll((els) => els.filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden').length);
    check(visible === 46, `no-JS: ${visible} visible .vuln rows (expect 46)`);
    const ctrlHidden = await page.locator('[data-controls]').isHidden();
    check(ctrlHidden, 'no-JS: [data-controls] hidden');
    await ctx.close();
  }

  for (const [url, name] of [['/writeups/rust-http-smuggling/', 'writeup'], ['/404.html', '404']]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
    const { page, resp } = await open(ctx, url, name);
    check(name === '404' || resp.status() === 200, `${name}: status ${resp.status()}`);
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
    check(m.sw <= m.iw, `${name}: no horizontal overflow (${m.sw} <= ${m.iw})`);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
    await ctx.close();
  }

  check(problems.length === 0, `no console errors, failed or external requests (${problems.length})`);
  problems.forEach((p) => console.log('  ' + p));
} finally {
  await browser.close();
  server.close();
}
if (failures.length) { console.log(`\n${failures.length} check(s) failed`); process.exit(1); }
console.log('\nAll checks passed');
