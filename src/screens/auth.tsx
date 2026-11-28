'use client';
import { ArrowRight, Eye, EyeOff, TriangleAlert } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { repo } from '@/data';
import { Link, useNav } from '@/lib/nav';
import { Logo, useSession } from '@/ui/brand';
import { CheckInbox } from '@/ui/check-inbox';
import { cn, Spinner, toast } from '@/ui/kit';

type Face = 'login' | 'signup';

function useAfterAuth() {
  const nav = useNav();
  return () => {
    let pending = '';
    try { pending = sessionStorage.getItem('ewd:pending-prompt') ?? ''; } catch { /* ignore */ }
    nav.navigate(pending ? '/new' : '/dashboard', { replace: true });
  };
}

/** Plain field with its label above. Keep this a plain component defined at module level so focus is never lost. */
function Field({ id, label, type = 'text', value, onChange, autoComplete, required, minLength, hint, aside }: { id: string; label: string; type?: string; value: string; onChange: (v: string) => void; autoComplete?: string; required?: boolean; minLength?: number; hint?: string; aside?: ReactNode }) {
  const [show, setShow] = useState(false);
  const isPw = type === 'password';
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3"><label htmlFor={id} className="text-[13px] font-medium text-ink-soft">{label}</label>{aside}</div>
      <div className="relative">
        <input id={id} type={isPw && show ? 'text' : type} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required={required} minLength={minLength}
          className={cn('h-11 w-full rounded-lg border border-line-strong bg-white px-3.5 text-[14.5px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-faint focus:border-ink focus:shadow-[0_0_0_3px_rgba(10,13,12,.08)]', isPw && 'pr-11')} />
        {isPw && <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-ink-faint transition hover:text-ink">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>}
      </div>
      {hint && <p className="mt-1.5 text-[12px] text-ink-muted">{hint}</p>}
    </div>
  );
}

function SubmitBtn({ busy, children }: { busy: boolean; children: ReactNode }) {
  return <button type="submit" disabled={busy} className="lg-btn-primary flex h-11 w-full items-center justify-center gap-2 rounded-lg text-[14.5px] font-medium text-white transition disabled:opacity-70">{busy ? <Spinner className="text-white" /> : children}</button>;
}

function ErrorNote({ msg }: { msg: string }) {
  if (!msg) return null;
  return <p role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[13px] leading-snug text-red-700"><TriangleAlert className="mt-px h-4 w-4 shrink-0" />{msg}</p>;
}

function Heading({ title, sub }: { title: string; sub: string }) {
  return <div className="mb-7"><h1 className="text-[28px] font-semibold tracking-[-.025em] text-ink">{title}</h1><p className="mt-1.5 text-[14.5px] text-ink-muted">{sub}</p></div>;
}

function Switcher({ text, label, onClick }: { text: string; label: string; onClick: () => void }) {
  return (
    <p className="mt-6 text-center text-[13.5px] text-ink-muted">
      {text}{' '}
      <button type="button" onClick={onClick} data-testid={label === 'Create an account' ? 'to-signup' : 'to-login'} className="font-medium text-venom-ink hover:underline">{label}</button>
    </p>
  );
}

function LoginFace({ active, flip }: { active: boolean; flip: () => void }) {
  const set = useSession((s) => s.set);
  const after = useAfterAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      if (mode === 'reset') { await repo.resetPassword(email); toast.success('If that email has an account, a reset link is on its way.'); setMode('login'); }
      else { set(await repo.signIn(email, password)); after(); }
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className={cn('flex flex-col', !active && 'hidden')} aria-hidden={!active} {...(!active ? { inert: true } : {})}>
      <Heading title={mode === 'reset' ? 'Reset password' : 'Sign in'} sub={mode === 'reset' ? 'We’ll email you a secure reset link.' : 'Welcome back. Pick up where you left off.'} />
      <form onSubmit={submit} className="space-y-4" aria-label={mode === 'reset' ? 'Reset password' : 'Sign in'}>
        <Field id="l-email" label="Email" type="email" autoComplete="email" required value={email} onChange={setEmail} />
        {mode === 'login' && <Field id="l-pw" label="Password" type="password" autoComplete="current-password" required value={password} onChange={setPassword} aside={<button type="button" onClick={() => { setMode('reset'); setErr(''); }} className="text-[12.5px] font-medium text-venom-ink hover:underline">Forgot password?</button>} />}
        <ErrorNote msg={err} />
        <SubmitBtn busy={busy}>{mode === 'reset' ? 'Send reset link' : 'Sign in'}</SubmitBtn>
        {mode === 'reset' && <button type="button" onClick={() => { setMode('login'); setErr(''); }} className="w-full text-center text-[13px] text-ink-muted hover:underline">Back to sign in</button>}
      </form>
      <Switcher text="New to EWD?" label="Create an account" onClick={flip} />
    </div>
  );
}

