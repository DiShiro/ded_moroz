const request = require('supertest');
const app = require('../../src/app');

describe('API /me', () => {
  let token;

  beforeEach(async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'me@test.com',
      password: 'password123',
      name: 'Me',
    });
    token = res.body.token;
  });

  test('GET /api/me - 200 и данные пользователя (id, email, name, points)', async () => {
    const res = await request(app)
      .get('/api/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ email: 'me@test.com', name: 'Me', points: 100 });
    expect(res.body.id).toBeDefined();
  });

  test('GET /api/me - не возвращает поле passwordHash', async () => {
    const res = await request(app)
      .get('/api/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.body.passwordHash).toBeUndefined();
  });

  test('GET /api/me - 401 без авторизации', async () => {
    const res = await request(app).get('/api/me');
    expect(res.status).toBe(401);
  });
});