'use client';
import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { repo } from '@/data';
import { Link, useNav } from '@/lib/nav';
import { FlowWave } from '@/three/FlowWave';
import { BRAND_WAVE, Particles } from '@/ui/fx';
import { Logo, LogoMark, useSession } from '@/ui/brand';
import { Button, Input, Label, toast } from '@/ui/kit';

function AuthLayout({ title, subtitle, children }: { title: string; subtitle: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-salt text-ink dark:bg-denim-950 dark:text-salt lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" className="text-ink dark:text-white"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12 animate-fade-up">
          <h1 className="t-display text-[42px] leading-[1.05]">{title}</h1>
          <p className="mt-2 text-ink-muted dark:text-denim-300">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <div className="grain relative hidden overflow-hidden bg-stealth lg:block">
        <FlowWave colors={BRAND_WAVE} />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(10,13,12,.2),rgba(10,13,12,.85))]" />
        <Particles density={0.6} />
        <div className="absolute inset-x-12 bottom-12 text-white">
          <LogoMark size={56} className="shadow-glow" />
          <p className="t-display mt-7 text-[40px] leading-[1.06]"><span className="text-chrome-light">Describe it. We build it.</span><br /><em className="italic text-venom">You own it.</em></p>
          <ul className="mt-6 space-y-2 text-[14px] text-stealth-200">
            {['A complete multi-page website from one sentence', 'Free plan — publish on yourname.ewdmarketing.co.za', 'Pay in rand with PayFast when you upgrade'].map((t) => <li key={t} className="flex items-center gap-2.5"><span className="h-1.5 w-1.5 rounded-full bg-venom shadow-[0_0_8px_rgba(57,255,122,.8)]" />{t}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}

function GuestNote() {
  const user = useSession((s) => s.user);
  if (!user?.isGuest) return null;
  return <div className="mb-5 rounded-lg border border-line bg-salt-50 px-4 py-3 text-sm text-ink-soft dark:border-line-dark dark:bg-denim-800 dark:text-denim-100">Your guest project will be moved into this account automatically — nothing is lost.</div>;
}

function useAfterAuth() {
  const nav = useNav();
  return () => {
    let pending = '';
    try { pending = sessionStorage.getItem('ewd:pending-prompt') ?? ''; } catch { /* ignore */ }
    nav.navigate(pending ? '/new' : '/dashboard', { replace: true });
  };
}

function DemoButton() {
  const set = useSession((s) => s.set);
  const after = useAfterAuth();
  const [busy, setBusy] = useState(false);
  if (!repo.signInDemo) return null;
  return (
    <>
      <div className="my-6 flex items-center gap-3 text-xs text-ink-faint"><span className="h-px flex-1 bg-denim-100 dark:bg-denim-800" />or<span className="h-px flex-1 bg-denim-100 dark:bg-denim-800" /></div>
      <Button variant="secondary" className="w-full" loading={busy} onClick={async () => { setBusy(true); try { set(await repo.signInDemo!()); after(); } finally { setBusy(false); } }}>
        Explore the demo account <ArrowRight className="h-4 w-4" />
      </Button>
      <p className="mt-2 text-center text-xs text-ink-faint">Pre-loaded with 3 sites, analytics and form submissions.</p>
    </>
  );
}

export function LoginScreen() {
  const set = useSession((s) => s.set);
  const user = useSession((s) => s.user);
  const after = useAfterAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  useEffect(() => { if (user && !user.isGuest) after(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      if (mode === 'reset') { await repo.resetPassword(email); toast.success('If that email has an account, a reset link is on its way.'); setMode('login'); }
      else { set(await repo.signIn(email, password)); after(); }
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <AuthLayout title={mode === 'reset' ? 'Reset password' : 'Welcome back'} subtitle={mode === 'reset' ? 'We’ll email you a secure reset link.' : <>New to EWD? <Link href="/signup" className="font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30 dark:hover:decoration-white">Create an account</Link></>}>
      <GuestNote />
      <form onSubmit={submit} className="space-y-4">
        <div><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@business.co.za" /></div>
        {mode === 'login' && <div><Label htmlFor="pw" hint={<button type="button" className="font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30 dark:hover:decoration-white" onClick={() => setMode('reset')}>Forgot?</button>}>Password</Label><Input id="pw" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>}
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{err}</p>}
        <Button type="submit" size="lg" className="w-full" loading={busy}>{mode === 'reset' ? 'Send reset link' : 'Sign in'}</Button>
        {mode === 'reset' && <button type="button" className="w-full text-sm text-ink-muted hover:underline" onClick={() => setMode('login')}>Back to sign in</button>}
      </form>
      <DemoButton />
    </AuthLayout>
  );
}

export function SignupScreen() {
  const set = useSession((s) => s.set);
  const after = useAfterAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const wasGuest = !!useSession.getState().user?.isGuest; set(await repo.signUp(email, password, name)); toast.success(wasGuest ? 'Welcome! Your project is saved to your account.' : 'Welcome to EWD! Let’s build your first site.'); after(); }
    catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <AuthLayout title="Create your free account" subtitle={<>Free forever plan · no card needed. Have an account? <Link href="/login" className="font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30 dark:hover:decoration-white">Sign in</Link> · or <Link href="/new" className="font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30 dark:hover:decoration-white">start building without one</Link></>}>
      <GuestNote />
      <form onSubmit={submit} className="space-y-4">
        <div><Label htmlFor="name">Full name</Label><Input id="name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Thandi Mokoena" /></div>
        <div><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@business.co.za" /></div>
        <div><Label htmlFor="pw" hint="8+ characters">Password</Label><Input id="pw" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{err}</p>}
        <Button type="submit" size="lg" className="w-full" loading={busy}>Create free account</Button>
        <p className="text-center text-xs text-ink-faint">By continuing you agree to the <Link href="/terms" className="underline underline-offset-2 hover:text-ink dark:hover:text-white">Terms of Service</Link> and <Link href="/privacy" className="underline underline-offset-2 hover:text-ink dark:hover:text-white">Privacy Policy</Link>.</p>
      </form>
      <DemoButton />
    </AuthLayout>
  );
}
