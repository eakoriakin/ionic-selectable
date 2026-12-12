import { expect, test, type Page } from '@playwright/test';

async function openSelector(page: Page, path: string) {
  await page.goto(path);
  const field = page.locator('ionic-selectable');
  await field.locator('button.ionic-selectable-cover').click();
  const modal = page.locator('ionic-selectable-modal');
  await expect(modal).toBeVisible();
  expect(await page.evaluate(() => 'Zone' in window)).toBe(false);
  return { field, modal, rows: modal.locator('.ionic-selectable-item') };
}

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
  const messages = await page.consoleMessages();
  expect(messages.filter(message => message.type() === 'error').map(message => message.text())).toEqual([]);
});

test('async search replaces the spinner with results and handles empty results', async ({ page }) => {
  const { field, modal, rows } = await openSelector(page, '/on-search');
  const input = modal.locator('ion-searchbar input');
  await input.fill('Germany');
  await expect(modal.locator('.ionic-selectable-spinner')).toBeVisible();
  await expect(rows).toHaveText(['Brake - 8 (Germany)']);
  await expect(modal.locator('.ionic-selectable-spinner')).toBeHidden();
  await input.fill('no-such-port');
  await expect(modal.getByText('No items found.')).toBeVisible();
  await expect(rows).toHaveCount(0);
  await input.fill('Tokai');
  await rows.getByText('Tokai', { exact: false }).click();
  await expect(modal).toHaveCount(0);
  await expect(field).toHaveText('Tokai');
});

test('reactive form selection and reset update the value and validation', async ({ page }) => {
  const { field, modal, rows } = await openSelector(page, '/form-control');
  await rows.getByText('Tokai', { exact: true }).click();
  await expect(modal).toHaveCount(0);
  await expect(field).toHaveText('Tokai');
  await page.locator('ion-button').filter({ hasText: 'Clear' }).click();
  await expect(field).toHaveText('');
  await expect(page.locator('ion-badge')).toHaveText('Invalid');
  await field.locator('button').click();
  await rows.getByText('Brake', { exact: true }).click();
  await expect(field).toHaveText('Brake');
  await expect(page.locator('ion-badge')).toHaveText('Valid');
});

test('the host updates the confirmation limit while the overlay is open', async ({ page }) => {
  const { field, modal, rows } = await openSelector(page, '/min-max-selection');
  const ok = modal.locator('ion-button').filter({ hasText: 'OK' }).locator('button');
  await expect(ok).toBeDisabled();
  await rows.getByText('Tokai').click();
  await expect(ok).toBeEnabled();
  for (const name of ['Vladivostok', 'Navlakhi', 'Cayman Brac']) {
    await rows.getByText(name).click();
  }
  await expect(ok).toBeDisabled();
  await rows.getByText('Cayman Brac').click();
  await ok.click();
  await expect(field.locator('.ionic-selectable-value-item')).toHaveText(['Tokai', 'Vladivostok', 'Navlakhi']);
  await expect(modal).toHaveCount(0);
  await field.locator('button').click();
  await expect(ok).toBeEnabled();
  await modal.locator('ion-button').filter({ hasText: 'Clear' }).click();
  await expect(field).toHaveText('');
});

test('virtual scrolling displays the filtered list and commits the selection', async ({ page }) => {
  const { field, modal, rows } = await openSelector(page, '/virtual-scroll');
  await expect(modal.locator('cdk-virtual-scroll-viewport')).toBeVisible();
  await modal.locator('ion-searchbar input').fill('Brake');
  await expect(rows).toHaveText(['Brake']);
  await rows.click();
  await expect(field).toHaveText('Brake');
});

test('infinite scrolling shows the next page without another click', async ({ page }) => {
  const { rows } = await openSelector(page, '/infinite-scroll');
  await expect(rows).toHaveCount(15);
  await rows.first().hover();
  await page.mouse.wheel(0, 1000);
  await expect(rows).toHaveCount(30);
});

test('editing and deleting an async result refreshes the open list', async ({ page }) => {
  const { modal, rows } = await openSelector(page, '/editing-async');
  await modal.locator('ion-searchbar input').fill('Tokai');
  await expect(rows).toHaveText(['Tokai (Japan)']);
  await rows.locator('ion-button').first().click();
  const editor = modal.locator('.ionic-selectable-add-item-template');
  await editor.locator('ion-input input').fill('New Tokai');
  await editor.locator('ion-button').filter({ hasText: 'Save' }).click();
  await expect(editor).toHaveCount(0);
  await expect(rows).toHaveText(['New Tokai (Japan)']);
  await rows.locator('ion-button').last().click();
  await expect(rows).toHaveCount(0);
  await expect(modal.locator('.ionic-selectable-spinner')).toHaveCount(0);
  await expect(modal.getByText('No items found.')).toBeVisible();
});

test('adding a port through a nested selector filters the list to the new item', async ({ page }) => {
  const { field, modal, rows } = await openSelector(page, '/editing');
  await modal.getByRole('button', { name: 'Add', exact: true }).click();
  const editor = modal.locator('.ionic-selectable-add-item-template');
  await editor.locator('ion-input input').fill('Test Harbour');
  await editor.locator('ionic-selectable button').click();
  await page.locator('ionic-selectable-modal').last().getByText('Japan', { exact: true }).click();
  await expect(modal).toHaveCount(1);
  await editor.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(rows).toHaveText(['Test Harbour (Japan)']);
  await rows.locator('ion-label').click();
  await expect(modal).toHaveCount(0);
  await expect(field).toHaveText('Test Harbour');
});
