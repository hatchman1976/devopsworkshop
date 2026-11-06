#!/usr/bin/env node
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, '.qa');
await mkdir(output, { recursive: true });
let requirePackage;
for (const moduleRoot of [root, process.env.WORKSHOP_NODE_MODULES, path.join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')].filter(Boolean)) {
  try {
    const candidate = createRequire(path.join(moduleRoot, 'package.json'));
    candidate.resolve('playwright');
    requirePackage = candidate;
    break;
  } catch {}
}
if (!requirePackage) throw new Error('Playwright is required for browser QA. Set WORKSHOP_NODE_MODULES to its node_modules directory.');
const { chromium } = requirePackage('playwright');
const baseUrl = process.env.WORKSHOP_QA_URL || 'http://127.0.0.1:8001/';
const url = new URL(baseUrl);
if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) throw new Error('Browser QA only runs against a local server.');
let server;
try { await fetch(baseUrl); }
catch {
  server = spawn('python3', ['-m', 'http.server', url.port || '8001', '--bind', '127.0.0.1', '--directory', path.join(root, 'src')], { stdio: 'ignore' });
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try { await fetch(baseUrl); break; } catch { await new Promise((resolve) => setTimeout(resolve, 100)); }
  }
}
let browser;
try {
  browser = await chromium.launch({ headless: true, ...(process.env.WORKSHOP_BROWSER_EXECUTABLE ? { executablePath: process.env.WORKSHOP_BROWSER_EXECUTABLE } : {}) });
} catch (error) {
  if (process.env.WORKSHOP_BROWSER_EXECUTABLE) { server?.kill(); throw error; }
  try { browser = await chromium.launch({ headless: true, channel: 'chrome' }); }
  catch { server?.kill(); throw error; }
}
const failures = [];
const consoleErrors = new Set();
const screenshots = [];
let stepCount = 0;
const viewports = [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'tablet', width: 1024, height: 768, touch: true },
  { name: 'mobile', width: 390, height: 844, touch: true },
];
try {
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, hasTouch: Boolean(viewport.touch), reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', (error) => consoleErrors.add(`${viewport.name}: ${error.message}`));
    page.on('response', (response) => { if (response.status() >= 400) consoleErrors.add(`${viewport.name}: HTTP ${response.status()} ${response.url()}`); });
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForSelector('.step.active');
    const ids = await page.locator('.step').evaluateAll((steps) => steps.map((step) => step.id));
    stepCount = ids.length;
    async function go(id) {
      await page.evaluate((stepId) => window.impress().goto(stepId, 0), id);
      await page.waitForFunction((stepId) => document.querySelector('.step.active')?.id === stepId, id);
      await page.waitForTimeout(60);
    }
    async function swipe(direction, target = 'body') {
      await page.evaluate(({ direction, target }) => {
        const element = document.querySelector(target);
        const y = innerHeight * 0.45;
        const x1 = innerWidth * (direction === 'left' ? 0.75 : 0.25);
        const x2 = innerWidth * (direction === 'left' ? 0.25 : 0.75);
        const start = new Touch({ identifier: 1, target: element, clientX: x1, clientY: y });
        const end = new Touch({ identifier: 1, target: element, clientX: x2, clientY: y });
        for (const [type, touches, changedTouches] of [['touchstart', [start], [start]], ['touchmove', [end], [end]], ['touchend', [], [end]]]) {
          element.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches, changedTouches }));
        }
      }, { direction, target });
      await page.waitForTimeout(100);
    }
    async function expectCurrent(id, message) {
      if (await page.locator('.step.active').getAttribute('id') !== id) failures.push(`${viewport.name}: ${message}`);
    }
    for (let index = 0; index < ids.length; index += 1) {
      const id = ids[index];
      await go(id);
      const issues = await page.locator('.step.active').evaluate((step) => {
        const slide = step.getBoundingClientRect();
        const results = [];
        const tolerance = Math.max(3, slide.width / 200);
        const outside = (rect) => rect.width > 0 && rect.height > 0 && (rect.left < slide.left - tolerance || rect.top < slide.top - tolerance || rect.right > slide.right + tolerance || rect.bottom > slide.bottom + tolerance);
        const walker = document.createTreeWalker(step, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (!node.textContent.trim() || node.parentElement.closest('.notes,script,style,[hidden]')) continue;
          const style = getComputedStyle(node.parentElement);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          if ([...range.getClientRects()].some(outside)) results.push(`text outside slide: ${node.textContent.trim().slice(0, 90)}`);
        }
        for (const image of step.querySelectorAll('img')) {
          if (image.closest('.notes,[hidden]')) continue;
          if (!image.complete || !image.naturalWidth) results.push(`image not loaded: ${image.getAttribute('src')}`);
          if (outside(image.getBoundingClientRect())) results.push(`image outside slide: ${image.getAttribute('src')}`);
        }
        if (slide.left < -tolerance || slide.right > innerWidth + tolerance || slide.top < -tolerance || slide.bottom > innerHeight + tolerance) results.push('slide extends beyond viewport');
        return [...new Set(results)];
      });
      for (const issue of issues) failures.push(`${viewport.name}/${id}: ${issue}`);
      if (viewport.name === 'desktop') {
        const screenshotPath = path.join(output, `${String(index + 1).padStart(2, '0')}-${id}.png`);
        await page.screenshot({ path: screenshotPath });
        screenshots.push(screenshotPath);
      }
    }
    const hiddenSteps = await page.locator('.step').evaluateAll((steps) => steps.filter((step) => {
      const style = getComputedStyle(step);
      return style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.95;
    }).map((step) => step.id));
    if (hiddenSteps.length) failures.push(`${viewport.name}: previously visited world-canvas content is hidden or faded: ${hiddenSteps.join(', ')}`);
    await go(ids[0]);
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(100);
    if (await page.locator('.step.active').getAttribute('id') !== ids[0]) failures.push(`${viewport.name}: ArrowLeft loops from first to last slide`);
    await go(ids.at(-1));
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(100);
    if (await page.locator('.step.active').getAttribute('id') !== ids.at(-1)) failures.push(`${viewport.name}: ArrowRight loops from last to first slide`);
    await go(ids[2]);
    await page.getByRole('button', { name: 'Notes', exact: true }).click();
    const notes = page.locator('#notes-dialog');
    if (!await notes.isVisible() || !(await page.locator('#notes-content').innerText()).trim()) failures.push(`${viewport.name}: speaker notes do not open with slide content`);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(100);
    if (await page.locator('.step.active').getAttribute('id') !== ids[2]) failures.push(`${viewport.name}: ArrowRight navigates behind an open dialog`);
    if (viewport.touch) {
      await swipe('left', '#notes-content');
      await expectCurrent(ids[2], 'swipe navigates behind an open dialog');
      if (!await notes.isVisible()) failures.push(`${viewport.name}: swipe closes the notes dialog`);
    }
    await page.keyboard.press('Escape');
    if (await notes.isVisible()) {
      failures.push(`${viewport.name}: Escape does not close speaker notes`);
      await notes.locator('[data-close]').click();
    }
    await page.getByRole('button', { name: 'Slides', exact: true }).click();
    await page.locator(`#contents-list a[href="#${ids[4]}"]`).click();
    await page.waitForFunction((stepId) => document.querySelector('.step.active')?.id === stepId, ids[4]);
    if (await page.locator('#contents-dialog').isVisible()) failures.push(`${viewport.name}: slide list remains open after choosing a slide`);
    if (viewport.touch) {
      await go(ids[0]);
      await swipe('left');
      await expectCurrent(ids[1], 'left swipe does not advance exactly one slide');
      await swipe('right');
      await expectCurrent(ids[0], 'right swipe does not return exactly one slide');
      await swipe('right');
      await expectCurrent(ids[0], 'right swipe wraps from the first slide');
      await go(ids.at(-1));
      await swipe('left');
      await expectCurrent(ids.at(-1), 'left swipe wraps from the last slide');
      await go(ids[0]);
      const next = page.getByRole('button', { name: /next/i });
      if (await next.count() === 1 && await next.isVisible()) {
        await next.tap();
        await page.waitForTimeout(150);
        if (await page.locator('.step.active').getAttribute('id') !== ids[1]) failures.push(`${viewport.name}: Next button does not advance to second slide`);
      } else failures.push(`${viewport.name}: missing visible accessible Next button`);
      await page.screenshot({ path: path.join(output, `${viewport.name}.png`) });
    }
    await page.goto(new URL('/resources.html', baseUrl).href, { waitUntil: 'networkidle' });
    if (await page.locator('h1').count() !== 1) failures.push(`${viewport.name}: resources page has no unique main heading`);
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) failures.push(`${viewport.name}: resources page has horizontal overflow`);
    if (viewport.name === 'mobile') await page.screenshot({ path: path.join(output, 'resources-mobile.png'), fullPage: true });
    await context.close();
    console.log(`Checked ${viewport.name}: ${ids.length} slides, navigation, dialogs and resources.`);
  }
  try {
    const sharp = requirePackage('sharp');
    for (let offset = 0; offset < screenshots.length; offset += 12) {
      const group = screenshots.slice(offset, offset + 12);
      const tiles = await Promise.all(group.map(async (screenshotPath, index) => ({
        input: await sharp(screenshotPath).resize(480, 334, { fit: 'contain', background: '#ffffff' }).png().toBuffer(),
        left: (index % 4) * 480,
        top: Math.floor(index / 4) * 334,
      })));
      await sharp({ create: { width: 1920, height: Math.ceil(group.length / 4) * 334, channels: 3, background: '#ffffff' } }).composite(tiles).png().toFile(path.join(output, `contact-sheet-${Math.floor(offset / 12) + 1}.png`));
    }
  } catch (error) { console.log(`Contact sheets skipped: ${error.message}`); }
  failures.push(...consoleErrors);
  const report = { steps: stepCount, viewports: viewports.map(({ name, width, height }) => ({ name, width, height })), screenshots: screenshots.length, failures };
  await writeFile(path.join(output, 'browser-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  if (failures.length) {
    console.error(`Browser QA failed (${failures.length}):\n${failures.map((failure) => `  - ${failure}`).join('\n')}`);
    process.exitCode = 1;
  } else console.log(`Browser QA passed: ${stepCount} slides across ${viewports.length} viewports, no overflow or missing assets, navigation boundaries verified. Screenshots: .qa/`);
} finally {
  await browser.close();
  server?.kill();
}
