// Re-render the poster stills (loading frames and the no-WebGL fallback) from the current camera shots.
// Run after saving new shots in the camera director:  npm run dev  (in one terminal), then  npm run posters
// Uses the Microsoft Edge installed on this machine through playwright-core.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:5173';
const OUT = 'public/assets/posters';
const SERVICES = ['excavation', 'limestone-walls', 'concrete', 'fencing', 'glow-concrete', 'cutting-removal', 'reinstatement', 'labour-hire'];
const HIDE = '.site-head,.beats,.quote-card,.rail,.scrim,.grain,.callbar,.svc-hero-copy,.skip,.stringline{visibility:hidden!important} .poster{display:none!important}';

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });

async function shot(url, ready, file, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector(ready, { timeout: 45000 });
  await page.addStyleTag({ content: HIDE });
  await page.waitForTimeout(3500); // models and skies finish streaming in
  await page.locator('canvas').first().screenshot({ path: `${OUT}/${file}`, type: 'jpeg', quality: 78 });
  await page.close();
  console.log('  ', file);
}

try {
  console.log('Story stages');
  for (let i = 0; i <= 5; i++) {
    await shot(`${BASE}/?p=${i}`, '.story.is-ready', `stage-${i}.jpg`, 1600, 1000);
    await shot(`${BASE}/?p=${i}`, '.story.is-ready', `stage-${i}-m.jpg`, 540, 1000);
  }
  console.log('Service pages');
  for (const s of SERVICES) await shot(`${BASE}/services/${s}/`, '.svc-hero.is-ready', `svc-${s}.jpg`, 1600, 900);
  console.log('Done. Posters are in', OUT);
} catch (e) {
  console.error(`\nCouldn't render posters: ${e.message}\nIs the dev server running at ${BASE}? Start it with: npm run dev`);
  process.exitCode = 1;
} finally {
  await browser.close();
}
