const orderService = require('../../src/services/orderService');
const { User, Gift } = require('../../src/models');

describe('orderService', () => {
  let user, gift;

  beforeEach(async () => {
    user = await User.create({
      email: 'u@test.com',
      passwordHash: 'hash',
      name: 'User',
      points: 100,
    });
    gift = await Gift.create({
      title: 'Подарок',
      priceInPoints: 50,
      stock: 5,
    });
  });

  test("createOrder — создаёт заказ со статусом 'pending', списывает баллы и уменьшает stock на 1", async () => {
    const order = await orderService.createOrder(user.id, gift.id);
    expect(order.status).toBe('pending');

    const dbUser = await User.findByPk(user.id);
    const dbGift = await Gift.findByPk(gift.id);
    expect(dbUser.points).toBe(50);
    expect(dbGift.stock).toBe(4);
  });

  test("createOrder — выбрасывает 'Not enough points' при недостатке баллов", async () => {
    const expensive = await Gift.create({ title: 'Дорого', priceInPoints: 500, stock: 5 });
    await expect(orderService.createOrder(user.id, expensive.id)).rejects.toThrow('Not enough points');
  });

  test("createOrder — выбрасывает 'Out of stock' при stock = 0", async () => {
    await gift.update({ stock: 0 });
    await expect(orderService.createOrder(user.id, gift.id)).rejects.toThrow('Out of stock');
  });

  test("createOrder — выбрасывает 'Gift not found' при несуществующем подарке", async () => {
    await expect(orderService.createOrder(user.id, 99999)).rejects.toThrow('Gift not found');
  });

  test('createOrder — при ошибке не изменяет баланс пользователя и stock подарка', async () => {
    const expensive = await Gift.create({ title: 'Дорого', priceInPoints: 500, stock: 3 });
    await expect(orderService.createOrder(user.id, expensive.id)).rejects.toThrow();

    const dbUser = await User.findByPk(user.id);
    const dbGift = await Gift.findByPk(expensive.id);
    expect(dbUser.points).toBe(100);
    expect(dbGift.stock).toBe(3);
  });

  test('getUserOrders — возвращает только заказы указанного пользователя', async () => {
    const other = await User.create({
      email: 'other@test.com',
      passwordHash: 'hash',
      name: 'Other',
      points: 100,
    });
    await orderService.createOrder(user.id, gift.id);
    await orderService.createOrder(other.id, gift.id);

    const orders = await orderService.getUserOrders(user.id);
    expect(orders.length).toBe(1);
    expect(orders[0].userId).toBe(user.id);
  });

  test('getUserOrders — возвращает пустой массив для пользователя без заказов', async () => {
    await expect(orderService.getUserOrders(user.id)).resolves.toEqual([]);
  });

  test("cancelOrder — меняет статус на 'cancelled', возвращает баллы и stock + 1", async () => {
    const order = await orderService.createOrder(user.id, gift.id);
    const cancelled = await orderService.cancelOrder(order.id, user.id);
    expect(cancelled.status).toBe('cancelled');

    const dbUser = await User.findByPk(user.id);
    const dbGift = await Gift.findByPk(gift.id);
    expect(dbUser.points).toBe(100);
    expect(dbGift.stock).toBe(5);
  });

  test("cancelOrder — выбрасывает 'Cannot cancel delivered' для доставленного заказа", async () => {
    const order = await orderService.createOrder(user.id, gift.id);
    await order.update({ status: 'delivered' });
    await expect(orderService.cancelOrder(order.id, user.id)).rejects.toThrow('Cannot cancel delivered');
  });

  test("cancelOrder — выбрасывает 'Already cancelled' при повторной отмене", async () => {
    const order = await orderService.createOrder(user.id, gift.id);
    await orderService.cancelOrder(order.id, user.id);
    await expect(orderService.cancelOrder(order.id, user.id)).rejects.toThrow('Already cancelled');
  });

  test("cancelOrder — выбрасывает 'Access denied' при попытке отменить чужой заказ", async () => {
    const other = await User.create({
      email: 'stranger@test.com',
      passwordHash: 'hash',
      name: 'Stranger',
      points: 100,
    });
    const order = await orderService.createOrder(user.id, gift.id);
    await expect(orderService.cancelOrder(order.id, other.id)).rejects.toThrow('Access denied');
  });

  test("cancelOrder — выбрасывает 'Order not found' при несуществующем заказе", async () => {
    await expect(orderService.cancelOrder(99999, user.id)).rejects.toThrow('Order not found');
  });
});