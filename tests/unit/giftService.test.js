const giftService = require('../../src/services/giftService');
const { Gift } = require('../../src/models');

describe('giftService', () => {
  test('getAllGifts - возвращает пустой массив, если подарков нет', async () => {
    await expect(giftService.getAllGifts()).resolves.toEqual([]);
  });

  test('getAllGifts - возвращает все подарки, отсортированные по id', async () => {
    const g1 = await Gift.create({ title: 'A', priceInPoints: 10 });
    const g2 = await Gift.create({ title: 'B', priceInPoints: 20 });
    const gifts = await giftService.getAllGifts();
    expect(gifts.length).toBe(2);
    expect(gifts[0].id).toBe(g1.id);
    expect(gifts[1].id).toBe(g2.id);
  });

  test('getGiftById - возвращает подарок по существующему id', async () => {
    const created = await Gift.create({ title: 'Мишка', priceInPoints: 100 });
    const found = await giftService.getGiftById(created.id);
    expect(found).not.toBeNull();
    expect(found.title).toBe('Мишка');
  });

  test('getGiftById - возвращает null при несуществующем id', async () => {
    await expect(giftService.getGiftById(99999)).resolves.toBeNull();
  });

  test('createGift - создаёт подарок с переданными полями и stock=10 по умолчанию', async () => {
    const gift = await giftService.createGift({
      title: 'Конфеты',
      description: 'Вкусные',
      priceInPoints: 50,
    });
    expect(gift.title).toBe('Конфеты');
    expect(gift.stock).toBe(10);
  });

  test("createGift - устанавливает imageUrl = '/images/default-gift.png', если поле не передано", async () => {
    const gift = await giftService.createGift({ title: 'Книга', priceInPoints: 70 });
    expect(gift.imageUrl).toBe('/images/default-gift.png');
  });

  test("createGift - выбрасывает 'Missing fields' без title или priceInPoints", async () => {
    await expect(giftService.createGift({ priceInPoints: 50 })).rejects.toThrow('Missing fields');
    await expect(giftService.createGift({ title: 'X' })).rejects.toThrow('Missing fields');
  });

  test("createGift - выбрасывает 'Price cannot be negative' при отрицательной цене", async () => {
    await expect(
      giftService.createGift({ title: 'Долг', priceInPoints: -10 })
    ).rejects.toThrow('Price cannot be negative');
  });

  test('updateGift - обновляет title, description, priceInPoints', async () => {
    const gift = await giftService.createGift({ title: 'Старое', priceInPoints: 50 });
    const updated = await giftService.updateGift(gift.id, {
      title: 'Новое',
      description: 'Описание',
      priceInPoints: 99,
    });
    expect(updated.title).toBe('Новое');
    expect(updated.description).toBe('Описание');
    expect(updated.priceInPoints).toBe(99);
  });

  test("updateGift - выбрасывает 'Gift not found' при несуществующем id", async () => {
    await expect(giftService.updateGift(9999, { title: 'X' })).rejects.toThrow('Gift not found');
  });

  test('deleteGift - удаляет подарок из БД', async () => {
    const gift = await giftService.createGift({ title: 'Удалить', priceInPoints: 10 });
    await giftService.deleteGift(gift.id);
    await expect(Gift.findByPk(gift.id)).resolves.toBeNull();
  });

  test("deleteGift - выбрасывает 'Gift not found' при несуществующем id", async () => {
    await expect(giftService.deleteGift(9999)).rejects.toThrow('Gift not found');
  });
});