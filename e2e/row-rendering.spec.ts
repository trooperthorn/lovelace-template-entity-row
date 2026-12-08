import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'fs';
import { join } from 'path';

// This package is ESM ("type": "module" in package.json) - __dirname isn't
// defined; import.meta.dirname is the ESM equivalent (Node 20.11+/21.2+).
const BUNDLE = readFileSync(join(import.meta.dirname, '../template-entity-row.js'), 'utf-8');

// state-badge (and ha-entity-toggle, when toggle: true) are real Home
// Assistant frontend internals not available outside a running HA frontend.
// Stubbed here as plain placeholders so these screenshots verify this card's
// OWN wrapper/layout/CSS - the part it actually controls - not the full
// visual output a real HA instance would produce for the icon itself. The
// placeholder styles itself through its own :host rule because the badge
// lives inside the row's shadow root, where a page-level `state-badge {}`
// rule never reaches (an earlier version relied on one, so the badge was an
// empty zero-size element).
// hui-generic-entity-row is deliberately left undefined, the same as when
// this resource loads before Home Assistant defines it.
// template-entity-row's :host is `display: inline` (correct for its real
// usage sitting inline in an entities-card row list), which doesn't give
// Playwright's element screenshot a stable box to measure standalone - an
// inline element has no well-defined bounding box the way a block element
// does. #test-container forces block layout around it for screenshot
// purposes only, without changing the component itself; a fixed min-height
// also means the "condition hides the row" case still has something to
// screenshot even when nothing renders inside.
const PAGE = `<!doctype html>
<html><head><meta charset="utf-8">
<style>
  body{margin:0;padding:16px;background:#fff;font-family:sans-serif;}
  #test-container{display:block;min-height:48px;border:1px dashed #ccc;padding:4px;}
</style>
</head><body>
<script>
  customElements.define('state-badge', class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).innerHTML =
        '<style>:host{display:inline-flex;width:40px;height:40px;background:#ddd;border-radius:50%;}</style>';
    }
  });
</script>
<div id="test-container"></div>
<script type="module">${BUNDLE}</script>
</body></html>`;

// The 2026-09 baselines were byte-identical blank boxes because the row threw
// while creating its shadow root and never rendered. A screenshot comparison
// alone cannot catch that once a blank baseline is committed, so every test
// also fails on any uncaught page error and asserts real content first.
let pageErrors: string[] = [];

test.beforeEach(async ({ page }) => {
  pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.setContent(PAGE, { waitUntil: 'load' });
  await page.waitForFunction(() => customElements.get('template-entity-row') !== undefined);
});

test.afterEach(() => {
  expect(pageErrors).toEqual([]);
});

// Creates the row in the same order Home Assistant's entities card does:
// create the element, configure it, hand it hass, then attach it.
async function mountRow(page: Page, config: Record<string, unknown>): Promise<void> {
  await page.evaluate((rowConfig) => {
    const el = document.createElement('template-entity-row') as any;
    el.setConfig(rowConfig);
    el.hass = { states: {} };
    document.getElementById('test-container')!.appendChild(el);
  }, config);
}

test('renders name, secondary text, and state from a literal config', async ({ page }) => {
  await mountRow(page, {
    type: 'custom:template-entity-row',
    name: 'Kitchen Leak Sensor',
    secondary: 'Line one\nLine two',
    state: 'Dry',
  });
  const row = page.locator('template-entity-row');
  await expect(row.locator('.info')).toContainText('Kitchen Leak Sensor');
  await expect(row.locator('.info')).toBeVisible();
  await expect(row.locator('.secondary')).toHaveText('Line one\nLine two');
  await expect(row.locator('.secondary')).toBeVisible();
  await expect(row.locator('.state')).toHaveText('Dry');
  await expect(row.locator('.state')).toBeVisible();
  await expect(row.locator('state-badge')).toBeVisible();
  await expect(page.locator('#test-container')).toHaveScreenshot('literal-config.png');
});

test('hides the row entirely when condition evaluates to a non-true literal', async ({ page }) => {
  await mountRow(page, {
    type: 'custom:template-entity-row',
    name: 'Hidden Row',
    condition: 'false',
  });
  const row = page.locator('template-entity-row');
  // The row must have rendered (its wrapper exists and carries the hidden
  // class) rather than merely failing to render, which looks the same.
  await expect(row.locator('#wrapper.hidden')).toBeAttached();
  await expect(row.locator('.info')).toContainText('Hidden Row');
  await expect(row.locator('.info')).toBeHidden();
  await expect(page.locator('#test-container')).toHaveScreenshot('condition-hidden.png');
});
