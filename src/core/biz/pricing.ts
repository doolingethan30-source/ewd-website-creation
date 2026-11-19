import type { Product, Site } from '../types';
import { biz } from './defaults';
import type { Coupon, GiftCard, OrderItem, ShippingMethod } from './types';

export interface CartLine { productId: string; variantId?: string; qty: number; modifiers?: string[] }

export class BizError extends Error {
  constructor(message: string, public code: 'validation' | 'stock' | 'not_found' | 'auth' | 'unavailable' = 'validation') { super(message); }
}

export function unitPrice(p: Product, variantId?: string) {
  const v = variantId ? p.variants?.find((x) => x.id === variantId) : undefined;
  return v ? v.price : p.price;
}

export function availableStock(p: Product, variantId?: string): number {
  const v = variantId ? p.variants?.find((x) => x.id === variantId) : undefined;
  const s = v ? v.stock : p.stock;
  if (!p.inStock) return 0;
  return s === null || s === undefined ? Infinity : s;
}

/** Resolve cart lines against the authoritative catalogue (never trust browser prices). */
export function resolveItems(site: Site, lines: CartLine[]): OrderItem[] {
  if (!lines.length) throw new BizError('Your cart is empty.');
  return lines.map((l) => {
    const p = site.collections.products.find((x) => x.id === l.productId);
    if (!p) throw new BizError('A product in your cart is no longer available.', 'not_found');
    if (p.variants?.length && !l.variantId) throw new BizError(`Choose a ${p.variantLabel?.toLowerCase() || 'option'} for ${p.name}.`);
    const v = l.variantId ? p.variants?.find((x) => x.id === l.variantId) : undefined;
    if (l.variantId && !v) throw new BizError(`That option of ${p.name} is no longer available.`, 'not_found');
    const qty = Math.max(1, Math.min(99, Math.floor(l.qty)));
    if (availableStock(p, l.variantId) < qty) throw new BizError(`Only ${Math.max(0, availableStock(p, l.variantId))} of ${p.name}${v ? ` (${v.name})` : ''} left in stock.`, 'stock');
    const mods = resolveModifiers(p, l.modifiers ?? []);
    const base = v ? `${p.name} — ${v.name}` : p.name;
    const name = mods.length ? `${base} (${mods.map((m) => m.option).join(', ')})` : base;
    return { productId: p.id, variantId: v?.id, name, price: r2(unitPrice(p, v?.id) + mods.reduce((n, m) => n + m.price, 0)), qty, type: p.type ?? 'physical', ...(mods.length ? { modifiers: mods } : {}) };
  });
}

/** Validate add-on choices against the product's modifier groups (prices come from the catalogue, never the browser). */
export function resolveModifiers(p: Product, chosen: string[]): { group: string; option: string; price: number }[] {
  const groups = p.modifiers ?? [];
  const ids = Array.from(new Set(chosen.map(String))).slice(0, 40);
  const out: { group: string; option: string; price: number }[] = [];
  for (const g of groups) {
    const picked = g.options.filter((o) => ids.includes(o.id));
    if (g.required && !picked.length) throw new BizError(`Choose ${g.name.toLowerCase()} for ${p.name}.`);
    if (!g.multiple && picked.length > 1) throw new BizError(`Choose only one ${g.name.toLowerCase()} for ${p.name}.`);
    picked.forEach((o) => out.push({ group: g.name, option: o.name, price: Math.max(0, Number(o.price) || 0) }));
  }
  const known = new Set(groups.flatMap((g) => g.options.map((o) => o.id)));
  if (ids.some((id) => !known.has(id))) throw new BizError(`An option for ${p.name} is no longer available.`, 'not_found');
  return out;
}

export interface Totals { subtotal: number; discount: number; shipping: number; giftCard: number; tax: number; total: number; couponError?: string; giftCardError?: string; needsShipping: boolean }

const r2 = (n: number) => Math.round(n * 100) / 100;

export function couponProblem(c: Coupon | undefined, subtotal: number): string | undefined {
  if (!c || !c.active) return 'That discount code is not valid.';
  if (c.expiresAt && new Date(c.expiresAt) < new Date()) return 'That discount code has expired.';
  if (c.usageLimit > 0 && c.used >= c.usageLimit) return 'That discount code has been fully redeemed.';
  if (subtotal < c.minSpend) return `Spend at least ${c.minSpend} to use this code.`;
  return undefined;
}

export function computeTotals(site: Site, items: OrderItem[], opts: { shippingId?: string; coupon?: Coupon | null; giftCard?: GiftCard | null }): Totals {
  const c = biz(site).commerce;
  const subtotal = r2(items.reduce((n, i) => n + i.price * i.qty, 0));
  const needsShipping = items.some((i) => i.type === 'physical');
  let discount = 0, couponError: string | undefined, freeShip = false;
  if (opts.coupon !== undefined && opts.coupon !== null) {
    couponError = couponProblem(opts.coupon, subtotal);
    if (!couponError) {
      if (opts.coupon.type === 'percent') discount = r2((subtotal * Math.min(100, opts.coupon.value)) / 100);
      else if (opts.coupon.type === 'fixed') discount = Math.min(subtotal, opts.coupon.value);
      else freeShip = true;
    }
  } else if (opts.coupon === null) couponError = 'That discount code is not valid.';
  const method: ShippingMethod | undefined = needsShipping ? c.shipping.find((s) => s.id === opts.shippingId) ?? c.shipping[0] : undefined;
  let shipping = method ? method.price : 0;
  if (method?.freeOver && subtotal - discount >= method.freeOver) shipping = 0;
  if (freeShip) shipping = 0;
  const preGift = r2(subtotal - discount + shipping);
  const tax = c.pricesIncludeTax ? r2(preGift - preGift / (1 + c.taxRate / 100)) : r2((preGift * c.taxRate) / 100);
  const gross = c.pricesIncludeTax ? preGift : r2(preGift + tax);
  let giftCard = 0, giftCardError: string | undefined;
  if (opts.giftCard === null) giftCardError = 'That gift card was not found.';
  else if (opts.giftCard) {
    if (!opts.giftCard.active || opts.giftCard.balance <= 0) giftCardError = 'That gift card has no balance.';
    else giftCard = Math.min(opts.giftCard.balance, gross);
  }
  return { subtotal, discount, shipping, giftCard, tax, total: r2(gross - giftCard), couponError, giftCardError, needsShipping };
}

export const code = (prefix = '', n = 8) => {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  const rnd = typeof crypto !== 'undefined' && crypto.getRandomValues ? crypto.getRandomValues(new Uint32Array(n)) : Array.from({ length: n }, () => Math.floor(Math.random() * 1e9));
  for (let i = 0; i < n; i++) s += a[rnd[i] % a.length];
  return prefix + s;
};
