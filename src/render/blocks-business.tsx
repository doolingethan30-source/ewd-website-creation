'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { biz, money } from '@/core/biz/defaults';
import { computeTotals } from '@/core/biz/pricing';
import { addDays, localNow, nights, prettyTime, type Slot } from '@/core/biz/slots';
import type { Product, Site } from '@/core/types';
import { A, CartCtx, Field, Head, NOT_LIVE, Notice, T, lineLabel, lineUnit, useB, useMember, useR, type CartLineUI, PImg } from './core';
import { orderingHoursText, orderingOpen } from '@/core/biz/engine';
import { moduleOn } from '@/core/modules';
import { trackPurchase } from '@/core/apps';
import type { PublicReview } from '@/core/biz/types';

const useAction = () => {
  const { onSiteAction } = useR();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async <R,>(action: string, payload: any): Promise<R | null> => {
    setError('');
    if (!onSiteAction) { setError(NOT_LIVE); return null; }
    setBusy(true);
    try { return (await onSiteAction(action, payload)) as R; } catch (e: any) { setError(e?.message ?? 'Something went wrong.'); return null; } finally { setBusy(false); }
  };
  return { run, busy, error, setError, live: !!onSiteAction };
};

/** Send the visitor to the payment provider returned by the server. */
export function goPay(p: { redirectUrl?: string; form?: { action: string; fields: Record<string, string> } }) {
  if (p.redirectUrl) { window.location.href = p.redirectUrl; return; }
  if (p.form) {
    const f = document.createElement('form');
    f.method = 'POST'; f.action = p.form.action;
    Object.entries(p.form.fields).forEach(([k, v]) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.appendChild(i); });
    document.body.appendChild(f); f.submit();
  }
}

// ============ STORE ============
function priceRange(p: Product) {
  if (!p.variants?.length) return money(p.price, p.currency);
  const ps = p.variants.map((v) => v.price);
  const lo = Math.min(...ps), hi = Math.max(...ps);
  return lo === hi ? money(lo, p.currency) : `${money(lo, p.currency)} – ${money(hi, p.currency)}`;
}
const stockOf = (p: Product, vid?: string) => {
  if (!p.inStock) return 0;
  const v = vid ? p.variants?.find((x) => x.id === vid) : undefined;
  const s = v ? v.stock : p.stock;
  return s === null || s === undefined ? Infinity : s;
};

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return <span className="ewd-stars" aria-label={`${value.toFixed(1)} out of 5 stars`} style={{ fontSize: size }}>{[1, 2, 3, 4, 5].map((i) => <span key={i} aria-hidden className={value >= i - 0.25 ? 'on' : value >= i - 0.75 ? 'half' : ''}>★</span>)}</span>;
}

function ProductCard({ p, buttonLabel }: { p: Product; buttonLabel: string }) {
  const cart = useContext_Cart();
  const { editable, site } = useR();
  const [vid, setVid] = useState<string | undefined>(p.variants?.find((v) => (v.stock ?? 1) > 0)?.id);
  const [opts, setOpts] = useState<string[] | null>(null);
  const [showReviews, setShowReviews] = useState(false);
  const stock = stockOf(p, vid);
  const v = p.variants?.find((x) => x.id === vid);
  const reviewsOn = moduleOn(site, 'reviews');
  const reviews = reviewsOn ? biz(site).reviews.filter((r) => r.productId === p.id) : [];
  const avg = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0;
  const groups = p.modifiers ?? [];
  const missing = opts ? groups.filter((g) => g.required && !g.options.some((o) => opts.includes(o.id))) : [];
  const extra = opts ? groups.flatMap((g) => g.options).filter((o) => opts.includes(o.id)).reduce((n, o) => n + o.price, 0) : 0;
  const toggle = (gid: string, oid: string) => setOpts((cur) => {
    const g = groups.find((x) => x.id === gid)!; const c = cur ?? [];
    if (g.multiple) return c.includes(oid) ? c.filter((x) => x !== oid) : [...c, oid];
    return [...c.filter((x) => !g.options.some((o) => o.id === x)), oid];
  });
  const add = () => {
    if (editable) return;
    if (groups.length && opts === null) { setOpts(groups.flatMap((g) => (g.required && !g.multiple && g.options[0] ? [g.options[0].id] : []))); return; }
    if (missing.length) return;
    cart?.add(p, vid, opts ?? undefined); setOpts(null);
  };
  return (
    <div className="ewd-product">
      <div className="ewd-ratio">
        <PImg src={p.image} alt={p.name} className="ewd-img" loading="lazy" />
        {p.compareAtPrice && p.compareAtPrice > p.price && <span className="ewd-tag">Sale</span>}
        {p.type === 'digital' && <span className="ewd-tag alt">Digital</span>}
      </div>
      <div className="ewd-product-row"><b>{p.name}</b><span>{v ? money(v.price, p.currency) : priceRange(p)}{p.compareAtPrice && !v ? <s className="ewd-muted" style={{ marginLeft: 6, fontSize: 13 }}>{money(p.compareAtPrice, p.currency)}</s> : null}</span></div>
      {reviewsOn && <button type="button" className="ewd-rating" onClick={() => setShowReviews(true)} data-testid="product-rating">{reviews.length ? <><Stars value={avg} /> <span>{avg.toFixed(1)} · {reviews.length} review{reviews.length > 1 ? 's' : ''}</span></> : <span>Be the first to review</span>}</button>}
      <p className="ewd-muted" style={{ fontSize: 14, marginTop: 4 }}>{p.description}{p.type === 'subscription' ? ` · billed per ${p.interval ?? 'month'}` : ''}</p>
      {!!p.dietary?.length && <div className="ewd-diet">{p.dietary.map((d) => <span key={d}>{d}</span>)}</div>}
      {!!p.variants?.length && (
        <div className="ewd-variants" role="radiogroup" aria-label={p.variantLabel || 'Option'}>
          {p.variants.map((x) => <button key={x.id} role="radio" aria-checked={vid === x.id} className={vid === x.id ? 'on' : ''} disabled={(x.stock ?? 1) <= 0} onClick={() => setVid(x.id)}>{x.name}</button>)}
        </div>
      )}
      {opts !== null && (
        <div className="ewd-mods" data-testid="modifiers">
          {groups.map((g) => (
            <fieldset key={g.id}>
              <legend>{g.name}{g.required ? ' *' : ''}<em>{g.multiple ? 'Choose any' : 'Choose one'}</em></legend>
              {g.options.map((o) => (
                <label key={o.id}><input type={g.multiple ? 'checkbox' : 'radio'} name={`${p.id}-${g.id}`} checked={opts.includes(o.id)} onChange={() => toggle(g.id, o.id)} /><span>{o.name}</span>{o.price > 0 && <em>+{money(o.price, p.currency)}</em>}</label>
              ))}
            </fieldset>
          ))}
          {missing.length > 0 && <p className="ewd-low">Choose {missing.map((g) => g.name.toLowerCase()).join(' and ')}.</p>}
        </div>
      )}
      {stock !== Infinity && stock > 0 && stock <= 3 && <p className="ewd-low">Only {stock} left</p>}
      <button className="ewd-btn ewd-btn-secondary" disabled={stock <= 0 || (opts !== null && missing.length > 0)} onClick={add}>{stock <= 0 ? 'Sold out' : opts !== null ? `Add · ${money((v?.price ?? p.price) + extra, p.currency)}` : buttonLabel}</button>
      {opts !== null && <button type="button" className="ewd-link" style={{ marginTop: 6 }} onClick={() => setOpts(null)}>Cancel</button>}
      {showReviews && <ReviewsDialog product={p} reviews={reviews} onClose={() => setShowReviews(false)} />}
    </div>
  );
}

