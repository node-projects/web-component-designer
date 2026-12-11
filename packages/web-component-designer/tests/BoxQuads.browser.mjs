import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

test('viewport quads retain corner order for mirrored and half-turned elements and text', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><div style="scale:-1 1"><span>Mirror</span></div><div style="rotate:180deg"><span>Turn</span></div>');
    const source = await readFile(new URL('../src/elements/helper/getBoxQuads.js', import.meta.url), 'utf8');
    await page.addScriptTag({ type: 'module', content: source + '\naddPolyfill(window, true);' });
    const directions = await page.evaluate(() => Array.from(document.querySelectorAll('span'), span =>
      [span, span.firstChild].map(node => {
        const { p1, p2, p4 } = node.getBoxQuads()[0];
        return [Math.sign(p2.x - p1.x), Math.sign(p4.y - p1.y)];
      })));
    assert.deepEqual(directions, [[[-1, 1], [-1, 1]], [[-1, -1], [-1, -1]]]);
  } finally {
    await browser.close();
  }
});
