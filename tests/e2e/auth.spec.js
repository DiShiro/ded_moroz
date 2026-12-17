const { test, expect } = require('@playwright/test');

test.describe('Авторизация', () => {
  const uniqueEmail = () =>
    `user_${Date.now()}_${Math.floor(Math.random() * 1000)}@test.com`;

  async function registerUser(page, email, name = 'User', password = 'password123') {
    await page.goto('/register');
    await page.fill('input[name="name"]', name);
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', password);
    await page.click('button[type="submit"]');
    await page.waitForURL('/profile');
  }

  
  async function logoutViaButton(page) {
    const respPromise = page.waitForResponse(
      r => r.url().endsWith('/api/auth/logout') && r.status() === 200
    );
    await page.click('#logout');
    await respPromise;
    await page.waitForTimeout(400);
  }

  test('Главная / открывается и содержит заголовок «Дед Мороз»', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toContainText(/Мороз/);
  });

  test('Для гостя видны ссылки «Войти» и «Регистрация»', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Войти' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Регистрация' })).toBeVisible();
  });

  test('Для авторизованного видны «Профиль», «Мои заказы», «Выйти»', async ({ page }) => {
    await registerUser(page, uniqueEmail(), 'Test');
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Профиль' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Мои заказы' })).toBeVisible();
    await expect(page.locator('#logout')).toBeVisible();
  });

  test('Страница /register отображает форму с полями name, email, password', async ({ page }) => {
    await page.goto('/register');
    await expect(page.locator('input[name="name"]')).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
  });

  test('Регистрация перенаправляет на /profile, баланс 100', async ({ page }) => {
    await registerUser(page, uniqueEmail(), 'New User');
    await expect(page.locator('#points')).toHaveText('100');
  });

  test('Регистрация с занятым email показывает ошибку', async ({ page }) => {
    const email = uniqueEmail();
    await registerUser(page, email, 'User1');

    await page.goto('/register');
    await page.fill('input[name="name"]', 'User2');
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page.locator('#error')).toContainText('Email already used');
  });

  test('Логин с корректными данными перенаправляет на /profile', async ({ page }) => {
    const email = uniqueEmail();
    await registerUser(page, email, 'LoginUser');
    await page.goto('/');
    await logoutViaButton(page);

    await page.goto('/login');
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL('/profile');
  });

  test('Логин с неверным паролем показывает ошибку в #error', async ({ page }) => {
    const email = uniqueEmail();
    await registerUser(page, email, 'WrongPass');
    await page.goto('/');
    await logoutViaButton(page);

    await page.goto('/login');
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', 'wrong');
    await page.click('button[type="submit"]');
    await expect(page.locator('#error')).toContainText('Invalid password');
  });

  test('Кнопка «Выйти» возвращает на главную', async ({ page }) => {
    await registerUser(page, uniqueEmail(), 'LogoutUser');
    await page.goto('/');
    await logoutViaButton(page);
    await page.goto('/profile');
    await page.waitForURL(/\/login/);
  });

  test('Попытка открыть /profile без авторизации перенаправляет на /login', async ({ page }) => {
    await page.goto('/profile');
    await page.waitForURL(/\/login/);
  });
});