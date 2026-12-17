const { test, expect } = require('@playwright/test');

async function registerAndGoToGifts(page) {
  const email = `orders_${Date.now()}_${Math.floor(Math.random() * 1000)}@test.com`;
  await page.goto('/register');
  await page.fill('input[name="name"]', 'OrderUser');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', 'password123');
  await page.click('button[type="submit"]');
  await page.waitForURL('/profile');
  await page.goto('/gifts', { waitUntil: 'domcontentloaded' });
}

async function orderGiftByTitle(page, title) {
  const item = page.locator('.gift-item', { hasText: title }).first();
  await item.locator('.order-btn').click();
  await expect(page.locator('#msg')).toContainText('Заказ оформлен!');
}

test.describe('Заказы', () => {
  test('Оформление при достаточном балансе показывает «Заказ оформлен!»', async ({ page }) => {
    await registerAndGoToGifts(page);
    await orderGiftByTitle(page, 'Сладости');
  });

  test('Баланс в шапке каталога уменьшается на цену подарка', async ({ page }) => {
    await registerAndGoToGifts(page);
    await expect(page.locator('#points')).toHaveText('100');
    await orderGiftByTitle(page, 'Сладости');
    await expect(page.locator('#points')).toHaveText('50');
  });

  test('Оформление при недостатке баллов показывает ошибку', async ({ page }) => {
    await registerAndGoToGifts(page);
    const item = page.locator('.gift-item', { hasText: 'Настольная игра' }).first();
    await item.locator('.order-btn').click();
    await expect(page.locator('#msg')).toContainText('Not enough points');
  });

  test('Оформленный заказ появляется на /orders и содержит название, цену, статус pending, кнопку «Отменить»', async ({ page }) => {
    await registerAndGoToGifts(page);
    await orderGiftByTitle(page, 'Сладости');
    await page.goto('/orders');

    const row = page.locator('#orderList li').first();
    await expect(row).toContainText('Сладости');
    await expect(row).toContainText('50');
    await expect(row.locator('.status')).toHaveText('pending');
    await expect(row.locator('.cancel-btn')).toBeVisible();
  });

  test('После отмены статус меняется на cancelled, кнопка исчезает, баланс восстанавливается', async ({ page }) => {
    await registerAndGoToGifts(page);
    await orderGiftByTitle(page, 'Сладости');
    await page.goto('/orders');

    await page.locator('.cancel-btn').first().click();
    await page.waitForLoadState('networkidle');

    const updatedRow = page.locator('#orderList li').first();
    await expect(updatedRow.locator('.status')).toHaveText('cancelled');
    await expect(updatedRow.locator('.cancel-btn')).toHaveCount(0);

    await page.goto('/profile');
    await expect(page.locator('#points')).toHaveText('100');
  });
});