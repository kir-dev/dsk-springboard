import { describe, expect, it } from 'vitest';
import { equipment } from '@/test/data';
import { type Cart, checkCart, countOf, EMPTY_CART, parseCart, withCount } from './cart';

const cart: Cart = {
  period: { start: { day: '2027-01-02', minutes: 600 }, end: { day: '2027-01-02', minutes: 720 } },
  items: [
    { equipmentId: 'ball', count: 2 },
    { equipmentId: 'tent', count: 1 },
  ],
};

describe('cart', () => {
  // Tests: adding, changing and removing an item.
  // Expected: only that item changes, and zero removes it.
  it('changes the number of pieces', () => {
    expect(countOf(withCount(cart, 'net', 1), 'net')).toBe(1);
    expect(withCount(cart, 'ball', 5).items).toEqual([{ equipmentId: 'ball', count: 5 }, cart.items[1]]);
    expect(withCount(cart, 'ball', 0).items).toEqual([cart.items[1]]);
  });

  // Tests: comparing the cart with the stock of the server.
  // Expected: missing and insufficient items are marked, but nothing is removed.
  it('marks the problems', () => {
    const lines = checkCart(cart, [equipment({ availableCount: 1 })], true);
    expect(lines.map((line) => line.problem)).toEqual(['not-enough', 'gone']);
  });

  // Tests: the same while the stock of the changed cart is still loading.
  // Expected: no false alarm.
  it('does not judge by outdated stock', () => {
    expect(checkCart(cart, [], false).map((line) => line.problem)).toEqual([null, null]);
  });

  // Tests: reading back a stored cart, and damaged ones.
  // Expected: good parts are kept, everything else is dropped without an error.
  it.each<[string, string | null, Cart]>([
    // As it was saved
    ['valid', JSON.stringify(cart), cart],
    // First visit
    ['missing', null, EMPTY_CART],
    // Not JSON
    ['broken', '{oops', EMPTY_CART],
    // Something else under the same key
    ['foreign', '"text"', EMPTY_CART],
    // Only parts of it are usable
    ['partly wrong', '{"period":{"start":"x"},"items":[null,{"equipmentId":"ball","count":-1}]}', EMPTY_CART],
  ])('reads a %s cart', (_name, stored, expected) => {
    expect(parseCart(stored)).toEqual(expected);
  });
});
