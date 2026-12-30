import { useMemo, useSyncExternalStore } from 'react';
import type { LocalPeriod } from '@/lib/time';
import { type Cart, EMPTY_CART, parseCart, withCount } from '../utils/cart';

const keyOf = (userId: string) => `dsk.cart.${userId}`;

/** For reading it outside of the components. */
export const readCart = (userId: string): Cart => parseCart(localStorage.getItem(keyOf(userId)));

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // The browser only sends this event to the other tabs.
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** The cart of the user in the storage of the browser. It stays there until it is sent or emptied. */
export function useCart(userId: string) {
  const key = keyOf(userId);
  const stored = useSyncExternalStore(subscribe, () => localStorage.getItem(key));
  const cart = useMemo(() => parseCart(stored), [stored]);

  const change = (update: (cart: Cart) => Cart) => {
    // Read again, because another tab may have changed it since the last render.
    localStorage.setItem(key, JSON.stringify(update(readCart(userId))));
    listeners.forEach((listener) => listener());
  };

  return {
    cart,
    setCount: (equipmentId: string, count: number) => change((current) => withCount(current, equipmentId, count)),
    setPeriod: (period: LocalPeriod) => change((current) => ({ ...current, period })),
    clear: () => change(() => EMPTY_CART),
  };
}
