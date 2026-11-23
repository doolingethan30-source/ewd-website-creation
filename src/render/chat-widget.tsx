'use client';
/**
 * AI chat assistant on the live site. Uses the website's own colours and fonts (the theme variables of
 * .ewd-site), floats in the corner on larger screens and fills the screen on phones. Answers come from
 * the server (Claude, from the site's content); bookings go through the normal booking engine.
 */
import { ArrowUp, CalendarDays, Check, Clock, MapPin, MessageCircle, Minus, Plus, Send, ShoppingBag, UtensilsCrossed, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { biz } from '@/core/biz/defaults';
import { bookableServices, chatLive, chatWhatsapp, type ChatReply } from '@/core/biz/chat';
import { addDays, localNow } from '@/core/biz/slots';
import type { Slot } from '@/core/biz/slots';
import type { Site } from '@/core/types';
import { useR } from './core';
import { goPay } from './blocks-business';

type Svc = NonNullable<ChatReply['service']>;
type Item =
  | { k: 'v'; id: string; text: string }
  | { k: 'a'; id: string; text: string; chips: string[] }
  | { k: 'products'; id: string; products: NonNullable<ChatReply['products']> }
  | { k: 'book'; id: string; service: Svc; done?: { when: string; name: string; email: string; pending: boolean } }
  | { k: 'lead'; id: string; done?: string }
  | { k: 'wa'; id: string; number: string };

const DAYNAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const rid = () => Math.random().toString(36).slice(2, 10);

function luminance(hex: string) {
  const m = (hex || '#000').replace('#', '');
  const n = m.length === 3 ? m.split('').map((c) => c + c).join('') : m.padEnd(6, '0');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function hoursToday(site: Site) {
  const b = biz(site);
  if (!bookableServices(site).length && !b.commerce.orderingHours) return '';
  const h = (b.commerce.orderingHours ?? b.bookings.hours)[new Date().getDay()];
  return h ? `Open today until ${h[1]}` : 'Closed today';
}

function tiles(site: Site) {
  const b = biz(site);
  const out: { icon: typeof Clock; title: string; sub: string; q: string }[] = [];
  const svc = bookableServices(site)[0];
  out.push({ icon: Clock, title: 'Opening hours', sub: hoursToday(site) || 'When we’re open', q: 'What are your opening hours?' });
  if (site.collections.products.length) {
    const menu = b.modules.restaurant || /restaurant|cafe|café|coffee|food|bakery|kitchen/i.test(`${site.name} ${site.description} ${b.seo.business.type}`);
    out.push({ icon: menu ? UtensilsCrossed : ShoppingBag, title: menu ? 'See the menu' : 'See products', sub: site.collections.products.slice(0, 2).map((p) => p.name).join(', '), q: menu ? 'What’s on the menu?' : 'What do you sell?' });
  }
  if (svc && b.chat.bookings && b.modules.bookings !== false) out.push({ icon: CalendarDays, title: svc.kind === 'table' ? 'Book a table' : svc.kind === 'class' ? 'Book a class' : 'Book an appointment', sub: 'Pick a time', q: `I’d like to book ${svc.name.toLowerCase()}` });
  if (b.chat.leads) out.push({ icon: MessageCircle, title: 'Talk to the team', sub: 'Get a quote or a call back', q: 'I’d like the team to contact me' });
  const a = b.seo.business;
  if (out.length < 4 && (a.street || a.city)) out.push({ icon: MapPin, title: 'Find us', sub: a.city || a.street, q: 'Where are you?' });
  return out.slice(0, 4);
}

function useStored<T>(key: string, init: T) {
  const [v, setV] = useState<T>(() => { try { const s = sessionStorage.getItem(key); return s ? JSON.parse(s) : init; } catch { return init; } });
  useEffect(() => { try { sessionStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ } }, [key, v]);
  return [v, setV] as const;
}

export function ChatWidget() {
  const { site, editable, thumbnail, onSiteAction, currentPath } = useR();
  const live = !editable && !thumbnail && !!onSiteAction && chatLive(site);
  if (!live) return null;
  return <Chat site={site} act={onSiteAction!} path={currentPath} />;
}

function Chat({ site, act, path }: { site: Site; act: (a: string, p: any) => Promise<any>; path: string }) {
  const b = biz(site);
  const [open, setOpen] = useState(false);
  const [conv, setConv] = useStored<{ id?: string; token?: string }>(`ewd:chat:${site.id}`, {});
  const [items, setItems] = useStored<Item[]>(`ewd:chat:items:${site.id}`, []);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [nudge, setNudge] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const onPrimary = luminance(site.theme.primary) > 0.55 ? '#111111' : '#ffffff';
  const t = useMemo(() => tiles(site), [site]);
  const initial = (site.name.trim()[0] || '•').toUpperCase();

  useEffect(() => {
    if (items.length) return;
    let seen = false; try { seen = !!sessionStorage.getItem(`ewd:chat:nudge:${site.id}`); } catch { /* */ }
    if (seen) return;
    const tm = window.setTimeout(() => { setNudge(true); try { sessionStorage.setItem(`ewd:chat:nudge:${site.id}`, '1'); } catch { /* */ } }, 9000);
    return () => clearTimeout(tm);
  }, [site.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { body.current?.scrollTo({ top: body.current.scrollHeight, behavior: 'smooth' }); }, [items, typing, open]);
  useEffect(() => {
    if (!open) return;
    const phone = matchMedia('(max-width: 639px)').matches;
    if (phone) { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o; }; }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [open]);

  const push = (...x: Item[]) => setItems((cur) => [...cur, ...x]);
  const send = async (raw: string) => {
    const text = raw.trim().slice(0, 600);
    if (!text || typing) return;
    setDraft('');
    push({ k: 'v', id: rid(), text });
    setTyping(true);
    try {
      let r: ChatReply;
      try { r = await act('chat', { id: conv.id, token: conv.token, text, page: path }); }
      catch (e: any) {
        if (conv.id && /ended|not found/i.test(String(e?.message))) { setConv({}); r = await act('chat', { text, page: path }); }
        else throw e;
      }
      if (r.id && r.token) setConv({ id: r.id, token: r.token });
      const next: Item[] = [{ k: 'a', id: rid(), text: r.reply, chips: r.action === 'none' ? r.chips : [] }];
      if (r.action === 'products' && r.products?.length) next.push({ k: 'products', id: rid(), products: r.products });
      if (r.action === 'book' && r.service) next.push({ k: 'book', id: rid(), service: r.service });
      if (r.action === 'lead') next.push({ k: 'lead', id: rid() });
      if (r.action === 'whatsapp' && r.whatsapp) next.push({ k: 'wa', id: rid(), number: r.whatsapp });
      push(...next);
    } catch (e: any) {
      const wa = chatWhatsapp(site);
      push({ k: 'a', id: rid(), text: /too many/i.test(String(e?.message)) ? 'You’re sending messages quickly. Please wait a moment and try again.' : 'Sorry, I couldn’t connect just now. Please try again.', chips: [] });
      if (wa) push({ k: 'wa', id: rid(), number: wa });
    } finally { setTyping(false); }
  };
  const patch = (id: string, fn: (i: any) => Item) => setItems((cur) => cur.map((x) => (x.id === id ? fn(x) : x)));
  const restart = () => { setItems([]); setConv({}); };
  const started = items.length > 0;
  const lastA = [...items].reverse().find((x) => x.k === 'a') as Extract<Item, { k: 'a' }> | undefined;

  return (
    <div className="ewd-chat-root" style={{ '--chat-on': onPrimary } as React.CSSProperties}>
      <style>{CSS}</style>
      {nudge && !open && !started && (
        <div className="ewd-chat-nudge" role="status">
          <button className="ewd-chat-nudge-x" aria-label="Dismiss" onClick={() => setNudge(false)}><X size={14} /></button>
          <button className="ewd-chat-nudge-t" onClick={() => { setNudge(false); setOpen(true); }}>Questions? I can answer from {site.name}’s website{t.some((x) => x.icon === CalendarDays) ? ' or book you in' : ''}.</button>
        </div>
      )}
      <button className="ewd-chat-launch" data-open={open} aria-expanded={open} aria-controls="ewd-chat" onClick={() => { setOpen((o) => !o); setNudge(false); }} data-testid="chat-launch">
        {open ? <X size={18} /> : <MessageCircle size={18} />}<span>{open ? 'Close' : 'Ask us anything'}</span>
      </button>
      <section id="ewd-chat" className="ewd-chat" data-open={open} role="dialog" aria-label={`Chat with ${site.name}`} aria-hidden={!open}>
        <header className="ewd-chat-head">
          <span className="ewd-chat-av" aria-hidden>{initial}</span>
          <div className="ewd-chat-who"><b>{site.name}</b><small>AI assistant · replies instantly</small></div>
          <div className="ewd-chat-hb">
            {started && <button onClick={restart} aria-label="Start a new chat" title="New chat"><Plus size={18} /></button>}
            <button onClick={() => setOpen(false)} aria-label="Close chat"><X size={18} /></button>
          </div>
        </header>
        <div className="ewd-chat-body" ref={body} aria-live="polite">
          {!started ? (
            <div className="ewd-chat-welcome">
              <h3>Hi there.</h3>
              <p>{b.chat.welcome || `Ask me anything about ${site.name}. I answer from the website${t.some((x) => x.icon === CalendarDays) ? ' and can book you in' : ''}.`}</p>
              <div className="ewd-chat-tiles">
                {t.map((x, i) => { const I = x.icon; return (
                  <button key={x.title} className="ewd-chat-tile" style={{ animationDelay: `${i * 60 + 100}ms` }} onClick={() => send(x.q)}>
                    <span className="ti"><I size={17} /></span><span><b>{x.title}</b><small>{x.sub}</small></span>
                  </button>
                ); })}
              </div>
              <p className="ewd-chat-or">Or type a question below.</p>
            </div>
          ) : items.map((it, i) => {
            if (it.k === 'v') return <div key={it.id} className="ewd-chat-me">{it.text}</div>;
            if (it.k === 'a') { const prevA = items[i - 1]?.k === 'a'; return (
              <div key={it.id}>
                <div className="ewd-chat-row"><span className="ewd-chat-mini" data-hide={prevA}>{initial}</span><div className="ewd-chat-msg">{it.text}</div></div>
                {it === lastA && it.chips.length > 0 && i === items.length - 1 && <div className="ewd-chat-chips">{it.chips.map((c) => <button key={c} onClick={() => send(c)}>{c}</button>)}</div>}
              </div>
            ); }
            if (it.k === 'products') return (
              <div key={it.id} className="ewd-chat-card">
                {it.products.map((p) => <div key={p.id} className="ewd-chat-prod">{p.image ? <img src={p.image} alt="" loading="lazy" /> : <span className="ph" />}<div><b>{p.name}</b>{p.description && <small>{p.description}</small>}</div><em>{p.price}</em></div>)}
              </div>
            );
            if (it.k === 'book') return <BookCard key={it.id} item={it} site={site} act={act} conv={conv} onDone={(d) => { patch(it.id, (x) => ({ ...x, done: d })); push({ k: 'a', id: rid(), text: 'All done! Anything else I can help with?', chips: [] }); }} />;
            if (it.k === 'lead') return <LeadCard key={it.id} item={it} act={act} conv={conv} onDone={(n) => patch(it.id, (x) => ({ ...x, done: n }))} />;
            return (
              <div key={it.id} className="ewd-chat-card">
                <div className="ewd-chat-ok"><span className="tk wa"><MessageCircle size={17} /></span><div><b>Chat to {site.name}</b><small>A person on the team will reply on WhatsApp.</small></div></div>
                <a className="ewd-chat-wa" href={`https://wa.me/${it.number}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} />Open WhatsApp</a>
              </div>
            );
          })}
          {typing && <div className="ewd-chat-typing" aria-label="Typing"><i /><i /><i /></div>}
        </div>
        <form className="ewd-chat-foot" onSubmit={(e: FormEvent) => { e.preventDefault(); send(draft); }}>
          <div className="ewd-chat-in" data-empty={!draft.trim()}>
            <input ref={input} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask a question" aria-label="Message" maxLength={600} enterKeyHint="send" />
            <button type="submit" aria-label="Send" disabled={!draft.trim() || typing}><ArrowUp size={18} /></button>
          </div>
          <p className="ewd-chat-note">AI answers from the website. Check important details with the team.</p>
        </form>
      </section>
    </div>
  );
}

function BookCard({ item, site, act, conv, onDone }: { item: Extract<Item, { k: 'book' }>; site: Site; act: (a: string, p: any) => Promise<any>; conv: { id?: string; token?: string }; onDone: (d: NonNullable<Extract<Item, { k: 'book' }>['done']>) => void }) {
  const svc = item.service;
  const today = localNow().slice(0, 10);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(today, i)), [today]);
  const [day, setDay] = useState(days[0]);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [time, setTime] = useState<Slot | null>(null);
  const [seats, setSeats] = useState(Math.min(2, Math.max(1, svc.capacity)));
  const [f, setF] = useState({ name: '', email: '', phone: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (item.done) return;
    let on = true; setSlots(null); setTime(null);
    act('slots', { serviceId: svc.id, date: day }).then((s: Slot[]) => on && setSlots(s)).catch(() => on && setSlots([]));
    return () => { on = false; };
  }, [day]); // eslint-disable-line react-hooks/exhaustive-deps
  if (item.done) return (
    <div className="ewd-chat-card"><div className="ewd-chat-ok"><span className="tk"><Check size={17} /></span><div><b>{item.done.pending ? 'Booking received' : 'You’re booked'}: {item.done.when}</b><small>{svc.name}{seats > 1 ? ` for ${seats}` : ''}, under {item.done.name}. {item.done.pending ? 'The team will confirm it by email.' : `A confirmation is on its way to ${item.done.email}.`}</small></div></div></div>
  );
  const open = (slots ?? []).filter((s) => s.remaining >= seats).slice(0, 12);
  const label = (d: string) => { const x = new Date(d + 'T12:00'); return { d: DAYNAMES[x.getDay()], n: x.getDate() }; };
  const submit = async () => {
    if (!time) return;
    setErr('');
    if (!f.name.trim()) return setErr('Enter your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return setErr('Enter a valid email for your confirmation.');
    setBusy(true);
    try {
      const r = await act('book', { serviceId: svc.id, start: time.start, staffId: time.staffId, seats, name: f.name, email: f.email, phone: f.phone, notes: 'Booked in the website chat' });
      if (conv.id && conv.token) act('chat_booked', { id: conv.id, token: conv.token, bookingId: r.bookingId }).catch(() => {});
      if (r.payment) { goPay(r.payment); return; }
      const when = new Date(time.start).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      onDone({ when, name: f.name.trim(), email: f.email.trim(), pending: r.status === 'pending' });
    } catch (e: any) { setErr(e?.message ?? 'Could not book. Please try again.'); } finally { setBusy(false); }
  };
  return (
    <div className="ewd-chat-card">
      <h4>{svc.name}{svc.deposit > 0 ? <small> · {biz(site).commerce.currency === 'ZAR' ? 'R' : ''}{svc.deposit} deposit</small> : null}</h4>
      <div className="ewd-chat-days">{days.map((d) => { const l = label(d); return <button key={d} aria-pressed={d === day} onClick={() => setDay(d)}>{l.d}<b>{l.n}</b></button>; })}</div>
      {slots === null ? <div className="ewd-chat-skel"><i /><i /><i /></div> : open.length === 0 ? <p className="ewd-chat-empty">No times left on this day. Try another day.</p> : (
        <div className="ewd-chat-times">{open.map((s) => <button key={s.start + (s.staffId ?? '')} aria-pressed={time?.start === s.start && time?.staffId === s.staffId} onClick={() => setTime(s)}>{s.start.slice(11, 16)}</button>)}</div>
      )}
      {svc.capacity > 1 && (
        <div className="ewd-chat-ppl"><span>People</span><span className="st"><button aria-label="Fewer" onClick={() => setSeats((n) => Math.max(1, n - 1))}><Minus size={15} /></button><b>{seats}</b><button aria-label="More" onClick={() => setSeats((n) => Math.min(svc.capacity, n + 1))}><Plus size={15} /></button></span></div>
      )}
      {time && <>
        <input className="ewd-chat-fld" placeholder="Your name" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Your name" />
        <input className="ewd-chat-fld" placeholder="Email for your confirmation" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-label="Email" />
        <input className="ewd-chat-fld" placeholder="Phone (optional)" inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} aria-label="Phone" />
      </>}
      {err && <p className="ewd-chat-err">{err}</p>}
      <button className="ewd-chat-btn" disabled={!time || busy} onClick={submit}>{busy ? 'Booking…' : time ? `Book ${label(day).d} ${label(day).n} at ${time.start.slice(11, 16)}` : 'Pick a time'}</button>
    </div>
  );
}

function LeadCard({ item, act, conv, onDone }: { item: Extract<Item, { k: 'lead' }>; act: (a: string, p: any) => Promise<any>; conv: { id?: string; token?: string }; onDone: (name: string) => void }) {
  const [f, setF] = useState({ name: '', contact: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (item.done) return <div className="ewd-chat-card"><div className="ewd-chat-ok"><span className="tk"><Check size={17} /></span><div><b>Thanks, {item.done}</b><small>The team has your details and will be in touch soon.</small></div></div></div>;
  const submit = async () => {
    setErr(''); setBusy(true);
    try { const r = await act('chat_lead', { id: conv.id, token: conv.token, name: f.name, contact: f.contact }); onDone(r.firstName ?? f.name.split(' ')[0]); }
    catch (e: any) { setErr(e?.message ?? 'Could not send. Please try again.'); } finally { setBusy(false); }
  };
  return (
    <div className="ewd-chat-card">
      <h4>Leave your details</h4>
      <input className="ewd-chat-fld" placeholder="Your name" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Your name" />
      <input className="ewd-chat-fld" placeholder="Phone or email" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} aria-label="Phone or email" />
      {err && <p className="ewd-chat-err">{err}</p>}
      <button className="ewd-chat-btn" disabled={busy || !f.name.trim() || !f.contact.trim()} onClick={submit}><Send size={16} />{busy ? 'Sending…' : 'Send to the team'}</button>
    </div>
  );
}

const CSS = `
.ewd-chat-root{--ch-bg:var(--c-bg);--ch-ink:var(--c-text);--ch-mute:var(--c-muted-text);--ch-line:var(--c-line);--ch-sf:color-mix(in srgb,var(--c-text) 5%,var(--c-bg));--ch-sf2:color-mix(in srgb,var(--c-text) 9%,var(--c-bg));--ch-acc:var(--c-primary);font-family:var(--font-b);color:var(--ch-ink)}
.ewd-chat-root button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
.ewd-chat-launch{position:fixed;right:20px;bottom:20px;z-index:71;display:flex;align-items:center;gap:8px;height:52px;padding:0 20px 0 18px;border-radius:999px;background:var(--ch-acc)!important;color:var(--chat-on)!important;font-weight:600!important;font-size:15px;box-shadow:0 14px 34px -12px rgba(0,0,0,.5);transition:transform .2s cubic-bezier(.34,1.56,.64,1)}
.ewd-chat-launch:active{transform:scale(.96)}
.ewd-cart-btn~.ewd-chat-root .ewd-chat-launch{bottom:84px}
.ewd-chat-nudge{position:fixed;right:20px;bottom:84px;z-index:71;max-width:260px;background:var(--ch-bg);border:1px solid var(--ch-line);border-radius:18px 18px 6px 18px;box-shadow:0 18px 40px -16px rgba(0,0,0,.45);animation:ewdChatRise .4s cubic-bezier(.2,.8,.2,1) both}
.ewd-chat-nudge-t{display:block;text-align:left;padding:14px 34px 14px 16px;font-size:14px;line-height:1.4}
.ewd-chat-nudge-x{position:absolute;top:8px;right:8px;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;color:var(--ch-mute)!important}
.ewd-chat{position:fixed;z-index:72;inset:0;background:var(--ch-bg);display:flex;flex-direction:column;transform:translateY(100%);visibility:hidden;transition:transform .4s cubic-bezier(.2,.8,.2,1),visibility 0s .4s}
.ewd-chat[data-open=true]{transform:none;visibility:visible;transition:transform .4s cubic-bezier(.2,.8,.2,1)}
@media(min-width:640px){
 .ewd-chat{inset:auto 20px 84px auto;width:400px;height:min(680px,calc(100dvh - 110px));border-radius:24px;border:1px solid var(--ch-line);box-shadow:0 40px 90px -30px rgba(0,0,0,.6);overflow:hidden;opacity:0;transform:translateY(16px) scale(.98);transform-origin:bottom right;transition:opacity .25s,transform .3s cubic-bezier(.2,.8,.2,1),visibility 0s .3s}
 .ewd-chat[data-open=true]{opacity:1;transform:none;transition:opacity .25s,transform .3s cubic-bezier(.2,.8,.2,1)}
 .ewd-cart-btn~.ewd-chat-root .ewd-chat{bottom:148px;height:min(680px,calc(100dvh - 174px))}
}
@media(max-width:639px){.ewd-chat[data-open=true]~.ewd-chat-launch,.ewd-chat-root:has(.ewd-chat[data-open=true]) .ewd-chat-launch{display:none}}
.ewd-chat-head{display:flex;align-items:center;gap:12px;padding:calc(12px + env(safe-area-inset-top)) 8px 12px 16px;border-bottom:1px solid var(--ch-line)}
.ewd-chat-av{position:relative;width:40px;height:40px;border-radius:50%;background:var(--ch-acc);color:var(--chat-on);display:grid;place-items:center;font-weight:700;font-size:16px;flex:none}
.ewd-chat-av::after{content:"";position:absolute;right:-1px;bottom:-1px;width:11px;height:11px;border-radius:50%;background:#34C759;border:2px solid var(--ch-bg)}
.ewd-chat-who{min-width:0}.ewd-chat-who b{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ewd-chat-who small{display:block;font-size:12.5px;color:var(--ch-mute);margin-top:1px}
.ewd-chat-hb{margin-left:auto;display:flex;gap:2px}
.ewd-chat-hb button{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;color:var(--ch-mute)!important}
.ewd-chat-hb button:hover{background:var(--ch-sf)}
.ewd-chat-body{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:18px 16px 12px;display:flex;flex-direction:column;gap:8px}
.ewd-chat-welcome{padding:8px 4px 4px;animation:ewdChatRise .45s cubic-bezier(.2,.8,.2,1) both}
.ewd-chat-welcome h3{font-family:var(--font-h);font-size:28px;font-weight:600;letter-spacing:-.02em;line-height:1.1;margin:0}
.ewd-chat-welcome p{font-size:14.5px;line-height:1.5;color:var(--ch-mute);margin:8px 0 0}
.ewd-chat-tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:18px}
.ewd-chat-tile{display:flex;flex-direction:column;align-items:flex-start;gap:14px;text-align:left;padding:14px!important;border-radius:16px;background:var(--ch-sf)!important;border:1px solid var(--ch-line)!important;animation:ewdChatRise .45s cubic-bezier(.2,.8,.2,1) both;transition:background .15s,transform .15s}
.ewd-chat-tile:last-child:nth-child(odd){grid-column:span 2}
.ewd-chat-tile:hover{background:var(--ch-sf2)!important}.ewd-chat-tile:active{transform:scale(.97)}
.ewd-chat-tile .ti{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:color-mix(in srgb,var(--ch-acc) 16%,transparent);color:var(--ch-acc)}
.ewd-chat-tile b{display:block;font-size:14px;font-weight:600}
.ewd-chat-tile small{display:block;font-size:12.5px;color:var(--ch-mute);margin-top:2px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ewd-chat-or{font-size:13px!important;margin-top:16px!important}
.ewd-chat-row{display:flex;gap:8px;align-items:flex-end;max-width:88%}
.ewd-chat-mini{width:24px;height:24px;border-radius:50%;background:var(--ch-acc);color:var(--chat-on);display:grid;place-items:center;font-size:11px;font-weight:700;flex:none;margin-bottom:2px}
.ewd-chat-mini[data-hide=true]{visibility:hidden}
.ewd-chat-msg{background:var(--ch-sf2);padding:10px 14px;border-radius:18px 18px 18px 6px;font-size:15px;line-height:1.45;white-space:pre-wrap;animation:ewdChatPop .25s cubic-bezier(.34,1.56,.64,1) both}
.ewd-chat-me{align-self:flex-end;max-width:80%;background:var(--ch-acc);color:var(--chat-on);padding:10px 14px;border-radius:18px 18px 6px 18px;font-size:15px;line-height:1.45;font-weight:500;animation:ewdChatPop .25s cubic-bezier(.34,1.56,.64,1) both;overflow-wrap:anywhere}
.ewd-chat-typing{align-self:flex-start;margin-left:32px;background:var(--ch-sf2);border-radius:18px 18px 18px 6px;padding:14px 16px;display:flex;gap:5px}
.ewd-chat-typing i{width:7px;height:7px;border-radius:50%;background:var(--ch-mute);animation:ewdChatBlink 1s infinite}
.ewd-chat-typing i:nth-child(2){animation-delay:.15s}.ewd-chat-typing i:nth-child(3){animation-delay:.3s}
.ewd-chat-chips{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 0 32px}
.ewd-chat-chips button{height:34px;padding:0 14px!important;border-radius:999px;border:1px solid var(--ch-line)!important;font-size:13.5px;font-weight:500}
.ewd-chat-chips button:hover{border-color:var(--ch-acc)!important}
.ewd-chat-card{margin-left:32px;background:var(--ch-sf);border:1px solid var(--ch-line);border-radius:18px;padding:14px;animation:ewdChatPop .3s cubic-bezier(.34,1.56,.64,1) both}
.ewd-chat-card h4{font-family:var(--font-b)!important;font-size:14px!important;font-weight:600!important;letter-spacing:normal!important;line-height:1.4!important;text-transform:none!important;margin:0 0 10px!important;color:var(--ch-ink)}.ewd-chat-card h4 small{font-weight:400;color:var(--ch-mute)}
.ewd-chat-prod{display:flex;align-items:center;gap:12px;padding:7px 0}
.ewd-chat-prod+.ewd-chat-prod{border-top:1px solid var(--ch-line)}
.ewd-chat-prod img,.ewd-chat-prod .ph{width:44px;height:44px;border-radius:10px;object-fit:cover;background:var(--ch-sf2);flex:none}
.ewd-chat-prod b{display:block;font-size:14px;font-weight:500}.ewd-chat-prod small{display:block;font-size:12.5px;color:var(--ch-mute)}
.ewd-chat-prod em{margin-left:auto;font-style:normal;font-weight:600;white-space:nowrap}
.ewd-chat-days{display:flex;gap:5px;margin-bottom:10px}
.ewd-chat-days button{flex:1;padding:7px 0!important;border-radius:11px;border:1px solid var(--ch-line)!important;font-size:11px;color:var(--ch-mute)!important;text-align:center}
.ewd-chat-days button b{display:block;font-size:16px;color:var(--ch-ink);font-weight:600;margin-top:1px}
.ewd-chat-days button[aria-pressed=true]{background:var(--ch-ink)!important;border-color:var(--ch-ink)!important;color:color-mix(in srgb,var(--ch-bg) 70%,var(--ch-ink))!important}
.ewd-chat-days button[aria-pressed=true] b{color:var(--ch-bg)}
.ewd-chat-times{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.ewd-chat-times button{height:38px;border-radius:11px;border:1px solid var(--ch-line)!important;font-size:14px;font-weight:500;font-variant-numeric:tabular-nums}
.ewd-chat-times button[aria-pressed=true]{background:var(--ch-acc)!important;border-color:var(--ch-acc)!important;color:var(--chat-on)!important}
.ewd-chat-skel{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.ewd-chat-skel i{height:38px;border-radius:11px;background:var(--ch-sf2);animation:ewdChatBlink 1.2s infinite}
.ewd-chat-empty{font-size:13.5px;color:var(--ch-mute);margin:4px 0}
.ewd-chat-ppl{display:flex;align-items:center;justify-content:space-between;margin-top:12px;padding-top:12px;border-top:1px solid var(--ch-line);font-size:14px}
.ewd-chat-ppl .st{display:flex;align-items:center;gap:12px}.ewd-chat-ppl .st b{min-width:16px;text-align:center}
.ewd-chat-ppl button{width:32px;height:32px;border-radius:50%;border:1px solid var(--ch-line)!important;display:grid;place-items:center}
.ewd-chat-fld{display:block;width:100%;height:44px;border-radius:11px;border:1px solid var(--ch-line);background:var(--ch-bg);color:var(--ch-ink);padding:0 13px;font:inherit;font-size:15px;outline:none;margin-top:8px;box-sizing:border-box}
.ewd-chat-fld:focus{border-color:var(--ch-acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--ch-acc) 22%,transparent)}
.ewd-chat-btn{width:100%;height:46px;border-radius:999px;background:var(--ch-acc)!important;color:var(--chat-on)!important;font-weight:600!important;font-size:15px;margin-top:12px;display:flex;align-items:center;justify-content:center;gap:8px}
.ewd-chat-btn:disabled{opacity:.35;cursor:default}
.ewd-chat-err{font-size:12.5px;color:#E5484D;margin:6px 0 0}
.ewd-chat-ok{display:flex;gap:12px;align-items:flex-start}
.ewd-chat-ok .tk{width:34px;height:34px;border-radius:50%;background:rgba(52,199,89,.14);color:#2FB457;display:grid;place-items:center;flex:none}
.ewd-chat-ok .tk.wa{background:rgba(37,211,102,.14);color:#25D366}
.ewd-chat-ok b{display:block;font-size:14.5px;font-weight:600}.ewd-chat-ok small{display:block;font-size:13px;color:var(--ch-mute);line-height:1.45;margin-top:3px}
.ewd-chat-wa{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;border-radius:999px;background:#25D366;color:#fff!important;font-weight:600;font-size:14px;margin-top:12px;text-decoration:none!important}
.ewd-chat-foot{padding:10px 12px calc(10px + env(safe-area-inset-bottom));border-top:1px solid var(--ch-line);margin:0}
.ewd-chat-in{display:flex;align-items:center;gap:8px;background:var(--ch-sf);border-radius:999px;padding:4px 4px 4px 18px;border:1px solid var(--ch-line);transition:border-color .15s,box-shadow .15s}
.ewd-chat-in:focus-within{border-color:var(--ch-acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--ch-acc) 18%,transparent)}
.ewd-chat-in input{flex:1;min-width:0;border:0;outline:none;background:none;color:var(--ch-ink);font:inherit;font-size:16px;height:40px;padding:0}
.ewd-chat-in input::placeholder{color:var(--ch-mute)}
.ewd-chat-in button{width:40px;height:40px;border-radius:50%;background:var(--ch-acc)!important;color:var(--chat-on)!important;display:grid;place-items:center;transition:opacity .2s,transform .15s;flex:none}
.ewd-chat-in button:disabled{opacity:.35;cursor:default}
.ewd-chat-note{font-size:11.5px;color:var(--ch-mute);margin:8px 6px 0;line-height:1.35}
@keyframes ewdChatRise{from{opacity:0;transform:translateY(8px)}}
@keyframes ewdChatPop{from{opacity:0;transform:translateY(6px) scale(.97)}}
@keyframes ewdChatBlink{0%,100%{opacity:.35}50%{opacity:1}}
@media(prefers-reduced-motion:reduce){.ewd-chat,.ewd-chat *{animation:none!important;transition:none!important}}
`;
