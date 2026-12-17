const request = require('supertest');
const app = require('../../src/app');
const { Gift } = require('../../src/models');

async function registerAndGetToken(email) {
  const res = await request(app).post('/api/auth/register').send({
    email,
    password: 'password123',
    name: 'Test',
  });
  return res.body.token;
}

describe('API /orders', () => {
  let token, gift;

  beforeEach(async () => {
    token = await registerAndGetToken('order@test.com');
    gift = await Gift.create({ title: 'Подарок', priceInPoints: 50, stock: 5 });
  });

  test('POST /api/orders - 201 при валидном запросе и достаточном балансе', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ giftId: gift.id });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('pending');
  });

  test('POST /api/orders - 401 без авторизации', async () => {
    const res = await request(app).post('/api/orders').send({ giftId: gift.id });
    expect(res.status).toBe(401);
  });

  test('POST /api/orders - 400 при недостатке баллов', async () => {
    const expensive = await Gift.create({ title: 'Дорого', priceInPoints: 500, stock: 5 });
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ giftId: expensive.id });
    expect(res.status).toBe(400);
  });

  test('GET /api/orders/my - 200 и заказы текущего пользователя', async () => {
    await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ giftId: gift.id });

    const res = await request(app)
      .get('/api/orders/my')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
  });

  test('GET /api/orders/my - 401 без авторизации', async () => {
    const res = await request(app).get('/api/orders/my');
    expect(res.status).toBe(401);
  });

  test('DELETE /api/orders/:id - 200 и отменяет заказ', async () => {
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ giftId: gift.id });

    const res = await request(app)
      .delete(`/api/orders/${orderRes.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
  });

  test('DELETE /api/orders/:id - 400 при попытке отменить чужой заказ', async () => {
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ giftId: gift.id });

    const otherToken = await registerAndGetToken('other@test.com');
    const res = await request(app)
      .delete(`/api/orders/${orderRes.body.id}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(res.status).toBe(400);
  });
});