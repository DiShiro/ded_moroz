const { test, expect } = require('@playwright/test');

test.describe('Подарки', () => {
  const gotoGifts = page => page.goto('/gifts', { waitUntil: 'domcontentloaded' });

  test('Страница /gifts открывается и отображает список подарков', async ({ page }) => {
    await gotoGifts(page);
    await expect(page.locator('#giftList')).toBeVisible();
  });

  test('В каталоге не менее 5 подарков (из сидеров)', async ({ page }) => {
    await gotoGifts(page);
    const count = await page.locator('.gift-item').count();
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test('Атрибут src у каждой картинки не пустой', async ({ page }) => {
    await gotoGifts(page);
    const srcs = await page
      .locator('.gift-item img')
      .evaluateAll(imgs => imgs.map(i => i.getAttribute('src')));
    expect(srcs.length).toBeGreaterThan(0);
    for (const src of srcs) expect(src).toBeTruthy();
  });

  test('При подмене src на битый URL срабатывает onerror и подставляется /images/default-gift.png', async ({ page }) => {
    await gotoGifts(page);
    const img = page.locator('.gift-item img').first();
    await img.evaluate(el => {
      el.src = '/__missing__.png';
    });
    await expect(img).toHaveAttribute('src', '/images/default-gift.png', { timeout: 5000 });
  });

  test('Для гостя кнопки «Оформить» не отображаются', async ({ page }) => {
    await gotoGifts(page);
    await expect(page.locator('.order-btn')).toHaveCount(0);
  });

  test('Для авторизованного видны кнопки «Оформить» у подарков с stock > 0', async ({ page }) => {
    await page.goto('/register');
    await page.fill('input[name="name"]', 'GiftViewer');
    await page.fill(
      'input[name="email"]',
      `gift_${Date.now()}_${Math.floor(Math.random() * 1000)}@test.com`
    );
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL('/profile');

    await gotoGifts(page);
    const enabledButtons = await page.locator('.order-btn:not([disabled])').count();
    expect(enabledButtons).toBeGreaterThan(0);
  });
});