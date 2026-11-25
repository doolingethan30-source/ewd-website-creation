'use client';
import { Check, Cloud, Globe, Lock, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { create } from 'zustand';
import { GUEST_LIMITS, GUEST_RETENTION_DAYS, PLANS } from '@/core/plans';
import { repo } from '@/data';
import { env } from '@/lib/env';
import { useNav } from '@/lib/nav';
import { useSession } from './brand';
import { CheckInbox } from './check-inbox';
import { Button, Card, Input, Label, Spinner, cn, toast } from './kit';

type Reason = 'save' | 'publish' | 'limit' | 'feature' | 'general';
interface AuthModalState { open: boolean; reason: Reason; message?: string; mode: 'signup' | 'login'; then?: () => void }
export const useAuthModal = create<AuthModalState & { show: (o: Partial<AuthModalState>) => void; hide: () => void }>((set) => ({
  open: false, reason: 'general', mode: 'signup',
  show: (o) => set({ open: true, reason: 'general', message: undefined, mode: 'signup', then: undefined, ...o }),
  hide: () => set({ open: false, then: undefined }),
}));

/** Ask for an account only when it's genuinely needed; resume the action afterwards. */
export const openSignup = (o: Partial<AuthModalState> = {}) => useAuthModal.getState().show(o);

const COPY: Record<Reason, { title: string; body: string }> = {
  save: { title: 'Save your website to a free account', body: 'Keep your project safe forever, edit it from any device and come back any time.' },
  publish: { title: 'Create a free account to publish', body: `Your website goes live on a free ${env.rootDomain} address with HTTPS — in seconds.` },
  limit: { title: 'You’ve reached the guest limit', body: 'Create a free account to keep going. Everything you’ve built comes with you.' },
  feature: { title: 'This needs a free account', body: 'Create one in a few seconds — your project moves across automatically.' },
  general: { title: 'Create your free EWD account', body: 'Save your work, publish your website and unlock more AI.' },
};

const PROVIDER_LABEL: Record<string, string> = { google: 'Google', github: 'GitHub', facebook: 'Facebook', apple: 'Apple' };

export function AuthModal() {
  const st = useAuthModal();
  const { user, set } = useSession();
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState('');
  useEffect(() => {
    const onEvt = (e: Event) => { const st2 = useAuthModal.getState(); if (!st2.open) st2.show({ reason: 'limit', message: (e as CustomEvent).detail }); };
    window.addEventListener('ewd:signup-required', onEvt);
    return () => window.removeEventListener('ewd:signup-required', onEvt);
  }, []);
  useEffect(() => { if (st.open) { setMode(st.mode); setErr(''); setSent(''); } }, [st.open, st.mode]);
  useEffect(() => { if (!st.open) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && st.hide(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [st]);
  if (!st.open) return null;
  const copy = COPY[st.reason];
  const wasGuest = !!user?.isGuest;
  const done = async (u: Awaited<ReturnType<typeof repo.signIn>>) => {
    set(u);
    const fresh = await useSession.getState().refresh();
    toast.success(wasGuest ? 'Welcome! Your website is saved to your account.' : `Welcome back${fresh?.fullName ? ', ' + fresh.fullName.split(' ')[0] : ''}!`);
    const then = st.then;
    st.hide();
    then?.();
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await done(mode === 'signup' ? await repo.signUp(f.email, f.password, f.name) : await repo.signIn(f.email, f.password)); }
    catch (x: any) { if (x.code === 'confirm') setSent(f.email); else setErr(x.message); } finally { setBusy(false); }
  };
  const providers = repo.socialProviders();
  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <div className="absolute inset-0 bg-denim-950/60 animate-fade-up" style={{ animationDuration: '.2s' }} onClick={st.hide} />
      <div className="relative grid w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-lift animate-scale-in dark:bg-denim-900 dark:text-salt md:grid-cols-[1fr_1.1fr]">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-denim p-8 text-white md:flex">
          
          <div className="relative">
            <div className="t-eyebrow text-white/50">Free account</div>
            <h3 className="mt-4 t-display text-3xl  leading-tight">Free forever.<br />No card needed.</h3>
          </div>
          <ul className="relative space-y-3 text-sm text-denim-100">
            {[`Everything you built moves to your account`, `Publish free on yourname.${env.rootDomain}`, `${PLANS.free.limits.aiCreditsPerMonth} AI credits every month`, 'Bookings, forms & CRM included', 'Upgrade only if and when you want'].map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-white/50" />{t}</li>)}
          </ul>
        </div>
        <div className="p-7 sm:p-8">
          <button onClick={st.hide} className="absolute right-4 top-4 rounded-lg p-1.5 text-ink-faint hover:bg-salt" aria-label="Close"><X className="h-4 w-4" /></button>
          {sent ? <div className="py-6"><CheckInbox email={sent} keepsProject={wasGuest} onBack={() => setSent('')} /></div> : <>
          <h2 id="auth-title" className="pr-8 text-xl font-semibold">{mode === 'login' ? 'Sign in to save your website' : copy.title}</h2>
          <p className="mt-1 text-sm text-ink-muted dark:text-denim-300">{st.message ?? copy.body}</p>
          {wasGuest && <div className="mt-4 flex items-center gap-2 rounded-lg border border-line bg-salt-50 px-3 py-2 text-xs text-ink-soft dark:border-line-dark dark:bg-denim-800 dark:text-denim-100"><Cloud className="h-4 w-4 shrink-0" />Your guest project — pages, images, designs and settings — will be moved into the account.</div>}
          {providers.length > 0 && <div className="mt-5 grid gap-2">{providers.map((p) => <Button key={p} variant="secondary" onClick={() => repo.signInWithProvider(p).catch((x) => setErr(x.message))}>Continue with {PROVIDER_LABEL[p]}</Button>)}<div className="my-1 flex items-center gap-3 text-xs text-ink-faint"><span className="h-px flex-1 bg-denim-100 dark:bg-denim-800" />or<span className="h-px flex-1 bg-denim-100 dark:bg-denim-800" /></div></div>}
          <form onSubmit={submit} className="mt-5 space-y-3">
            {mode === 'signup' && <div><Label htmlFor="am-name">Your name</Label><Input id="am-name" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>}
            <div><Label htmlFor="am-email">Email</Label><Input id="am-email" type="email" required autoComplete="email" autoFocus value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
            <div><Label htmlFor="am-pw" hint={mode === 'signup' ? '8+ characters' : undefined}>Password</Label><Input id="am-pw" type="password" required minLength={8} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
            {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{err}</p>}
            <Button type="submit" size="lg" className="w-full" loading={busy}>{mode === 'signup' ? (wasGuest ? 'Create free account & save' : 'Create free account') : 'Sign in'}</Button>
          </form>
          <p className="mt-4 text-center text-sm text-ink-muted">{mode === 'signup' ? <>Already have an account? <button className="font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30 dark:hover:decoration-white" onClick={() => setMode('login')}>Sign in</button></> : <>New to EWD? <button className="font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30 dark:hover:decoration-white" onClick={() => setMode('signup')}>Create a free account</button></>}</p>
          {repo.signInDemo && <button className="mt-2 w-full text-center text-xs text-ink-faint hover:underline" onClick={async () => { setBusy(true); try { await done(await repo.signInDemo!()); } finally { setBusy(false); } }}>Or explore the demo account{wasGuest ? ' (your project moves there too)' : ''}</button>}
          <p className="mt-3 text-center text-[11px] text-ink-faint">Free plan — no card, never charged unless you choose to upgrade.</p>
          </>}
        </div>
      </div>
    </div>
  );
}

/** Screens where guests can work: start a guest session automatically. */
export function RequireSession({ children }: { children: ReactNode }) {
  const { user, loading, set } = useSession();
  const [err, setErr] = useState('');
  useEffect(() => {
    if (loading || user) return;
    repo.ensureGuest().then(set).catch((e) => setErr(e.message));
  }, [loading, user, set]);
  if (err) return <div className="flex h-screen flex-col items-center justify-center gap-4 bg-salt p-6 text-center dark:bg-denim-950"><p className="max-w-md text-ink-soft dark:text-denim-100">{err}</p><Button onClick={() => openSignup({ reason: 'general' })}>Create a free account</Button></div>;
  if (loading || !user) return <div className="flex h-screen items-center justify-center bg-salt dark:bg-denim-950"><Spinner /></div>;
  return <>{children}</>;
}

/** Shown in place of account-only screens for guests. */
export function AccountGate({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  const nav = useNav();
  return (
    <Card className="mx-auto mt-6 max-w-xl p-8 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-white text-ink-soft dark:border-line-dark dark:bg-denim-800 dark:text-denim-100"><Lock className="h-5 w-5" /></div>
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-ink-muted dark:text-denim-300">{body}</p>
      <div className="mt-6 flex justify-center gap-2"><Button onClick={() => openSignup({ reason: 'feature' })}>Create free account</Button><Button variant="secondary" onClick={() => nav.navigate('/dashboard')}>Back to my project</Button></div>
      {children}
    </Card>
  );
}

export function GuestBanner({ compact, className }: { compact?: boolean; className?: string }) {
  const user = useSession((s) => s.user);
  if (!user?.isGuest) return null;
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-salt-50 px-4 py-2 text-xs text-ink-soft dark:border-line-dark dark:bg-denim-900 dark:text-denim-100', className)} role="status">
      <Cloud className="h-4 w-4 shrink-0" />
      <span className="flex-1">
        <b>Building as a guest.</b> Your work saves automatically {repo.mode === 'demo' ? 'in this browser' : 'to a private guest session'} and is kept for {GUEST_RETENTION_DAYS} days{repo.mode === 'demo' ? ' (clearing browser data removes it)' : ''}.{!compact && ` Create a free account to keep it permanently, publish it and get ${PLANS.free.limits.aiCreditsPerMonth} AI credits a month (guests: ${GUEST_LIMITS.aiCreditsPerMonth}).`}
      </span>
      <button onClick={() => openSignup({ reason: 'save' })} className="rounded-md bg-denim-900 px-2.5 py-1 font-medium text-white hover:bg-denim-800 dark:bg-salt dark:text-denim-900">Save to free account</button>
    </div>
  );
}

export function GuestPublishNote() {
  return <p className="flex items-center gap-1.5 text-xs text-ink-faint"><Globe className="h-3.5 w-3.5" />Free sites publish to <b>yourname.{env.rootDomain}</b> with HTTPS.</p>;
}
