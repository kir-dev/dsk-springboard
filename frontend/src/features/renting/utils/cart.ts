import type { Equipment } from '@/api/types';
import { isDay, type LocalMoment, type LocalPeriod } from '@/lib/time';

/** Names, images and free pieces are never stored, because those can change on the server. */
export interface Cart {
  period: LocalPeriod | null;
  items: CartItem[];
}

export interface CartItem {
  equipmentId: string;
  count: number;
}

/** A cart item together with what the server knows about it now. */
export interface CartLine extends CartItem {
  equipment?: Equipment;
  problem: 'gone' | 'not-enough' | null;
}

export const EMPTY_CART: Cart = { period: null, items: [] };

export const countOf = (cart: Cart, equipmentId: string) =>
  cart.items.find((item) => item.equipmentId === equipmentId)?.count ?? 0;

/** Zero removes the item. */
export function withCount(cart: Cart, equipmentId: string, count: number): Cart {
  if (count <= 0) return { ...cart, items: cart.items.filter((item) => item.equipmentId !== equipmentId) };
  const known = cart.items.some((item) => item.equipmentId === equipmentId);
  return {
    ...cart,
    items: known
      ? cart.items.map((item) => (item.equipmentId === equipmentId ? { ...item, count } : item))
      : [...cart.items, { equipmentId, count }],
  };
}

/**
 * Compares the cart with the current stock. Problems are only marked, the user decides what to do with them.
 *
 * @param upToDate false while [current] still belongs to an earlier state of the cart
 */
export function checkCart(cart: Cart, current: Equipment[] = [], upToDate: boolean): CartLine[] {
  return cart.items.map((item) => {
    const equipment = current.find(({ id }) => id === item.equipmentId);
    const problem = !equipment ? 'gone' : item.count > (equipment.availableCount ?? 0) ? 'not-enough' : null;
    return { ...item, equipment, problem: upToDate ? problem : null };
  });
}

/** Reads a stored cart. Whatever is not understood, for example from an older version of the site, is left out. */
export function parseCart(stored: string | null): Cart {
  try {
    const cart = JSON.parse(stored ?? 'null');
    if (!cart || !Array.isArray(cart.items)) return EMPTY_CART;
    return { period: isPeriod(cart.period) ? cart.period : null, items: cart.items.filter(isItem) };
  } catch {
    return EMPTY_CART;
  }
}

const isItem = (item: Partial<CartItem> | null): item is CartItem =>
  typeof item?.equipmentId === 'string' && Number.isInteger(item.count) && item.count! > 0;

const isMoment = (moment: Partial<LocalMoment> | null | undefined): moment is LocalMoment =>
  isDay(moment?.day) && Number.isInteger(moment?.minutes);

const isPeriod = (period: Partial<LocalPeriod> | null | undefined): period is LocalPeriod =>
  isMoment(period?.start) && isMoment(period?.end);
