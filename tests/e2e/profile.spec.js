const { test, expect } = require('@playwright/test');

async function registerUser(page) {
  const email = `prof_${Date.now()}_${Math.floor(Math.random() * 1000)}@test.com`;
  await page.goto('/register');
  await page.fill('input[name="name"]', 'ProfileUser');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', 'password123');
  await page.click('button[type="submit"]');
  await page.waitForURL('/profile');
  return email;
}

test.describe('Профиль', () => {
  test('Страница /profile отображает имя и email и баланс в #points', async ({ page }) => {
    const email = await registerUser(page);
    await expect(page.locator('#name')).toHaveText('ProfileUser');
    await expect(page.locator('body')).toContainText(email);
    await expect(page.locator('#points')).toHaveText('100');
  });

  test('После заказа баланс меньше, после отмены возвращается к исходному', async ({ page }) => {
    await registerUser(page);
    await page.goto('/gifts', { waitUntil: 'domcontentloaded' });

    const item = page.locator('.gift-item', { hasText: 'Сладости' }).first();
    await item.locator('.order-btn').click();
    await expect(page.locator('#msg')).toContainText('Заказ оформлен!');

    await page.goto('/profile');
    await expect(page.locator('#points')).toHaveText('50');

    await page.goto('/orders');
    await page.locator('.cancel-btn').first().click();
    await page.waitForLoadState('networkidle');

    await page.goto('/profile');
    await expect(page.locator('#points')).toHaveText('100');
  });
});