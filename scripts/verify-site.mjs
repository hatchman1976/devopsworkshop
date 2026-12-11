#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'src');
const html = await readFile(path.join(site, 'index.html'), 'utf8');
const pages = new Map([
  ['index.html', html],
  ['resources.html', await readFile(path.join(site, 'resources.html'), 'utf8')],
]);
const css = await readFile(path.join(site, 'styles.css'), 'utf8');
const js = await readFile(path.join(site, 'main.js'), 'utf8');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)].map((m) => [m[1], m[3]]));
const openings = [...html.matchAll(/<(?:section|div)\b[^>]*>/g)].filter((match) => (attrs(match[0]).class ?? '').split(/\s+/).includes('step'));
const idsFor = (source) => [...source.matchAll(/\sid\s*=\s*(["'])(.*?)\1/g)].map((m) => m[2]);
const allIds = idsFor(html);
check(allIds.length === new Set(allIds).size, 'HTML element IDs must be unique');
for (const [filename, source] of pages) {
  const ids = idsFor(source);
  check(ids.length === new Set(ids).size, `${filename}: HTML element IDs must be unique`);
}
check(/<html\b[^>]*\blang=["']en["']/.test(html), 'Document language must be English');
check(/\bid=["']impress["']/.test(html), 'Missing #impress root');
check(openings.length >= 25, 'Expected a complete workshop, with at least 25 steps');
let previousX = -Infinity;
let firstScale;
for (let i = 0; i < openings.length; i += 1) {
  const tag = openings[i];
  const a = attrs(tag[0]);
  const label = a.id || `step ${i + 1}`;
  const body = html.slice(tag.index + tag[0].length, openings[i + 1]?.index ?? html.length);
  check(Boolean(a.id), `${label}: missing ID`);
  const x = Number(a['data-x']);
  check(a['data-x'] !== undefined && Number.isFinite(x) && x > previousX, `${label}: data-x must increase from left to right`);
  previousX = x;
  check(Number(a['data-y'] ?? 0) === 0 && Number(a['data-z'] ?? 0) === 0, `${label}: slide must remain on the horizontal canvas`);
  for (const [name, value] of Object.entries(a)) {
    if (/^data-rotate/.test(name)) check(Number(value) === 0, `${label}: rotated slides are not allowed`);
  }
  const scale = Number(a['data-scale'] ?? 1);
  firstScale ??= scale;
  check(scale === firstScale, `${label}: slide scale must stay consistent for linear navigation`);
  check(/class=["'][^"']*\bnotes\b/.test(body), `${label}: missing speaker notes`);
  check(/<h[12]\b/.test(body), `${label}: missing visible heading`);
  const markers = [...body.matchAll(/\bdata-substep\s*=\s*(["'])(.*?)\1/g)];
  const substeps = [...new Set(markers.map((match) => Number(match[2])))].sort((a, b) => a - b);
  if (i < 2 || ['hiring-experience', 'questions'].includes(a.id)) check(substeps.length === 0, `${label}: slide must appear in full`);
  else check(substeps.length > 0 && substeps.every((number, index) => number === index + 1), `${label}: substep numbers must be consecutive starting at 1`);
  if (a['data-initial-substep'] !== undefined) {
    const initial = Number(a['data-initial-substep']);
    check(Number.isInteger(initial) && initial >= 0 && initial < substeps.length, `${label}: initial substep must leave at least one reveal`);
  }
}

const localAssets = new Set();
async function checkReference(raw, context, documentName = 'index.html') {
  const value = raw.replaceAll('&amp;', '&');
  if (/^(https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(value)) {
    check(!/^javascript:/i.test(value), `${context}: javascript URLs are not allowed`);
    return;
  }
  if (value.startsWith('#')) {
    check(idsFor(pages.get(documentName)).includes(decodeURIComponent(value.slice(1))), `${context}: missing anchor ${value}`);
    return;
  }
  let name = decodeURIComponent(value.split(/[?#]/)[0]);
  if (!name) return;
  if (name === '/') name = 'index.html';
  const assetPath = path.resolve(site, name.replace(/^\//, ''));
  check(assetPath.startsWith(`${site}${path.sep}`), `${context}: asset escapes src/`);
  try {
    check((await stat(assetPath)).isFile(), `${context}: ${name} is not a file`);
    localAssets.add(name);
    if (value.includes('#') && name.endsWith('.html')) {
      const targetName = name.replace(/^\//, '');
      const targetSource = pages.get(targetName) ?? await readFile(assetPath, 'utf8');
      check(idsFor(targetSource).includes(decodeURIComponent(value.slice(value.indexOf('#') + 1))), `${context}: missing target anchor ${value}`);
    }
  } catch { failures.push(`${context}: missing local asset ${name}`); }
}
for (const [filename, source] of pages) for (const match of source.matchAll(/<(?:img|script|link|source|a)\b[^>]*>/g)) {
  const a = attrs(match[0]);
  const kind = match[0].match(/^<(\w+)/)[1];
  if (kind === 'img') check('alt' in a, `Image ${a.src || '(unknown)'} needs alt text`);
  if (kind !== 'a' && a.src) check(!/^(https?:)?\/\//.test(a.src), `Runtime asset must be self-hosted: ${a.src}`);
  if (kind === 'link' && a.rel === 'stylesheet') check(!/^(https?:)?\/\//.test(a.href ?? ''), 'Stylesheets must be self-hosted');
  for (const attribute of ['src', 'href']) if (a[attribute]) await checkReference(a[attribute], `${filename}:${kind}`, filename);
  if (a.srcset) for (const candidate of a.srcset.split(',')) await checkReference(candidate.trim().split(/\s+/)[0], `${filename}:${kind}`, filename);
}
for (const match of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
  check(!/^(https?:)?\/\//.test(match[1]), `CSS asset must be self-hosted: ${match[1]}`);
  await checkReference(match[1], 'CSS');
}
check(/impress/i.test(js), 'Presentation runtime must initialize impress.js');
const topics = [
  ['CV and ATS', /\bATS\b/],
  ['recruiter screen', /recruiter/i],
  ['hiring manager', /hiring manager/i],
  ['take-home task', /take.home/i],
  ['coding', /coding/i],
  ['system design', /system design/i],
  ['SRE fundamentals', /error budget/i],
  ['Linux', /Linux/],
  ['Windows', /Windows/],
  ['Kubernetes', /Kubernetes/],
  ['cloud', /cloud/i],
  ['AI', /\bAI\b/],
  ['open-weight models', /open.weight/i],
  ['multi-agent work', /multi.agent|multiple agents/i],
];
for (const [topic, pattern] of topics) check(pattern.test(html), `Missing workshop topic: ${topic}`);
if (failures.length) {
  console.error(`Source check failed (${failures.length}):\n${failures.map((item) => `  - ${item}`).join('\n')}`);
  process.exitCode = 1;
} else {
  assert(openings.length > 0);
  console.log(`Source check passed: ${openings.length} horizontal steps, unique IDs, speaker notes, ${localAssets.size} local assets, all workshop topics.`);
}
