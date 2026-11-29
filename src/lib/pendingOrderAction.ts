const PENDING_CART_KEY = 'zorando_pending_cart_item';
const DIRECT_BUY_KEY = 'zorando_direct_buy_item';
const MAX_PENDING_AGE_MS = 60 * 60 * 1000; // 1 hour

export interface PendingOrderItemPayload {
  product: any;
  quantity: number;
  selectedVariation?: any;
  intent?: 'cart' | 'checkout';
  timestamp: number;
}

export function savePendingOrderItem(payload: Omit<PendingOrderItemPayload, 'timestamp'>): void {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify({
    ...payload,
    timestamp: Date.now(),
  });
  try {
    sessionStorage.setItem(PENDING_CART_KEY, serialized);
  } catch (_) {}
  try {
    localStorage.setItem(PENDING_CART_KEY, serialized);
  } catch (_) {}
}

export function peekPendingOrderItem(): PendingOrderItemPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(PENDING_CART_KEY) || localStorage.getItem(PENDING_CART_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.product) return null;
    if (parsed.timestamp && Date.now() - parsed.timestamp > MAX_PENDING_AGE_MS) {
      clearPendingOrderItem();
      return null;
    }
    return parsed;
  } catch (_) {
    return null;
  }
}

export function clearPendingOrderItem(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(PENDING_CART_KEY);
  } catch (_) {}
  try {
    localStorage.removeItem(PENDING_CART_KEY);
  } catch (_) {}
}

export function consumePendingOrderItem(): PendingOrderItemPayload | null {
  const item = peekPendingOrderItem();
  if (item) {
    clearPendingOrderItem();
  }
  return item;
}

export function saveDirectBuyItem(item: any): void {
  if (typeof window === 'undefined' || !item) return;
  const serialized = JSON.stringify({ item, timestamp: Date.now() });
  try {
    sessionStorage.setItem(DIRECT_BUY_KEY, serialized);
  } catch (_) {}
  try {
    localStorage.setItem(DIRECT_BUY_KEY, serialized);
  } catch (_) {}
}

export function getDirectBuyItem(): any | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(DIRECT_BUY_KEY) || localStorage.getItem(DIRECT_BUY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.item) return null;
    if (parsed.timestamp && Date.now() - parsed.timestamp > MAX_PENDING_AGE_MS) {
      clearDirectBuyItem();
      return null;
    }
    return parsed.item;
  } catch (_) {
    return null;
  }
}

export function clearDirectBuyItem(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(DIRECT_BUY_KEY);
  } catch (_) {}
  try {
    localStorage.removeItem(DIRECT_BUY_KEY);
  } catch (_) {}
}
