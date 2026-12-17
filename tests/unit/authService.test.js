const authService = require('../../src/services/authService');
const { User } = require('../../src/models');

describe('authService', () => {
  const validUser = { email: 'santa@test.com', password: 'password123', name: 'Santa' };

  test('register - успешно создаёт пользователя и возвращает { user, token }', async () => {
    const res = await authService.register(validUser);
    expect(res.user).toBeDefined();
    expect(res.token).toBeDefined();
    expect(res.user.email).toBe(validUser.email);
  });

  test("register - выбрасывает 'Email already used' при дублирующемся email", async () => {
    await authService.register(validUser);
    await expect(authService.register(validUser)).rejects.toThrow('Email already used');
  });

  test("register - выбрасывает 'Password too short' при пароле короче 6 символов", async () => {
    await expect(
      authService.register({ ...validUser, password: '12345' })
    ).rejects.toThrow('Password too short');
  });

  test('register - новому пользователю начисляется стартовый баланс 100 баллов', async () => {
    const { user } = await authService.register(validUser);
    const dbUser = await User.findByPk(user.id);
    expect(dbUser.points).toBe(100);
  });

  test('login - возвращает JWT-токен при корректных email и пароле', async () => {
    await authService.register(validUser);
    const res = await authService.login({
      email: validUser.email,
      password: validUser.password,
    });
    expect(typeof res.token).toBe('string');
    expect(res.token.length).toBeGreaterThan(0);
  });

  test("login - выбрасывает 'User not found' при несуществующем email", async () => {
    await expect(
      authService.login({ email: 'no@user.com', password: 'password123' })
    ).rejects.toThrow('User not found');
  });

  test("login - выбрасывает 'Invalid password' при неверном пароле", async () => {
    await authService.register(validUser);
    await expect(
      authService.login({ email: validUser.email, password: 'wrongpass' })
    ).rejects.toThrow('Invalid password');
  });

  test('verifyToken - возвращает payload с id для валидного токена', async () => {
    const { user, token } = await authService.register(validUser);
    const payload = authService.verifyToken(token);
    expect(payload).toBeTruthy();
    expect(payload.id).toBe(user.id);
  });
});