// Renders public/og.png (1200x630 social preview) from og.html. See README "Social preview image".
import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto('file:///work/scripts/og/og.html'); await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: '/out/og.png' }); await b.close();
