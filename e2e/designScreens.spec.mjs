// REQ-073 (TC-132): a 360 px screenshot of every generated design screen, in Vietnamese and English, attached to
// the Playwright report that CI keeps with each run (Actions → run → Summary → Artifacts → playwright-report).
// The screens are static files (compass/design/<folder>/SCR-*.html); the rules are checked by compass/check-design.mjs.
import { test, expect } from '@playwright/test';
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { designFolders } from '../compass/check-design.mjs';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const screens = designFolders().flatMap((dir) => readdirSync(join(ROOT, dir)).filter((f) => /^SCR-.*\.html$/.test(f)).map((f) => `${dir}/${f}`));

test.use({ viewport: { width: 360, height: 780 } });

async function shoot(page, testInfo, file, name) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const lang of ['vi', 'en']) {
    await page.goto(pathToFileURL(join(ROOT, file)).href + (lang === 'en' ? '?lang=en' : ''));
    await page.evaluate(() => document.fonts.ready);
    const frame = page.locator('.dk-screen');
    await expect(frame.first()).toBeVisible();
    // a screen file: exactly its 360 px phone frame; the gallery: the whole page
    const shot = (await frame.count()) === 1 ? await frame.screenshot() : await page.screenshot({ fullPage: true });
    await testInfo.attach(`${name} · ${lang}`, { body: shot, contentType: 'image/png' });
    // REQ-075: DESIGN_SHOTS=<dir> also saves the PNGs, so a Claude session can look at them before asking for approval
    if (process.env.DESIGN_SHOTS) {
      mkdirSync(process.env.DESIGN_SHOTS, { recursive: true });
      writeFileSync(join(process.env.DESIGN_SHOTS, `${name.replace(/[^\w.-]+/g, '_')}-${lang}.png`), shot);
    }
  }
  expect(errors, 'no script errors').toEqual([]);
}

test('REQ-072: the design kit gallery renders in VI and EN', async ({ page }, testInfo) => {
  await shoot(page, testInfo, 'compass/design-kit/kit.html', 'kit gallery');
});

for (const file of screens) {
  test(`REQ-073: design screen ${file}`, async ({ page }, testInfo) => {
    await shoot(page, testInfo, file, file.replace('compass/design/', ''));
    // English really replaces the Vietnamese: no text left with a data-en that was not swapped
    await page.goto(pathToFileURL(join(ROOT, file)).href + '?lang=en');
    const unswapped = await page.$$eval('[data-en]', (els) => els.filter((e) => e.textContent !== e.getAttribute('data-en')).length);
    expect(unswapped).toBe(0);
  });
}