function ReviewsDialog({ product, reviews, onClose }: { product: Product; reviews: PublicReview[]; onClose: () => void }) {
  const { run, busy, error, live } = useAction();
  const [f, setF] = useState({ rating: 5, name: '', email: '', title: '', body: '' });
  const [done, setDone] = useState<null | { pending: boolean }>(null);
  return (
    <div className="ewd-drawer" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Reviews of ${product.name}`}>
        <div className="ewd-drawer-head"><h3 className="ewd-h3">Reviews · {product.name}</h3><button className="ewd-x" aria-label="Close" onClick={onClose}>×</button></div>
        {reviews.length === 0 && <p className="ewd-muted">No reviews yet.</p>}
        <div className="ewd-reviews">
          {reviews.map((r) => (
            <article key={r.id}>
              <div><Stars value={r.rating} /> {r.verified && <span className="ewd-verified">Verified buyer</span>}</div>
              {r.title && <b>{r.title}</b>}
              <p>{r.body}</p>
              <small className="ewd-muted">{r.name} · {new Date(r.date).toLocaleDateString()}</small>
              {r.reply && <blockquote><b>Reply from the shop</b><br />{r.reply}</blockquote>}
            </article>
          ))}
        </div>
        <h4 className="ewd-h3" style={{ fontSize: 17, marginTop: 24 }}>Write a review</h4>
        {done ? <div className="ewd-success">{done.pending ? 'Thanks! Your review will appear once it’s approved.' : 'Thanks! Your review is live.'}</div> : (
          <form className="ewd-form" onSubmit={async (e) => { e.preventDefault(); const r = await run<{ pending: boolean }>('review', { productId: product.id, ...f }); if (r) setDone(r); }}>
            <fieldset className="ewd-star-input"><legend>Your rating</legend>{[1, 2, 3, 4, 5].map((i) => <button type="button" key={i} aria-label={`${i} star${i > 1 ? 's' : ''}`} aria-pressed={f.rating === i} className={f.rating >= i ? 'on' : ''} onClick={() => setF({ ...f, rating: i })}>★</button>)}</fieldset>
            <div className="ewd-row2"><Field label="Name *"><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field><Field label="Email * (not shown)"><input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field></div>
            <Field label="Title"><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
            <Field label="Review *"><textarea required minLength={10} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
            {error && <Notice tone="error">{error}</Notice>}
            <button className="ewd-btn ewd-btn-primary" disabled={busy || !live}>{busy ? 'Sending…' : 'Submit review'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
import { useContext } from 'react';
const useContext_Cart = () => useContext(CartCtx);

export function Products() {
  const { props } = useB();
  const { site, editable } = useR();
  const cats = biz(site).commerce.categories;
  const [cat, setCat] = useState('All');
  const all = site.collections.products.filter((p) => !props.category || p.category === props.category);
  const products = all.filter((p) => cat === 'All' || p.category === cat).slice(0, Number(props.limit) || 6);
  return (
    <div className="ewd-wrap">
      <Head title />
      {props.showFilters !== false && cats.length > 1 && !props.category && (
        <div className="ewd-tabs">{['All', ...cats].map((c) => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}</div>
      )}
      {products.length === 0 && <p className="ewd-muted">No products yet{editable ? ' — add products in your Business hub → Store.' : '.'}</p>}
      <div className="ewd-grid">{products.map((p) => <ProductCard key={p.id} p={p} buttonLabel={props.buttonLabel || 'Add to cart'} />)}</div>
    </div>
  );
}

export function CartDrawer({ lines, setLines, open, setOpen }: { lines: CartLineUI[]; setLines: (f: (l: CartLineUI[]) => CartLineUI[]) => void; open: boolean; setOpen: (v: boolean) => void }) {
  const { site, onSiteAction, onCheckout, linkTokens } = useR();
  const c = biz(site).commerce;
  const { run, busy, error, setError } = useAction();
  const [step, setStep] = useState<'cart' | 'details' | 'pay' | 'done'>('cart');
  const [f, setF] = useState({ name: '', email: '', phone: '', address: '', shippingId: c.shipping[0]?.id ?? '', coupon: '', giftCard: '', notes: '', optIn: true });
  const [quote, setQuote] = useState<any>(null);
  const [result, setResult] = useState<any>(null);
  const [cartToken, setCartToken] = useState<string | undefined>(linkTokens?.cart);
  const items = lines.map((l) => ({ productId: l.product.id, variantId: l.variantId, qty: l.qty, modifiers: l.modifiers }));
  const closed = c.orderingHours && !orderingOpen(c.orderingHours) ? orderingHoursText(c.orderingHours) : '';
  const localItems = lines.map((l) => ({ productId: l.product.id, variantId: l.variantId, name: l.product.name, price: lineUnit(l), qty: l.qty, type: l.product.type ?? 'physical' as const }));
  const local = computeTotals(site, localItems, { shippingId: f.shippingId });
  const t = quote?.totals ?? local;
  const needsShipping = localItems.some((i) => i.type === 'physical');
  const method = c.shipping.find((s) => s.id === f.shippingId);

  useEffect(() => { if (open && step === 'done') { setStep('cart'); setResult(null); } }, [open]); // eslint-disable-line
  useEffect(() => {
    if (step !== 'details' || !onSiteAction || !lines.length) return;
    const id = setTimeout(async () => { try { setQuote(await onSiteAction('quote', { items, shippingId: f.shippingId, coupon: f.coupon || undefined, giftCard: f.giftCard || undefined })); } catch { /* keep local */ } }, 350);
    return () => clearTimeout(id);
  }, [step, f.shippingId, f.coupon, f.giftCard, lines]); // eslint-disable-line
  if (!open) return null;

  const placeOrder = async () => {
    if (!onSiteAction && onCheckout) { setError(String((await onCheckout(lines.map((l) => ({ product: l.product, qty: l.qty })))) ?? NOT_LIVE)); return; }
    const r = await run<any>('checkout', { ...f, items, coupon: f.coupon || undefined, giftCard: f.giftCard || undefined, cartToken });
    if (!r) return;
    setResult(r);
    if (r.payment) { goPay(r.payment); return; }
    setStep(r.demo ? 'pay' : 'done');
    if (!r.demo) { setLines(() => []); if (r.paid) trackPurchase(biz(site).apps, r.total, c.currency, r.orderId); }
  };
  const demoPay = async () => { const r = await run('demo_pay', { kind: 'order', id: result.orderId }); if (r) { setStep('done'); setLines(() => []); trackPurchase(biz(site).apps, result.total, c.currency, result.orderId); } };

  return (
    <div className="ewd-drawer" onClick={() => setOpen(false)}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Cart">
        <div className="ewd-drawer-head"><h3 className="ewd-h3">{step === 'cart' ? 'Your cart' : step === 'details' ? 'Checkout' : step === 'pay' ? 'Payment' : 'Thank you!'}</h3><button className="ewd-x" aria-label="Close" onClick={() => setOpen(false)}>×</button></div>
        {step === 'cart' && <>
          {lines.length === 0 && <p className="ewd-muted">Your cart is empty.</p>}
          {lines.map((x, i) => {
            const v = x.product.variants?.find((y) => y.id === x.variantId);
            return (
              <div key={x.product.id + (x.variantId ?? '') + (x.modifiers ?? []).join(',')} className="ewd-line">
                <PImg src={x.product.image} alt="" />
                <div style={{ flex: 1 }}><b style={{ display: 'block', fontSize: 15 }}>{x.product.name}{v ? ` — ${v.name}` : ''}</b>{x.modifiers?.length ? <span className="ewd-muted" style={{ display: 'block', fontSize: 13 }}>{lineLabel(x)}</span> : null}<span className="ewd-muted" style={{ fontSize: 14 }}>{money(lineUnit(x), c.currency)}</span></div>
                <div className="ewd-qty"><button aria-label="Decrease" onClick={() => setLines((l) => l.flatMap((y, j) => (j === i ? (y.qty > 1 ? [{ ...y, qty: y.qty - 1 }] : []) : [y])))}>−</button><span>{x.qty}</span><button aria-label="Increase" onClick={() => setLines((l) => l.map((y, j) => (j === i && y.qty < stockOf(y.product, y.variantId) ? { ...y, qty: y.qty + 1 } : y)))}>+</button></div>
              </div>
            );
          })}
          {lines.length > 0 && <>{closed && <Notice tone="error">We’re not taking orders right now. {closed}</Notice>}<div className="ewd-sum"><span>Subtotal</span><b>{money(local.subtotal, c.currency)}</b></div><button className="ewd-btn ewd-btn-primary" disabled={!!closed} onClick={() => setStep('details')}>Checkout</button></>}
        </>}
        {step === 'details' && (
          <form className="ewd-form" onSubmit={(e) => { e.preventDefault(); placeOrder(); }}>
            <Field label="Full name *"><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></Field>
            <Field label="Email *"><input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} onBlur={async () => { if (onSiteAction && /\S+@\S+\.\S+/.test(f.email)) { try { const r = await onSiteAction('cart', { email: f.email, name: f.name, items, token: cartToken }); if (r?.token) setCartToken(r.token); } catch { /* best effort */ } } }} autoComplete="email" /></Field>
            <Field label="Phone"><input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" /></Field>
            {needsShipping && c.shipping.length > 0 && (
              <fieldset className="ewd-radios"><legend>Delivery</legend>
                {c.shipping.map((s) => <label key={s.id}><input type="radio" name="ship" checked={f.shippingId === s.id} onChange={() => setF({ ...f, shippingId: s.id })} /><span><b>{s.name}</b>{s.eta ? ` · ${s.eta}` : ''}</span><em>{s.price ? money(s.price, c.currency) : 'Free'}{s.freeOver ? ` (free over ${money(s.freeOver, c.currency)})` : ''}</em></label>)}
              </fieldset>
            )}
            {needsShipping && method?.kind === 'delivery' && <Field label="Delivery address *"><textarea required value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} autoComplete="street-address" /></Field>}
            <div className="ewd-row2">
              <Field label="Discount code"><input value={f.coupon} onChange={(e) => setF({ ...f, coupon: e.target.value.toUpperCase() })} /></Field>
              <Field label="Gift card"><input value={f.giftCard} onChange={(e) => setF({ ...f, giftCard: e.target.value.toUpperCase() })} /></Field>
            </div>
            {f.coupon && t.couponError && <Notice tone="error">{t.couponError}</Notice>}
            {f.giftCard && t.giftCardError && <Notice tone="error">{t.giftCardError}</Notice>}
            <label className="ewd-check"><input type="checkbox" checked={f.optIn} onChange={(e) => setF({ ...f, optIn: e.target.checked })} /> Email me news and offers</label>
            <div className="ewd-totals">
              <div><span>Subtotal</span><span>{money(t.subtotal, c.currency)}</span></div>
              {t.discount > 0 && <div><span>Discount</span><span>−{money(t.discount, c.currency)}</span></div>}
              {needsShipping && <div><span>Shipping</span><span>{t.shipping ? money(t.shipping, c.currency) : 'Free'}</span></div>}
              {t.giftCard > 0 && <div><span>Gift card</span><span>−{money(t.giftCard, c.currency)}</span></div>}
              <div className="muted"><span>{c.pricesIncludeTax ? `Includes VAT (${c.taxRate}%)` : `VAT (${c.taxRate}%)`}</span><span>{money(t.tax, c.currency)}</span></div>
              <div className="total"><span>Total</span><span>{money(t.total, c.currency)}</span></div>
            </div>
            {c.checkoutNote && <p className="ewd-muted" style={{ fontSize: 13 }}>{c.checkoutNote}</p>}
            {error && <Notice tone="error">{error}</Notice>}
            <button className="ewd-btn ewd-btn-primary" disabled={busy}>{busy ? 'Placing order…' : `Pay ${money(t.total, c.currency)}`}</button>
            <button type="button" className="ewd-link" onClick={() => setStep('cart')}>← Back to cart</button>
          </form>
        )}
        {step === 'pay' && result && <>
          <Notice>Order #{result.number} created. In this demo there is no real payment — use the button to simulate a successful card payment (live sites go to the business’s own PayFast checkout).</Notice>
          {error && <Notice tone="error">{error}</Notice>}
          <button className="ewd-btn ewd-btn-primary" disabled={busy} onClick={demoPay}>Simulate payment of {money(result.total, c.currency)}</button>
        </>}
        {step === 'done' && result && <>
          <div className="ewd-success">Order #{result.number} {result.manual ? 'received — we’ll be in touch with payment details.' : 'confirmed. A receipt is on its way to your inbox.'}</div>
          <OrderLookup token={result.token} />
        </>}
      </div>
    </div>
  );
}

function OrderLookup({ token }: { token: string }) {
  const { site } = useR();
  const { run } = useAction();
  const [o, setO] = useState<any>(null);
  useEffect(() => { run('order', { token }).then(setO); }, [token]); // eslint-disable-line
  if (!o) return null;
  const cur = biz(site).commerce.currency;
  return (
    <div className="ewd-card" style={{ background: 'var(--c-bg)' }}>
      <b>Order #{o.number} · <span style={{ textTransform: 'capitalize' }}>{o.status}</span></b>
      <ul className="ewd-mini">{o.items.map((i: any, n: number) => <li key={n}>{i.qty} × {i.name} <span>{money(i.price * i.qty, cur)}</span></li>)}</ul>
      <div className="ewd-sum"><span>Total</span><b>{money(o.total, cur)}</b></div>
      {o.downloads?.length > 0 && <div style={{ marginTop: 10 }}><b style={{ fontSize: 14 }}>Downloads</b>{o.downloads.map((d: any) => <a key={d.url} className="ewd-dl" href={d.url} target="_blank" rel="noopener noreferrer">↓ {d.name}</a>)}</div>}
    </div>
  );
}

export function OrderBanner() {
  const { linkTokens, onSiteAction } = useR();
  const [show, setShow] = useState(!!linkTokens?.order);
  if (!show || !linkTokens?.order || !onSiteAction) return null;
  return <div className="ewd-drawer" onClick={() => setShow(false)}><div onClick={(e) => e.stopPropagation()}><div className="ewd-drawer-head"><h3 className="ewd-h3">Your order</h3><button className="ewd-x" onClick={() => setShow(false)} aria-label="Close">×</button></div><OrderLookup token={linkTokens.order} /></div></div>;
}

// ============ BOOKINGS ============
const days = (n: number) => Array.from({ length: n }, (_, i) => addDays(localNow().slice(0, 10), i));
const dayLabel = (d: string) => { const x = new Date(d + 'T12:00'); return { dow: x.toLocaleDateString(undefined, { weekday: 'short' }), day: x.getDate(), mon: x.toLocaleDateString(undefined, { month: 'short' }) }; };

function SlotPicker({ serviceId, onPick, picked }: { serviceId: string; onPick: (s: Slot) => void; picked?: Slot }) {
  const [date, setDate] = useState(localNow().slice(0, 10));
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const { run, error } = useAction();
  useEffect(() => { setSlots(null); run<Slot[]>('slots', { serviceId, date }).then((s) => setSlots(s ?? [])); }, [serviceId, date]); // eslint-disable-line
  return (
    <div>
      <div className="ewd-days">{days(14).map((d) => { const l = dayLabel(d); return <button key={d} className={d === date ? 'on' : ''} onClick={() => setDate(d)}><small>{l.dow}</small><b>{l.day}</b><small>{l.mon}</small></button>; })}</div>
      <input type="date" className="ewd-date" value={date} min={localNow().slice(0, 10)} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Pick a date" />
      {error ? <Notice tone="error">{error}</Notice> : slots === null ? <p className="ewd-muted">Loading times…</p> : slots.length === 0 ? <p className="ewd-muted">No availability on this day — try another date.</p> : (
        <div className="ewd-slots">{slots.map((s) => <button key={s.start + (s.staffId ?? '')} className={picked?.start === s.start && picked?.staffId === s.staffId ? 'on' : ''} onClick={() => onPick(s)}>{s.start.slice(11)}{s.staffName ? <small>{s.staffName}</small> : null}{s.remaining > 1 ? <small>{s.remaining} left</small> : null}</button>)}</div>
      )}
    </div>
  );
}

export function BookingWidget() {
  const { props } = useB();
  const { site, linkTokens } = useR();
  const cfg = biz(site).bookings;
  const services = cfg.services.filter((s) => s.active && (!props.kind || props.kind === 'all' || s.kind === props.kind));
  const cur = biz(site).commerce.currency;
  const [svcId, setSvcId] = useState(services[0]?.id ?? '');
  const svc = services.find((s) => s.id === svcId);
  const [slot, setSlot] = useState<Slot | undefined>();
  const [range, setRange] = useState({ in: addDays(localNow().slice(0, 10), 1), out: addDays(localNow().slice(0, 10), 2) });
  const [seats, setSeats] = useState(svc?.kind === 'table' ? 2 : 1);
  const [f, setF] = useState({ name: '', email: '', phone: '', notes: '' });
  const [result, setResult] = useState<any>(null);
  const [paid, setPaid] = useState(false);
  const { run, busy, error } = useAction();
  useEffect(() => { setSlot(undefined); setSeats(svc?.kind === 'table' ? 2 : 1); }, [svcId]); // eslint-disable-line
  if (linkTokens?.booking) return <div className="ewd-wrap"><ManageBooking token={linkTokens.booking} /></div>;
  if (!services.length) return <div className="ewd-wrap"><Head title subtitle /><p className="ewd-muted">No bookable services yet. Add services in your Business hub → Bookings.</p></div>;
  const n = svc?.kind === 'room' ? Math.max(1, nights(range.in, range.out)) : 1;
  const total = (svc?.price ?? 0) * seats * n;
  const deposit = Math.min(total, (svc?.deposit ?? 0) * seats * n);
  const submit = async () => {
    if (!svc) return;
    const payload = svc.kind === 'room' ? { serviceId: svc.id, start: `${range.in}T14:00`, checkOut: range.out, seats, ...f } : { serviceId: svc.id, staffId: slot?.staffId, start: slot?.start, seats, ...f };
    const r = await run<any>('book', payload);
    if (!r) return;
    if (r.payment) { goPay(r.payment); return; }
    setResult(r);
  };
  if (result) {
    return (
      <div className="ewd-wrap"><div className="ewd-card ewd-book-done">
        {result.demo && !paid ? <>
          <h3 className="ewd-h3">Pay your deposit</h3>
          <p className="ewd-muted">A {money(result.deposit, cur)} deposit secures your booking. In this demo, simulate the card payment (live sites take payment through the business’s own PayFast account).</p>
          {error && <Notice tone="error">{error}</Notice>}
          <button className="ewd-btn ewd-btn-primary" disabled={busy} onClick={async () => { if (await run('demo_pay', { kind: 'booking', id: result.bookingId }) !== null) setPaid(true); }}>Simulate deposit payment</button>
        </> : <>
          <div className="ewd-check-big">✓</div>
          <h3 className="ewd-h3">{result.status === 'confirmed' || paid ? 'You’re booked!' : 'Request received'}</h3>
          <p className="ewd-muted">A confirmation email is on its way to {f.email}. You can reschedule or cancel from the link in that email.</p>
          <ManageBooking token={result.token} compact />
        </>}
      </div></div>
    );
  }
  const ready = svc && f.name && /\S+@\S+\.\S+/.test(f.email) && (svc.kind === 'room' ? range.out > range.in : !!slot);
  return (
    <div className="ewd-wrap">
      <Head title subtitle />
      <div className="ewd-book">
        <div className="ewd-book-svcs">
          {services.map((s) => (
            <button key={s.id} className={`ewd-svc ${s.id === svcId ? 'on' : ''}`} onClick={() => setSvcId(s.id)}>
              <b>{s.name}</b><span>{s.kind === 'room' ? `${money(s.price, cur)} / night` : s.price ? money(s.price, cur) : 'Free'}{s.kind !== 'room' && s.duration ? ` · ${s.duration} min` : ''}</span>
              {s.description && <small>{s.description}</small>}
            </button>
          ))}
        </div>
        {svc && (
          <div className="ewd-card ewd-book-main" style={{ background: 'var(--c-bg)' }}>
            {svc.kind === 'room' ? (
              <div className="ewd-row2">
                <Field label="Check-in"><input type="date" value={range.in} min={localNow().slice(0, 10)} onChange={(e) => setRange({ in: e.target.value, out: range.out <= e.target.value ? addDays(e.target.value, 1) : range.out })} /></Field>
                <Field label="Check-out"><input type="date" value={range.out} min={addDays(range.in, 1)} onChange={(e) => setRange({ ...range, out: e.target.value })} /></Field>
              </div>
            ) : <SlotPicker serviceId={svc.id} picked={slot} onPick={setSlot} />}
            {(svc.kind === 'table' || svc.kind === 'class' || svc.kind === 'room') && (
              <Field label={svc.kind === 'table' ? 'Guests' : svc.kind === 'room' ? 'Rooms' : 'Spots'}>
                <select value={seats} onChange={(e) => setSeats(Number(e.target.value))}>{Array.from({ length: Math.min(svc.kind === 'table' ? 12 : 6, svc.capacity || 1) }, (_, i) => i + 1).map((x) => <option key={x}>{x}</option>)}</select>
              </Field>
            )}
            <div className="ewd-form">
              <div className="ewd-row2"><Field label="Name *"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></Field><Field label="Phone"><input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" /></Field></div>
              <Field label="Email *"><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></Field>
              <Field label="Notes"><textarea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} style={{ minHeight: 70 }} /></Field>
            </div>
            <div className="ewd-totals">
              <div><span>{svc.name}{svc.kind === 'room' ? ` · ${n} night${n > 1 ? 's' : ''}` : slot ? ` · ${prettyTime(slot.start)}` : ''}</span><span>{total ? money(total, cur) : 'Free'}</span></div>
              {deposit > 0 && <div className="total"><span>Deposit due now</span><span>{money(deposit, cur)}</span></div>}
            </div>
            {error && <Notice tone="error">{error}</Notice>}
            <button className="ewd-btn ewd-btn-primary" disabled={!ready || busy} onClick={submit}>{busy ? 'Booking…' : deposit > 0 ? `Book & pay ${money(deposit, cur)}` : 'Confirm booking'}</button>
          </div>
        )}
      </div>
    </div>
  );
}

function ManageBooking({ token, compact }: { token: string; compact?: boolean }) {
  const { run, busy, error } = useAction();
  const [b, setB] = useState<any>(null);
  const [resched, setResched] = useState(false);
  const [slot, setSlot] = useState<Slot | undefined>();
  useEffect(() => { run('booking', { token, action: 'view' }).then(setB); }, [token]); // eslint-disable-line
  if (!b) return error ? <Notice tone="error">{error}</Notice> : null;
  return (
    <div className={compact ? 'ewd-manage' : 'ewd-card ewd-manage'}>
      {!compact && <h3 className="ewd-h3">Your booking</h3>}
      <p><b>{b.serviceName}</b>{b.staffName ? ` with ${b.staffName}` : ''}<br /><span className="ewd-muted">{prettyTime(b.start)} · <span style={{ textTransform: 'capitalize' }}>{b.status}</span></span></p>
      {error && <Notice tone="error">{error}</Notice>}
      {b.status !== 'cancelled' && !resched && (
        <div className="ewd-btns" style={{ marginTop: 12 }}>
          {!b.start.endsWith('T14:00') && <button className="ewd-btn ewd-btn-secondary" onClick={() => setResched(true)}>Reschedule</button>}
          <button className="ewd-btn ewd-btn-secondary" disabled={busy} onClick={async () => { const r = await run('booking', { token, action: 'cancel' }); if (r) setB(r); }}>Cancel booking</button>
        </div>
      )}
      {resched && <div style={{ marginTop: 12 }}><SlotPicker serviceId={b.serviceId} picked={slot} onPick={setSlot} /><button className="ewd-btn ewd-btn-primary" disabled={!slot || busy} onClick={async () => { const r = await run('booking', { token, action: 'reschedule', start: slot!.start }); if (r) { setB(r); setResched(false); } }}>Move to {slot ? prettyTime(slot.start) : '…'}</button></div>}
      <p className="ewd-muted" style={{ fontSize: 13, marginTop: 10 }}>Changes allowed up to {b.cancelHours} hours before your booking.</p>
    </div>
  );
}

// ============ EVENTS ============
function EventCard({ ev }: { ev: ReturnType<typeof biz>['events'][number] }) {
  const { site } = useR();
  const cur = biz(site).commerce.currency;
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ ticketTypeId: ev.tickets[0]?.id ?? '', qty: 1, name: '', email: '' });
  const [res, setRes] = useState<any>(null);
  const [paid, setPaid] = useState(false);
  const [waitlisted, setWaitlisted] = useState<null | { position?: number }>(null);
  const { run, busy, error } = useAction();
  const soldOut = /sold out/i.test(error);
  const d = new Date(ev.start);
  const t = ev.tickets.find((x) => x.id === f.ticketTypeId);
  return (
    <article className="ewd-event ewd-card ewd-hover">
      <div className="ewd-ev-date"><b>{d.getDate()}</b><span>{d.toLocaleDateString(undefined, { month: 'short' })}</span></div>
      <div className="ewd-ev-body">
        <h3 className="ewd-h3">{ev.title}</h3>
        <p className="ewd-meta">{d.toLocaleString(undefined, { weekday: 'long', hour: '2-digit', minute: '2-digit' })} · {ev.online ? 'Online event' : ev.venue}</p>
        <p className="ewd-muted" style={{ marginTop: 8 }}>{ev.description}</p>
        {res ? (
          res.demo && !paid ? <div style={{ marginTop: 12 }}><Notice>Tickets reserved. Demo: simulate the card payment.</Notice><button className="ewd-btn ewd-btn-primary" disabled={busy} onClick={async () => { if (await run('demo_pay', { kind: 'rsvp', id: res.id }) !== null) setPaid(true); }}>Simulate payment of {money(res.amount, cur)}</button></div>
            : res.manual ? <div className="ewd-success" style={{ marginTop: 12 }}>Ticket reserved — code <b>{res.code}</b>. The organiser will email you payment details.</div>
            : <div className="ewd-success" style={{ marginTop: 12 }}>You’re in! Ticket code <b>{res.code}</b> — check your email.</div>
        ) : !open ? (
          <button className="ewd-btn ewd-btn-primary" style={{ marginTop: 14 }} onClick={() => setOpen(true)}>{ev.rsvpOnly ? 'RSVP' : 'Get tickets'}</button>
        ) : (
          <form className="ewd-form" style={{ marginTop: 14 }} onSubmit={async (e) => { e.preventDefault(); const r = await run<any>('rsvp', { eventId: ev.id, ...f }); if (r?.payment) goPay(r.payment); else if (r) setRes(r); }}>
            {ev.tickets.length > 1 && <Field label="Ticket"><select value={f.ticketTypeId} onChange={(e) => setF({ ...f, ticketTypeId: e.target.value })}>{ev.tickets.map((x) => <option key={x.id} value={x.id}>{x.name} — {x.price ? money(x.price, cur) : 'Free'}</option>)}</select></Field>}
            <div className="ewd-row2"><Field label="Name *"><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field><Field label="Quantity"><select value={f.qty} onChange={(e) => setF({ ...f, qty: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6].map((x) => <option key={x}>{x}</option>)}</select></Field></div>
            <Field label="Email *"><input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            {error && <Notice tone="error">{error}</Notice>}
            {waitlisted ? <div className="ewd-success">You’re on the waitlist{waitlisted.position ? ` (#${waitlisted.position})` : ''}. We’ll email you if a ticket frees up.</div>
              : soldOut && ev.waitlist ? <button type="button" className="ewd-btn ewd-btn-secondary" disabled={busy || !f.email || !f.name} onClick={async () => { const r = await run<any>('waitlist', { eventId: ev.id, ticketTypeId: f.ticketTypeId, qty: f.qty, name: f.name, email: f.email }); if (r) setWaitlisted(r); }}>Join the waitlist</button>
              : <button className="ewd-btn ewd-btn-primary" disabled={busy}>{t && t.price ? `Pay ${money(t.price * f.qty, cur)}` : 'Confirm RSVP'}</button>}
          </form>
        )}
      </div>
      {ev.image && <div className="ewd-ev-img"><PImg src={ev.image} alt="" className="ewd-img" /></div>}
    </article>
  );
}

