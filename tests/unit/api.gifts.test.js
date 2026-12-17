const request = require('supertest');
const app = require('../../src/app');
const { Gift } = require('../../src/models');

describe('API /gifts', () => {
  test('GET /api/gifts - 200 и массив подарков', async () => {
    await Gift.create({ title: 'G1', priceInPoints: 10 });
    const res = await request(app).get('/api/gifts');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(1);
  });

  test('GET /api/gifts/:id - 200 и объект подарка', async () => {
    const gift = await Gift.create({ title: 'G2', priceInPoints: 20 });
    const res = await request(app).get(`/api/gifts/${gift.id}`);
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('G2');
  });

  test('GET /api/gifts/:id - 404 для несуществующего id', async () => {
    const res = await request(app).get('/api/gifts/99999');
    expect(res.status).toBe(404);
  });
});