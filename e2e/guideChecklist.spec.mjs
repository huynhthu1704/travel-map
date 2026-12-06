// TC-124…TC-127, TC-130 — Guide suggestions to a trip checklist (REQ-064…REQ-067, REQ-070), the whole flow.
// Demo data: the demo user can edit t1 "Singapore & Malaysia" (owner) and t2 "Kyoto 2027" (member), not t3.
import { test, expect, openApp, demoData } from './fixtures.mjs';

const FLAGS = { guide: true, guideChecklist: true };
const TIP = 'Miễn visa 30 ngày.';
const btn = (page) => page.getByRole('button', { name: `Thêm vào checklist: ${TIP}` });
const toast = (page) => page.locator('.toast');

test('REQ-064, REQ-065, REQ-070: every suggestion has its button; pick an editable trip and the item is on its checklist @phone', async ({ page }) => {
  await openApp(page, '#/guide/SG', { flags: FLAGS });
  await expect(page.getByRole('button', { name: /^Thêm vào checklist: / }).first()).toBeVisible();
  await btn(page).focus();
  await page.keyboard.press('Enter'); // reached and used with the keyboard (REQ-070)
  const sheet = page.getByRole('dialog').last();
  await expect(sheet).toContainText('Thêm vào chuyến nào?');
  await expect(sheet.getByRole('button', { name: /Singapore & Malaysia/ })).toBeEnabled();
  await expect(sheet.getByRole('button', { name: /Kyoto 2027/ })).toBeEnabled();
  await expect(sheet.getByRole('button', { name: /Bali 2027/ })).toHaveCount(0);
  await expect(sheet).toContainText('Chỉ hiện các chuyến đi mà bạn sửa được checklist.');
  await sheet.getByRole('button', { name: /Singapore & Malaysia/ }).click();
  await expect(toast(page)).toContainText('Đã thêm vào checklist “Singapore & Malaysia”');
  await expect(page.getByRole('button', { name: `Đã thêm vào checklist: ${TIP}` })).toBeVisible();
  await page.goto('#/trips/t1?tab=checklist');
  await expect(page.locator('.check-items li').filter({ hasText: TIP })).toHaveCount(1);
});

test('REQ-066: a trip that already has the suggestion cannot be picked; another trip still can', async ({ page }) => {
  await openApp(page, '#/guide/SG', { flags: FLAGS });
  await btn(page).click();
  await page.getByRole('dialog').last().getByRole('button', { name: /Singapore & Malaysia/ }).click();
  await expect(toast(page)).toContainText('Singapore & Malaysia');
  await page.getByRole('button', { name: `Đã thêm vào checklist: ${TIP}` }).click();
  const sheet = page.getByRole('dialog').last();
  await expect(sheet.getByRole('button', { name: /Singapore & Malaysia/ })).toBeDisabled();
  await expect(sheet.getByRole('button', { name: /Singapore & Malaysia/ })).toContainText('Đã có trong checklist này');
  await sheet.getByRole('button', { name: /Kyoto 2027/ }).click();
  await expect(toast(page)).toContainText('Đã thêm vào checklist “Kyoto 2027”');
  await page.goto('#/trips/t1?tab=checklist');
  await expect(page.locator('.check-items li').filter({ hasText: TIP })).toHaveCount(1);
});

test('REQ-067: offline, nothing is added and a red message says what to do; a retry adds it once', async ({ page }) => {
  await openApp(page, '#/guide/SG', { flags: FLAGS });
  await page.evaluate(() => Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false }));
  await btn(page).click();
  await page.getByRole('dialog').last().getByRole('button', { name: /Singapore & Malaysia/ }).click();
  await expect(page.locator('.toast--error')).toContainText('Chưa thêm được.');
  await expect(page.getByRole('dialog').last()).toBeVisible(); // still open, so the traveller can try again
  await page.evaluate(() => Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true }));
  await page.getByRole('dialog').last().getByRole('button', { name: /Singapore & Malaysia/ }).click();
  await expect(toast(page)).toContainText('Đã thêm vào checklist “Singapore & Malaysia”');
  await page.goto('#/trips/t1?tab=checklist');
  await expect(page.locator('.check-items li').filter({ hasText: TIP })).toHaveCount(1);
});

test('REQ-065, REQ-066: with one editable trip the tip is added directly; a second tap adds nothing and says so', async ({ page }) => {
  const data = demoData();
  data.trips = data.trips.filter((tr) => tr.id !== 't2'); // only t1 is editable (t3 belongs to someone else)
  await openApp(page, '#/guide/SG', { flags: FLAGS, data });
  await btn(page).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(toast(page)).toContainText('Đã thêm vào checklist “Singapore & Malaysia”');
  await page.getByRole('button', { name: `Đã thêm vào checklist: ${TIP}` }).click();
  await expect(toast(page)).toContainText('Đã có trong checklist “Singapore & Malaysia”, không thêm lần nữa');
  await page.goto('#/trips/t1?tab=checklist');
  await expect(page.locator('.check-items li').filter({ hasText: TIP })).toHaveCount(1);
});

test('REQ-065: without an editable trip the sheet says so, offers to create one and saves nothing', async ({ page }) => {
  const data = demoData();
  data.trips = data.trips.filter((tr) => tr.id === 't3'); // view of someone else's trip only
  await openApp(page, '#/guide/SG', { flags: FLAGS, data });
  await btn(page).click();
  const sheet = page.getByRole('dialog').last();
  await expect(sheet).toContainText('Bạn cần có chuyến đi trước');
  await expect(sheet.getByRole('link', { name: /Tạo chuyến/ })).toHaveAttribute('href', '#/trips?new=1');
  await expect(sheet.getByRole('button', { name: /Bali 2027/ })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Huỷ' }).click();
  await expect(page.getByRole('button', { name: `Thêm vào checklist: ${TIP}` })).toBeVisible(); // nothing added
});
