const request = require('supertest');
const app = require('../../src/app');

describe('API /auth', () => {
  const userData = {
    email: 'api@test.com',
    password: 'password123',
    name: 'API User',
  };

  test('POST /api/auth/register - 201 и объект с id, email, name, token', async () => {
    const res = await request(app).post('/api/auth/register').send(userData);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ email: userData.email, name: userData.name });
    expect(res.body.id).toBeDefined();
    expect(res.body.token).toBeDefined();
  });

  test('POST /api/auth/register - 400 при дублирующемся email', async () => {
    await request(app).post('/api/auth/register').send(userData);
    const res = await request(app).post('/api/auth/register').send(userData);
    expect(res.status).toBe(400);
  });

  test('POST /api/auth/register - 400 при коротком пароле', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...userData, email: 'short@test.com', password: '123' });
    expect(res.status).toBe(400);
  });

  test('POST /api/auth/login - 200 и JWT при корректных данных', async () => {
    await request(app).post('/api/auth/register').send(userData);
    const res = await request(app).post('/api/auth/login').send({
      email: userData.email,
      password: userData.password,
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('POST /api/auth/login - 401 при неверном пароле', async () => {
    await request(app).post('/api/auth/register').send(userData);
    const res = await request(app).post('/api/auth/login').send({
      email: userData.email,
      password: 'wrong',
    });
    expect(res.status).toBe(401);
  });

  test('POST /api/auth/logout - очищает cookie token и возвращает 200', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
    const setCookie = res.headers['set-cookie'] || [];
    expect(setCookie.join(';')).toMatch(/token=;/);
  });
});