export function Events() {
  const { props } = useB();
  const { site, editable } = useR();
  const events = biz(site).events.filter((e) => e.status === 'published' && new Date(e.end || e.start) >= new Date()).sort((a, b) => a.start.localeCompare(b.start)).slice(0, Number(props.limit) || 6);
  return (
    <div className="ewd-wrap">
      <Head title subtitle />
      {events.length === 0 && <p className="ewd-muted">No upcoming events{editable ? ' — create events in your Business hub → Events.' : '.'}</p>}
      <div className="ewd-events">{events.map((e) => <EventCard key={e.id} ev={e} />)}</div>
    </div>
  );
}

// ============ COLLECTIONS ============
export function CollectionList() {
  const { props } = useB();
  const { site, editable, onSubmitForm } = useR();
  const col = biz(site).cms.collections.find((c) => c.id === props.collectionId) ?? biz(site).cms.collections[0];
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  if (!col) return <div className="ewd-wrap"><Head title /><p className="ewd-muted">{editable ? 'Create a collection in Business hub → Content, then choose it in the inspector.' : 'Nothing here yet.'}</p></div>;
  const imgF = col.fields.find((f) => f.type === 'image')?.key;
  const titleF = col.fields.find((f) => f.type === 'text')?.key ?? col.fields[0]?.key;
  const filterF = col.fields.find((f) => f.key === props.filterField) ?? col.fields.find((f) => f.type === 'select');
  const items = col.items.filter((i) => i.status === 'published')
    .filter((i) => !filter || String(i.data[filterF?.key ?? '']) === filter)
    .filter((i) => !q || JSON.stringify(i.data).toLowerCase().includes(q.toLowerCase()));
  const item = col.items.find((i) => i.id === open);
  const fmt = (f: (typeof col.fields)[number], v: any) => (f.type === 'number' && /price|rent|cost/i.test(f.key) ? money(Number(v) || 0, biz(site).commerce.currency) : f.type === 'boolean' ? (v ? 'Yes' : 'No') : f.type === 'date' && v ? new Date(v).toLocaleDateString() : String(v ?? ''));
  return (
    <div className="ewd-wrap">
      <Head title subtitle />
      {props.showFilters !== false && (
        <div className="ewd-filters">
          <input placeholder={`Search ${col.name.toLowerCase()}…`} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
          {filterF?.options && <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={filterF.label}><option value="">All {filterF.label.toLowerCase()}</option>{filterF.options.map((o) => <option key={o}>{o}</option>)}</select>}
        </div>
      )}
      <div className={props.layout === 'list' ? 'ewd-clist' : 'ewd-grid'}>
        {items.map((i) => (
          <article key={i.id} className="ewd-citem ewd-hover" onClick={() => !editable && (setOpen(i.id), setSent(false))}>
            {imgF && i.data[imgF] && <div className="ewd-ratio"><PImg src={i.data[imgF]} alt="" className="ewd-img" loading="lazy" /></div>}
            <div className="ewd-citem-body">
              <h3 className="ewd-h3">{i.data[titleF]}</h3>
              <dl>{col.fields.filter((f) => f.key !== titleF && f.type !== 'image' && f.type !== 'longtext').slice(0, 4).map((f) => i.data[f.key] !== undefined && i.data[f.key] !== '' && <div key={f.key}><dt>{f.label}</dt><dd>{fmt(f, i.data[f.key])}</dd></div>)}</dl>
            </div>
          </article>
        ))}
      </div>
      {items.length === 0 && <p className="ewd-muted">No matches.</p>}
      {item && (
        <div className="ewd-drawer" onClick={() => setOpen(null)}>
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label={String(item.data[titleF])}>
            <div className="ewd-drawer-head"><h3 className="ewd-h3">{item.data[titleF]}</h3><button className="ewd-x" onClick={() => setOpen(null)} aria-label="Close">×</button></div>
            {imgF && item.data[imgF] && <PImg src={item.data[imgF]} alt="" style={{ borderRadius: 'var(--radius)', width: '100%' }} />}
            <dl className="ewd-detail">{col.fields.filter((f) => f.key !== titleF && f.type !== 'image').map((f) => <div key={f.key}><dt>{f.label}</dt><dd style={{ whiteSpace: 'pre-line' }}>{fmt(f, item.data[f.key])}</dd></div>)}</dl>
            {props.enquiry !== false && (sent ? <div className="ewd-success">Thanks — we’ll be in touch shortly.</div> : (
              <form className="ewd-form" onSubmit={async (e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); await onSubmitForm?.(`${col.name} enquiry`, { Item: String(item.data[titleF]), Name: String(fd.get('n')), Email: String(fd.get('e')), Message: String(fd.get('m')) }); setSent(true); }}>
                <b>Enquire about this {col.name.replace(/s$/, '').toLowerCase()}</b>
                <input name="n" required placeholder="Your name" /><input name="e" type="email" required placeholder="Email" /><textarea name="m" placeholder="Message" style={{ minHeight: 80 }} />
                <button className="ewd-btn ewd-btn-primary">Send enquiry</button>
              </form>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============ LEAD CAPTURE / SEARCH ============
export function Newsletter() {
  const { props } = useB();
  const { run, busy, error } = useAction();
  const [done, setDone] = useState(false);
  const [email, setEmail] = useState('');
  return (
    <div className="ewd-wrap ewd-cta">
      <T k="title" as="h2" className="ewd-h2" />
      <T k="text" as="p" className="ewd-lead" multiline />
      {done ? <div className="ewd-success" style={{ marginTop: 20 }}>{props.successMessage || 'You’re subscribed!'}</div> : (
        <form className="ewd-news" onSubmit={async (e) => { e.preventDefault(); if (await run('subscribe', { email, tag: props.tag })) setDone(true); }}>
          <input type="email" required placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email address" />
          <button className="ewd-btn ewd-btn-primary" disabled={busy}><T k="buttonLabel" /></button>
        </form>
      )}
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}

function textOf(v: any): string { if (typeof v === 'string') return v.startsWith('data:') ? '' : v; if (Array.isArray(v)) return v.map(textOf).join(' '); if (v && typeof v === 'object') return Object.values(v).map(textOf).join(' '); return ''; }

export function SiteSearch() {
  const { props } = useB();
  const { site, onNavigate } = useR();
  const [q, setQ] = useState('');
  const index = useMemo(() => [
    ...site.pages.filter((p) => p.access !== 'members').map((p) => ({ title: p.title, href: p.path, text: textOf(p.blocks.map((b) => b.props)), type: 'Page' })),
    ...site.collections.posts.map((p) => ({ title: p.title, href: `/blog/${p.slug}`, text: p.excerpt + ' ' + p.content, type: 'Post' })),
    ...site.collections.products.map((p) => ({ title: p.name, href: site.pages.find((x) => x.blocks.some((b) => b.type === 'products'))?.path ?? '/', text: p.description + ' ' + (p.category ?? ''), type: 'Product' })),
    ...biz(site).events.map((e) => ({ title: e.title, href: site.pages.find((x) => x.blocks.some((b) => b.type === 'events'))?.path ?? '/', text: e.description, type: 'Event' })),
  ], [site]);
  const res = q.trim().length < 2 ? [] : index.map((x) => ({ ...x, score: (x.title.toLowerCase().includes(q.toLowerCase()) ? 3 : 0) + (x.text.toLowerCase().split(q.toLowerCase()).length - 1) })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);
  const snippet = (t: string) => { const i = t.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? t.slice(0, 120) : '…' + t.slice(Math.max(0, i - 50), i + 90) + '…'; };
  return (
    <div className="ewd-wrap" style={{ maxWidth: 760 }}>
      <Head title />
      <input className="ewd-search" type="search" placeholder={props.placeholder || 'Search this site…'} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
      {q.trim().length >= 2 && <ul className="ewd-results">{res.length ? res.map((r, i) => <li key={i}><A href={r.href}><small>{r.type}</small><b>{r.title}</b><span>{snippet(r.text)}</span></A></li>) : <li className="ewd-muted">No results for “{q}”.</li>}</ul>}
      {void onNavigate}
    </div>
  );
}

// ============ MEMBERS & COURSES ============
export function MemberAuth({ compact }: { compact?: boolean }) {
  const { site } = useR();
  const m = useMember();
  const cfg = biz(site).members;
  const { run, busy, error } = useAction();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  if (m.token) return (
    <div className="ewd-card ewd-member" style={{ background: 'var(--c-bg)' }}>
      <b>Signed in as {m.name || m.email}</b>
      <p className="ewd-muted" style={{ fontSize: 14 }}>{Object.keys(m.progress).length} lessons completed</p>
      <button className="ewd-link" onClick={m.logout}>Sign out</button>
    </div>
  );
  if (!cfg.enabled) return <Notice>Member accounts are turned off for this site.</Notice>;
  return (
    <div className="ewd-card ewd-member" style={{ background: 'var(--c-bg)', maxWidth: compact ? 420 : undefined, margin: compact ? '0 auto' : undefined }}>
      {cfg.allowSignup && <div className="ewd-tabs">{(['login', 'signup'] as const).map((k) => <button key={k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}>{k === 'login' ? 'Sign in' : 'Create account'}</button>)}</div>}
      <form className="ewd-form" onSubmit={async (e) => { e.preventDefault(); const r = await run<any>(mode === 'login' ? 'member_login' : 'member_signup', f); if (r?.token) await m.login(r.token); }}>
        {mode === 'signup' && <Field label="Name"><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></Field>}
        <Field label="Email"><input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></Field>
        <Field label="Password"><input required type="password" minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></Field>
        {error && <Notice tone="error">{error}</Notice>}
        <button className="ewd-btn ewd-btn-primary" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
      </form>
    </div>
  );
}

export function MembersBlock() {
  return <div className="ewd-wrap" style={{ maxWidth: 560 }}><Head title subtitle /><MemberAuth /></div>;
}

export function MembersGate({ site }: { site: Site }) {
  return (
    <section className="ewd-sec" style={{ '--pad-d': '120px' } as React.CSSProperties}>
      <div className="ewd-wrap ewd-cta" style={{ maxWidth: 520 }}>
        <div className="ewd-lock" aria-hidden>🔒</div>
        <h2 className="ewd-h2">Members only</h2>
        <p className="ewd-lead" style={{ marginBottom: 28 }}>{biz(site).members.welcome}</p>
        <MemberAuth compact />
      </div>
    </section>
  );
}

export function Courses() {
  const { props } = useB();
  const { site, editable } = useR();
  const m = useMember();
  const { run } = useAction();
  const courses = biz(site).courses.filter((c) => c.status === 'published');
  const [openC, setOpenC] = useState<string | null>(null);
  const [lessonId, setLessonId] = useState<string | null>(null);
  const course = courses.find((c) => c.id === openC);
  const lesson = course?.lessons.find((l) => l.id === lessonId) ?? course?.lessons[0];
  const ref = useRef<HTMLDivElement>(null);
  if (!courses.length) return <div className="ewd-wrap"><Head title /><p className="ewd-muted">{editable ? 'Create a course in Business hub → Courses.' : 'No courses yet.'}</p></div>;
  if (course) {
    const done = course.lessons.filter((l) => m.progress[l.id]).length;
    return (
      <div className="ewd-wrap" ref={ref}>
        <button className="ewd-link" onClick={() => setOpenC(null)}>← All courses</button>
        <h2 className="ewd-h2" style={{ marginTop: 12 }}>{course.title}</h2>
        <div className="ewd-progress"><span style={{ width: `${(done / Math.max(1, course.lessons.length)) * 100}%` }} /></div>
        <p className="ewd-meta">{done} of {course.lessons.length} lessons complete</p>
        <div className="ewd-course">
          <ol className="ewd-lessons">{course.lessons.map((l, i) => <li key={l.id}><button className={lesson?.id === l.id ? 'on' : ''} onClick={() => setLessonId(l.id)}><span className={m.progress[l.id] ? 'done' : ''}>{m.progress[l.id] ? '✓' : i + 1}</span>{l.title}<small>{l.minutes} min</small></button></li>)}</ol>
          <div className="ewd-card ewd-lesson" style={{ background: 'var(--c-bg)' }}>
            {!m.token ? <><h3 className="ewd-h3">Sign in to start learning</h3><p className="ewd-muted" style={{ margin: '8px 0 16px' }}>Lessons are available to members.</p><MemberAuth /></> : lesson && <>
              <h3 className="ewd-h3">{lesson.title}</h3>
              {lesson.videoUrl && (() => { const e = /youtu|vimeo/.test(lesson.videoUrl) ? lesson.videoUrl.replace('watch?v=', 'embed/').replace('vimeo.com/', 'player.vimeo.com/video/') : null; return <div className="ewd-video" style={{ margin: '16px 0' }}>{e ? <iframe src={e} title={lesson.title} allowFullScreen /> : <video src={lesson.videoUrl} controls />}</div>; })()}
              <div style={{ whiteSpace: 'pre-line', marginTop: 12 }}>{lesson.content || <span className="ewd-muted">Content unavailable.</span>}</div>
              <button className={`ewd-btn ${m.progress[lesson.id] ? 'ewd-btn-secondary' : 'ewd-btn-primary'}`} style={{ marginTop: 20 }} onClick={async () => { const r = await run<any>('lesson', { token: m.token, lessonId: lesson.id, done: !m.progress[lesson.id] }); if (r) m.setProgress(r.progress); }}>{m.progress[lesson.id] ? 'Mark as not done' : 'Mark complete'}</button>
            </>}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="ewd-wrap">
      <Head title />
      <div className="ewd-grid">{courses.map((c) => {
        const done = c.lessons.filter((l) => m.progress[l.id]).length;
        return (
          <article key={c.id} className="ewd-card ewd-hover ewd-course-card" onClick={() => !editable && setOpenC(c.id)}>
            {c.image && <div className="ewd-ratio" style={{ marginBottom: 14 }}><PImg src={c.image} alt="" className="ewd-img" /></div>}
            <h3 className="ewd-h3">{c.title}</h3><p className="ewd-muted" style={{ fontSize: 15, margin: '6px 0 12px' }}>{c.description}</p>
            <div className="ewd-progress"><span style={{ width: `${(done / Math.max(1, c.lessons.length)) * 100}%` }} /></div>
            <p className="ewd-meta">{c.lessons.length} lessons · {c.lessons.reduce((n, l) => n + l.minutes, 0)} min{m.token ? ` · ${done} done` : ' · Free for members'}</p>
          </article>
        );
      })}</div>
      {void props}
    </div>
  );
}

export const BUSINESS_RENDERERS = { products: Products, booking: BookingWidget, events: Events, collection: CollectionList, newsletter: Newsletter, search: SiteSearch, courses: Courses, members: MembersBlock };