function SignupFace({ active, flip }: { active: boolean; flip: () => void }) {
  const set = useSession((s) => s.set);
  const after = useAfterAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const wasGuest = !!useSession.getState().user?.isGuest; set(await repo.signUp(email, password, name)); toast.success(wasGuest ? 'Welcome! Your project is saved to your account.' : 'Welcome to EWD! Let’s build your first site.'); after(); }
    catch (x: any) { if (x.code === 'confirm') setSent(email); else setErr(x.message); } finally { setBusy(false); }
  };
  if (sent) return <div className={cn('flex flex-col', !active && 'hidden')} aria-hidden={!active} {...(!active ? { inert: true } : {})}><CheckInbox email={sent} keepsProject={!!useSession.getState().user?.isGuest} onBack={() => setSent('')} /></div>;
  return (
    <div className={cn('flex flex-col', !active && 'hidden')} aria-hidden={!active} {...(!active ? { inert: true } : {})}>
      <Heading title="Create your account" sub="Free to start. No card needed." />
      <form onSubmit={submit} className="space-y-4" aria-label="Create account">
        <Field id="name" label="Full name" autoComplete="name" required value={name} onChange={setName} />
        <Field id="email" label="Email" type="email" autoComplete="email" required value={email} onChange={setEmail} />
        <Field id="pw" label="Password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={setPassword} hint="At least 8 characters." />
        <ErrorNote msg={err} />
        <SubmitBtn busy={busy}>Create free account</SubmitBtn>
        <p className="text-center text-[12px] leading-relaxed text-ink-muted">By continuing you agree to the <Link href="/terms" className="underline underline-offset-2 hover:text-ink">Terms</Link> and <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">Privacy Policy</Link>.</p>
      </form>
      <Switcher text="Already have an account?" label="Sign in" onClick={flip} />
    </div>
  );
}

function DemoButton() {
  const set = useSession((s) => s.set);
  const after = useAfterAuth();
  const [busy, setBusy] = useState(false);
  if (!repo.signInDemo) return null;
  return (
    <div className="mt-6">
      <div className="mb-5 flex items-center gap-3 text-[12px] text-ink-faint before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</div>
      <button type="button" disabled={busy} onClick={async () => { setBusy(true); try { set(await repo.signInDemo!()); after(); } finally { setBusy(false); } }} className="lg-btn-secondary flex h-11 w-full items-center justify-center gap-2 rounded-lg text-[14px] font-medium text-ink transition">
        Explore the demo account <ArrowRight className="h-3.5 w-3.5" />
      </button>
      <p className="mt-2 text-center text-[12px] text-ink-faint">Pre-loaded with 3 sites, analytics and form submissions.</p>
    </div>
  );
}

function AuthScreen({ initial }: { initial: Face }) {
  const user = useSession((s) => s.user);
  const after = useAfterAuth();
  const [face, setFace] = useState<Face>(initial);
  useEffect(() => { setFace(initial); }, [initial]);
  useEffect(() => { if (user && !user.isGuest) after(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  const flip = (f: Face) => () => setFace(f);
  // Only promise to move a guest project when there is one.
  const [guestSites, setGuestSites] = useState(0);
  useEffect(() => { if (user?.isGuest) repo.listSites().then((l) => setGuestSites(l.length)).catch(() => setGuestSites(0)); else setGuestSites(0); }, [user?.isGuest]);
  const providers = repo.socialProviders();
  const [oauthErr, setOauthErr] = useState('');
  const login = <LoginFace key="login" active={face === 'login'} flip={flip('signup')} />;
  const signup = <SignupFace key="signup" active={face === 'signup'} flip={flip('login')} />;
  return (
    <div className="lg-ambient relative flex min-h-screen flex-col px-5 py-6 text-ink sm:px-10">
      <header className="relative z-10"><Link href="/" className="inline-flex text-ink"><Logo /></Link></header>
      <main className="relative z-10 mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10">
        {user?.isGuest && guestSites > 0 && <p className="mb-6 rounded-lg border border-line bg-white/70 px-4 py-3 text-[13px] text-ink-muted">Your guest project will be moved into this account automatically. Nothing is lost.</p>}
        {providers.length > 0 && (
          <div className="mb-5 grid gap-2" data-testid="social-signin">
            {providers.map((p) => (
              <button key={p} type="button" onClick={() => { setOauthErr(''); repo.signInWithProvider(p).catch((x) => setOauthErr(x.message)); }} className="lg-btn-secondary flex h-11 w-full items-center justify-center gap-2.5 rounded-full text-[14.5px] font-semibold text-ink">
                {p === 'google' && <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>}
                Continue with {{ google: 'Google', github: 'GitHub', facebook: 'Facebook', apple: 'Apple' }[p]}
              </button>
            ))}
            {oauthErr && <p className="text-center text-[13px] text-red-600">{oauthErr}</p>}
            <div className="my-1 flex items-center gap-3 text-[12px] text-ink-faint"><span className="h-px flex-1 bg-line" />or with email<span className="h-px flex-1 bg-line" /></div>
          </div>
        )}
        <div data-face={face} data-testid="auth-card">
          {login}{signup}
        </div>
        <DemoButton />
      </main>
      <footer className="relative z-10 text-[12px] text-ink-faint">© EWD Digital · <Link href="/privacy" className="hover:text-ink">Privacy</Link> · <Link href="/terms" className="hover:text-ink">Terms</Link></footer>
    </div>
  );
}

export function LoginScreen() { return <AuthScreen initial="login" />; }
export function SignupScreen() { return <AuthScreen initial="signup" />; }
