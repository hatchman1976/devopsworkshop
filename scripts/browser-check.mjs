#!/usr/bin/env node
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const engine = process.env.WORKSHOP_BROWSER_ENGINE || 'chromium';
if (!['chromium', 'webkit'].includes(engine)) throw new Error('WORKSHOP_BROWSER_ENGINE must be chromium or webkit.');
const output = engine === 'chromium' ? path.join(root, '.qa') : path.join(root, '.qa', engine);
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
const browserType = requirePackage('playwright')[engine];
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
  browser = await browserType.launch({ headless: true, ...(process.env.WORKSHOP_BROWSER_EXECUTABLE ? { executablePath: process.env.WORKSHOP_BROWSER_EXECUTABLE } : {}) });
} catch (error) {
  if (engine !== 'chromium' || process.env.WORKSHOP_BROWSER_EXECUTABLE) { server?.kill(); throw error; }
  try { browser = await browserType.launch({ headless: true, channel: 'chrome' }); }
  catch { server?.kill(); throw error; }
}
const failures = [];
const consoleErrors = new Set();
const screenshots = [];
let stepCount = 0;
const viewports = [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'tablet', width: 1024, height: 768, touch: true },
  { name: 'small-phone', width: 320, height: 568, touch: true, mobile: true },
  { name: 'small-phone-landscape', width: 568, height: 320, touch: true, mobile: true },
  { name: 'mobile', width: 390, height: 664, touch: true, mobile: true },
  { name: 'mobile-landscape', width: 750, height: 342, touch: true, mobile: true },
];
try {
  for (const viewport of viewports) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      isMobile: Boolean(viewport.mobile),
      hasTouch: Boolean(viewport.touch),
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    const touchSession = viewport.touch && engine === 'chromium' ? await context.newCDPSession(page) : undefined;
    page.on('pageerror', (error) => consoleErrors.add(`${viewport.name}: ${error.message}`));
    page.on('response', (response) => { if (response.status() >= 400) consoleErrors.add(`${viewport.name}: HTTP ${response.status()} ${response.url()}`); });
    const initialSlide = viewport.mobile ? 'whoami' : 'welcome';
    const entryUrl = new URL(`#/${initialSlide}`, baseUrl).href;
    await page.goto(entryUrl, { waitUntil: 'networkidle' });
    await page.evaluate(() => Promise.all([
      document.fonts.ready,
      ...Array.from(document.images, (image) => image.decode().catch(() => {})),
    ]));
    await page.waitForSelector('.step.active');
    if (await page.locator('.step.active').getAttribute('id') !== initialSlide) failures.push(`${viewport.name}: direct slide URL did not open #/${initialSlide}`);
    if (await page.locator('.presentation-nav').count()) failures.push(`${viewport.name}: presentation toolbar is still present`);
    const ids = await page.locator('.step').evaluateAll((steps) => steps.map((step) => step.id));
    const portraitPhone = Boolean(viewport.mobile && viewport.width < viewport.height);
    stepCount = ids.length;
    async function go(id) {
      await page.evaluate((stepId) => { window.location.hash = `#/${stepId}`; }, id);
      try {
        await page.waitForFunction(({ id, portrait }) => {
          const active = document.querySelector('.step.active');
          if (active?.id !== id) return false;
          if (!portrait) return true;
          const bounds = active.getBoundingClientRect();
          return bounds.left >= -3 && bounds.right <= innerWidth + 3;
        }, { id, portrait: portraitPhone }, { timeout: 5000 });
      } catch (error) {
        const active = await page.evaluate(() => document.querySelector('.step.active')?.id);
        throw new Error(`${viewport.name}: #/${id} did not come into view (active: ${active}, URL: ${new URL(page.url()).hash})`, { cause: error });
      }
    }
    async function dispatchTouchPath(samples) {
      await touchSession.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: samples[0] });
      for (const points of samples.slice(1)) {
        await touchSession.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points });
      }
      await touchSession.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    async function swipe(direction, target = 'body', settle = 100) {
      const points = await page.locator(target).evaluate((element, direction) => {
        const rect = element === document.body ? { left: 0, right: innerWidth, top: 0, bottom: innerHeight } : element.getBoundingClientRect();
        const left = Math.max(0, rect.left);
        const right = Math.min(innerWidth, rect.right);
        const top = Math.max(0, rect.top);
        const bottom = Math.min(innerHeight, rect.bottom);
        const y = Math.round(top + (bottom - top) * 0.45);
        const start = direction === 'left' ? 0.75 : 0.25;
        return [start, 0.5, 1 - start].map((ratio) => ({ x: Math.round(left + (right - left) * ratio), y }));
      }, direction);
      if (touchSession) {
        await dispatchTouchPath(points.map((point) => [point]));
      } else {
        await page.evaluate((points) => {
          const element = document.elementFromPoint(points[0].x, points[0].y);
          const [start, middle, end] = points.map(({ x, y }) => ({ identifier: 1, target: element, clientX: x, clientY: y }));
          for (const [type, touches, changedTouches] of [['touchstart', [start], [start]], ['touchmove', [middle], [middle]], ['touchend', [], [end]]]) {
            const event = new Event(type, { bubbles: true, cancelable: true });
            Object.defineProperties(event, { touches: { value: touches }, changedTouches: { value: changedTouches } });
            element.dispatchEvent(event);
          }
        }, points);
      }
      if (settle) await page.waitForTimeout(settle);
    }
    async function expectCurrent(id, message) {
      if (await page.locator('.step.active').getAttribute('id') !== id) failures.push(`${viewport.name}: ${message}`);
    }
    async function expectSubsteps(id, revealed) {
      const incorrect = await page.locator(`#${id}`).evaluate((step, revealed) => {
        return [...step.querySelectorAll('[data-substep]')].some((element) => {
          const pending = revealed !== null && Number(element.dataset.substep) > revealed;
          const style = getComputedStyle(element);
          return element.classList.contains('substep-pending') !== pending ||
            element.hasAttribute('inert') !== pending || (style.visibility === 'hidden') !== pending ||
            Number(style.opacity) !== (pending ? 0 : 1);
        });
      }, revealed);
      if (incorrect) failures.push(`${viewport.name}/${id}: incorrect reveal state after ${revealed ?? 'showing all'} substeps`);
    }
    let scrollableSlide;
    for (let index = 0; index < ids.length; index += 1) {
      const id = ids[index];
      await go(id);
      if (id === 'hiring-across-countries') {
        await expectSubsteps(id, 4);
        for (const revealed of [5, 6, 7]) {
          if (portraitPhone) await swipe('left');
          else await page.keyboard.press('ArrowRight');
          await expectCurrent(id, `hiring substep ${revealed} advanced to another slide`);
          await expectSubsteps(id, revealed);
        }
      }
      await expectSubsteps(id, null);
      const { issues, scrolls } = await page.locator('.step.active').evaluate((step, portrait) => {
        const slide = step.getBoundingClientRect();
        const menu = document.getElementById('workshop-menu').getBoundingClientRect();
        const results = [];
        const tolerance = Math.max(3, slide.width / 200);
        const scrolls = portrait && step.scrollHeight > step.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(step).overflowY);
        if (portrait) {
          const sample = step.querySelector(':scope > p, .icon-list li, tbody td, .image-copy p') || step;
          const renderedSize = parseFloat(getComputedStyle(sample).fontSize) * slide.width / step.offsetWidth;
          if (renderedSize < 15.9) results.push(`body text renders at ${renderedSize.toFixed(1)}px on a portrait phone`);
        }
        const outside = (rect) => rect.width > 0 && rect.height > 0 && (
          rect.left < slide.left - tolerance || rect.right > slide.right + tolerance ||
          (!scrolls && (rect.top < slide.top - tolerance || rect.bottom > slide.bottom + tolerance))
        );
        const walker = document.createTreeWalker(step, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (!node.textContent.trim() || node.parentElement.closest('.notes,script,style,[hidden]')) continue;
          const style = getComputedStyle(node.parentElement);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          const rects = [...range.getClientRects()];
          const copy = node.textContent.trim().slice(0, 90);
          if (rects.some(outside)) results.push(`text outside slide: ${copy}`);
          if (menu.width && rects.some((rect) => rect.width && rect.left < menu.right && rect.right > menu.left && rect.top < menu.bottom && rect.bottom > menu.top)) {
            results.push(`text covered by the slide menu: ${copy}`);
          }
        }
        for (const image of step.querySelectorAll('img')) {
          if (image.closest('.notes,[hidden]')) continue;
          if (!image.complete || !image.naturalWidth) results.push(`image not loaded: ${image.getAttribute('src')}`);
          if (outside(image.getBoundingClientRect())) results.push(`image outside slide: ${image.getAttribute('src')}`);
        }
        if (slide.left < -tolerance || slide.right > innerWidth + tolerance || slide.top < -tolerance || slide.bottom > innerHeight + tolerance) results.push('slide extends beyond viewport');
        return { issues: [...new Set(results)], scrolls };
      }, portraitPhone);
      for (const issue of issues) failures.push(`${viewport.name}/${id}: ${issue}`);
      if (scrolls) scrollableSlide ??= id;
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
    if (viewport.name === 'desktop') {
      const plans = await page.locator('.step').evaluateAll((steps) => steps.map((step, index) => {
        const marks = [...step.querySelectorAll('[data-substep]')];
        const issues = [];
        function unmarkedText(block) {
          const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const node = walker.currentNode;
            if (node.textContent.trim() && !node.parentElement.closest('[data-substep],[aria-hidden="true"]')) return node.textContent.trim().slice(0, 80);
          }
          return '';
        }
        if (index >= 2 && !['hiring-experience', 'questions'].includes(step.id)) {
          const items = 'li, tbody tr, dl > div';
          for (const item of step.querySelectorAll(items)) {
            if (item.closest('.notes') || item.hasAttribute('data-substep')) continue;
            if (item.matches('li') && item.querySelector('[data-substep]') && !unmarkedText(item)) continue;
            issues.push(`row has no individual reveal: ${item.textContent.trim().slice(0, 80)}`);
          }
          for (const block of step.querySelectorAll('p:not(.example-label), blockquote, pre, .big-emoji, img')) {
            if (block.closest('.notes,[data-substep]')) continue;
            const copy = unmarkedText(block);
            if (copy) issues.push(`content has no reveal: ${copy}`);
            if (block.matches('.big-emoji,img')) issues.push(`illustration has no reveal: ${block.getAttribute('src') || block.textContent.trim()}`);
          }
          for (const mark of marks) {
            if (mark.matches('h1,h2,thead') || mark.closest('.notes') || mark.querySelector('h1,h2,h3,thead,.notes,[data-substep]')) issues.push(`invalid reveal marker ${mark.dataset.substep}`);
            if (mark.querySelectorAll(`${items}, p, pre, blockquote`).length > 1 || mark.querySelectorAll('img[alt]:not([alt=""])').length > 1) issues.push(`reveal ${mark.dataset.substep} contains several items`);
          }
        }
        const count = new Set(marks.map((mark) => Number(mark.dataset.substep))).size;
        return { id: step.id, count, issues };
      }));
      const firstStaged = plans.findIndex(({ count }) => count > 0);
      await page.keyboard.press('Home');
      for (const [index, { id, count, issues }] of plans.entries()) {
        for (const issue of issues) failures.push(`${viewport.name}/${id}: ${issue}`);
        await expectCurrent(id, `sequential playback did not reach #${id}`);
        await expectSubsteps(id, 0);
        for (let revealed = 1; revealed <= count; revealed += 1) {
          await page.keyboard.press('ArrowRight');
          await expectCurrent(id, `substep ${revealed} left #${id} early`);
          await expectSubsteps(id, revealed);
          if (index === firstStaged && revealed === 1) {
            await page.keyboard.press('ArrowLeft');
            await expectCurrent(id, 'reversing a substep left the current slide');
            await expectSubsteps(id, 0);
            await page.keyboard.press('ArrowRight');
            await expectSubsteps(id, 1);
          }
        }
        await page.keyboard.press('ArrowRight');
        await expectSubsteps(id, null);
      }
      await expectCurrent(ids.at(-1), 'forward at the last slide wraps to the first slide');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('End');
      await expectSubsteps(ids.at(-1), null);
    }
    await go(ids[0]);
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(100);
    await expectCurrent(ids[0], 'ArrowLeft loops from first to last slide');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(100);
    await expectCurrent(ids[1], 'ArrowRight does not advance to the second slide');
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(100);
    await expectCurrent(ids[0], 'ArrowLeft does not return to the first slide');
    await go(ids.at(-1));
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(100);
    if (await page.locator('.step.active').getAttribute('id') !== ids.at(-1)) failures.push(`${viewport.name}: ArrowRight loops from last to first slide`);
    await go(ids[2]);
    await page.keyboard.press('n');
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
    await page.keyboard.press('g');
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
      await page.keyboard.press('Home');
      await swipe('left', 'body', 0);
      await swipe('left');
      await expectCurrent(ids[2], 'two rapid swipes do not reach the third slide');
      await expectSubsteps(ids[2], portraitPhone ? null : 0);
      if (!portraitPhone) {
        await swipe('left');
        await expectCurrent(ids[2], 'revealing the first group left the third slide');
        await expectSubsteps(ids[2], 1);
      }
      if (scrollableSlide) {
        await go(scrollableSlide);
        const slide = page.locator('.step.active');
        if (touchSession) {
          // Give Chromium a frame to update the touch target after a hash jump.
          await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
          const x = Math.round(viewport.width * 0.75);
          const path = [0.75, 0.55, 0.35].map((ratio) => [{ x, y: Math.round(viewport.height * ratio) }]);
          await dispatchTouchPath(path);
          await page.waitForFunction(() => document.querySelector('.step.active').scrollTop > 0, null, { timeout: 1000 }).catch(() => {});
        } else {
          await slide.evaluate((element) => element.scrollBy({ top: 150, behavior: 'instant' }));
        }
        if (await slide.evaluate((element) => element.scrollTop) < 1) failures.push(`${viewport.name}/${scrollableSlide}: long slide cannot scroll vertically`);
        await expectCurrent(scrollableSlide, 'vertical scroll changes the active slide');
      }
      await go(ids[0]);
      await go(ids[1]);
      await page.screenshot({ path: path.join(output, `${viewport.name}.png`) });
    }
    if (viewport.mobile) {
      const menu = page.locator('#workshop-menu');
      const contents = page.locator('#contents-dialog');
      await menu.tap();
      await contents.waitFor();
      await page.locator('#menu-notes').tap();
      await notes.waitFor();
      if (await contents.isVisible() || !(await page.locator('#notes-content').innerText()).trim()) failures.push(`${viewport.name}: touch menu does not switch to slide notes`);
      await notes.locator('[data-close]').tap();
      await menu.tap();
      await contents.locator(`#contents-list a[href="#${ids[4]}"]`).tap();
      await page.waitForSelector(`#${ids[4]}.active`);
      await menu.tap();
      await contents.locator('.touch-menu-actions a[href="/resources.html"]').tap();
      await page.waitForURL(new URL('/resources.html', baseUrl).href);
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector(`#${ids[4]}.active`);
      if (new URL(page.url()).hash !== `#/${ids[4]}`) failures.push(`${viewport.name}: browser Back did not restore the slide URL`);
    }
    if (viewport.name === 'mobile') {
      const id = ids[4];
      await go(id);
      const hash = new URL(page.url()).hash;
      if (touchSession) {
        const x = Math.round(viewport.width * 0.5);
        const y = Math.round(viewport.height * 0.5);
        await dispatchTouchPath([25, 45, 65, 95].map((distance) => [{ id: 0, x: x - distance, y }, { id: 1, x: x + distance, y }]));
        await page.waitForTimeout(100);
        if (await page.evaluate(() => window.visualViewport.scale <= 1.01)) failures.push(`${viewport.name}: native pinch does not zoom the page`);
        await expectCurrent(id, 'pinch gesture changes the active slide');
        await touchSession.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
      }
      const landscape = viewports.find(({ name }) => name === 'mobile-landscape');
      for (const size of [landscape, viewport]) {
        await page.setViewportSize({ width: size.width, height: size.height });
        const orientation = size.width > size.height ? 'landscape' : 'portrait';
        await page.waitForFunction((direction) => {
          const slide = document.querySelector('.step.active')?.getBoundingClientRect();
          return matchMedia(`(orientation: ${direction})`).matches && slide && slide.width <= innerWidth + 3 && slide.height <= innerHeight + 3;
        }, orientation);
        await expectCurrent(id, `rotation to ${orientation} changed the active slide`);
        if (new URL(page.url()).hash !== hash) failures.push(`${viewport.name}: rotation to ${orientation} changed the slide URL`);
      }
    }
    await go(ids.at(-1));
    const resources = page.locator('.step.active a[href="/resources.html"]');
    if (viewport.touch) await resources.tap();
    else await resources.click();
    await page.waitForURL(new URL('/resources.html', baseUrl).href);
    if (await page.locator('h1').count() !== 1) failures.push(`${viewport.name}: resources page has no unique main heading`);
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) failures.push(`${viewport.name}: resources page has horizontal overflow`);
    if (viewport.name === 'mobile') await page.screenshot({ path: path.join(output, 'resources-mobile.png'), fullPage: true });
    const back = page.getByRole('link', { name: /back to the presentation/i });
    if (viewport.touch) await back.tap();
    else await back.click();
    await page.waitForSelector(`#${ids[0]}.active`);
    await context.close();
    console.log(`Checked ${viewport.name}: ${ids.length} slides, navigation, dialogs and resources.`);
  }
  const motionContext = await browser.newContext({ viewport: { width: 2100, height: 700 }, reducedMotion: 'no-preference' });
  try {
    const page = await motionContext.newPage();
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    const group = page.locator('#whoami [data-substep="1"]').first();
    await group.evaluate((element) => {
      const slide = element.closest('.step');
      const checkFrame = () => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        if (left < innerWidth && right > 0 && top < innerHeight && bottom > 0) {
          if (!slide.classList.contains('active')) element.dataset.seenAtEdge = 'true';
          const { visibility, opacity } = getComputedStyle(element);
          if (visibility !== 'hidden' || opacity !== '0') element.dataset.approachFlash = 'true';
        }
        if (slide.classList.contains('present')) element.dataset.approachChecked = 'true';
        else requestAnimationFrame(checkFrame);
      };
      requestAnimationFrame(checkFrame);
    });
    await page.keyboard.press('ArrowRight');
    await page.locator('#workshop-qa.active.present').waitFor();
    await page.keyboard.press('ArrowRight');
    await page.locator('#whoami [data-approach-checked="true"]').waitFor({ state: 'attached' });
    if (!await group.getAttribute('data-seen-at-edge')) failures.push('WHOAMI motion check never reached the next slide at the viewport edge');
    if (await group.getAttribute('data-approach-flash')) failures.push('WHOAMI substep content was visible while the camera was approaching');
    await group.evaluate((element) => {
      element.addEventListener('transitionend', (event) => {
        if (event.target === element && event.propertyName === 'opacity') element.dataset.fadeChecked = 'true';
      });
    });
    if (await group.evaluate((element) => getComputedStyle(element).opacity) !== '0') failures.push('WHOAMI substep content starts visible during sequential playback');
    await page.keyboard.press('ArrowRight');
    try {
      await page.locator('#whoami [data-fade-checked="true"]').waitFor({ timeout: 3000 });
    } catch {
      failures.push('WHOAMI did not complete an opacity fade when revealing its first substep');
    }
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('End');
    const hasHiddenSubstep = () => page.locator('#whoami [data-substep]').evaluateAll((elements) => elements.some((element) => {
      const style = getComputedStyle(element);
      return style.visibility !== 'visible' || Number(style.opacity) !== 1;
    }));
    if (await hasHiddenSubstep()) failures.push('departed slide content stays faded after an interrupted reveal');
    await page.goBack();
    await page.locator('#whoami.active').waitFor();
    if (await hasHiddenSubstep()) failures.push('WHOAMI content fades again on a quick browser Back');
  } finally {
    await motionContext.close();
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
  const report = { engine, steps: stepCount, viewports: viewports.map(({ name, width, height }) => ({ name, width, height })), screenshots: screenshots.length, failures };
  await writeFile(path.join(output, 'browser-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  if (failures.length) {
    console.error(`Browser QA failed (${failures.length}):\n${failures.map((failure) => `  - ${failure}`).join('\n')}`);
    process.exitCode = 1;
  } else console.log(`Browser QA passed in ${engine}: ${stepCount} slides across ${viewports.length} viewports, no overflow or missing assets, navigation boundaries verified. Screenshots: ${path.relative(root, output)}/`);
} finally {
  await browser.close();
  server?.kill();
}
