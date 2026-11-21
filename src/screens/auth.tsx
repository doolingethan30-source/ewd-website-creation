'use client';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Plus, TriangleAlert, UserRound } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { repo } from '@/data';
import { Link, useNav } from '@/lib/nav';
import { Logo, useSession } from '@/ui/brand';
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

/** Inset field with a floating label. Keep this a plain component defined at module level so focus is never lost. */
function Field({ id, label, type = 'text', value, onChange, autoComplete, required, minLength, hint }: { id: string; label: string; type?: string; value: string; onChange: (v: string) => void; autoComplete?: string; required?: boolean; minLength?: number; hint?: string }) {
  const [show, setShow] = useState(false);
  const isPw = type === 'password';
  return (
    <div>
      <div className="neu-field group relative h-[52px] rounded-xl">
        <input id={id} type={isPw && show ? 'text' : type} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required={required} minLength={minLength} placeholder=" "
          className={cn('peer h-full w-full rounded-xl bg-transparent px-4 pt-4 text-[14.5px] text-[var(--neu-ink)] outline-none', isPw && 'pr-12')} />
        <label htmlFor={id} className="pointer-events-none absolute left-4 top-[15px] origin-left text-[14px] text-[var(--neu-mut)] transition-all duration-200 peer-focus:top-[7px] peer-focus:scale-[.78] peer-focus:text-[var(--neu-acc)] peer-[:not(:placeholder-shown)]:top-[7px] peer-[:not(:placeholder-shown)]:scale-[.78]">{label}</label>
        {isPw && <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--neu-mut)] transition hover:text-[var(--neu-ink)]">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>}
      </div>
      {hint && <p className="mt-1.5 pl-1 text-[11.5px] text-[var(--neu-mut)]">{hint}</p>}
    </div>
  );
}

function SubmitBtn({ busy, children }: { busy: boolean; children: ReactNode }) {
  return <button type="submit" disabled={busy} className="neu-btn flex h-[52px] w-full items-center justify-center gap-2 rounded-xl text-[14.5px] font-semibold text-[var(--neu-acc)] disabled:opacity-70">{busy ? <Spinner /> : children}</button>;
}

function ErrorNote({ msg }: { msg: string }) {
  if (!msg) return null;
  return <p role="alert" className="neu-shake flex items-start gap-2 rounded-xl px-3 py-2.5 text-[13px] leading-snug text-red-600 dark:text-red-300"><TriangleAlert className="mt-px h-4 w-4 shrink-0" />{msg}</p>;
}

function Badge({ children }: { children: ReactNode }) {
  return <div className="neu-raised-sm mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full text-[var(--neu-acc)]">{children}</div>;
}

function Heading({ title, sub }: { title: string; sub: string }) {
  return <div className="mb-6 text-center"><h1 className="text-[26px] font-bold tracking-[-.02em] text-[var(--neu-ink)]">{title}</h1><p className="mt-1 text-[13px] text-[var(--neu-mut)]">{sub}</p></div>;
}

function Switcher({ text, label, onClick, icon }: { text: string; label: string; onClick: () => void; icon: ReactNode }) {
  return (
    <div className="mt-auto flex items-center justify-center gap-3 pt-6 text-[12.5px] text-[var(--neu-mut)]">
      <span>{text}</span>
      <button type="button" onClick={onClick} aria-label={label} title={label} data-testid={label === 'Create an account' ? 'to-signup' : 'to-login'} className="neu-btn flex h-10 w-10 items-center justify-center rounded-full text-[var(--neu-acc)]">{icon}</button>
    </div>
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
    <div className="flip-face neu-raised flex flex-col rounded-[28px] p-7 sm:p-9" aria-hidden={!active} {...(!active ? { inert: true } : {})}>
      <Badge><Lock className="h-6 w-6" /></Badge>
      <Heading title={mode === 'reset' ? 'Reset password' : 'Welcome back'} sub={mode === 'reset' ? 'We’ll email you a secure reset link.' : 'Sign in to continue building'} />
      <form onSubmit={submit} className="space-y-4" aria-label={mode === 'reset' ? 'Reset password' : 'Sign in'}>
        <Field id="l-email" label="Email address" type="email" autoComplete="email" required value={email} onChange={setEmail} />
        {mode === 'login' && <Field id="l-pw" label="Password" type="password" autoComplete="current-password" required value={password} onChange={setPassword} />}
        {mode === 'login' && <div className="-mt-1 flex justify-end"><button type="button" onClick={() => { setMode('reset'); setErr(''); }} className="text-[12.5px] font-medium text-[var(--neu-acc)] hover:underline">Forgot password?</button></div>}
        <ErrorNote msg={err} />
        <SubmitBtn busy={busy}>{mode === 'reset' ? 'Send reset link' : 'Sign in'}</SubmitBtn>
        {mode === 'reset' && <button type="button" onClick={() => { setMode('login'); setErr(''); }} className="w-full text-center text-[13px] text-[var(--neu-mut)] hover:underline">Back to sign in</button>}
      </form>
      <Switcher text="Don’t have an account?" label="Create an account" onClick={flip} icon={<Plus className="h-4 w-4" />} />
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
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const wasGuest = !!useSession.getState().user?.isGuest; set(await repo.signUp(email, password, name)); toast.success(wasGuest ? 'Welcome! Your project is saved to your account.' : 'Welcome to EWD! Let’s build your first site.'); after(); }
    catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="flip-face back neu-raised flex flex-col rounded-[28px] p-7 sm:p-9" aria-hidden={!active} {...(!active ? { inert: true } : {})}>
      <Badge><UserRound className="h-6 w-6" /></Badge>
      <Heading title="Create account" sub="Free forever · no card needed" />
      <form onSubmit={submit} className="space-y-4" aria-label="Create account">
        <Field id="name" label="Full name" autoComplete="name" required value={name} onChange={setName} />
        <Field id="email" label="Email address" type="email" autoComplete="email" required value={email} onChange={setEmail} />
        <Field id="pw" label="Password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={setPassword} hint="At least 8 characters" />
        <ErrorNote msg={err} />
        <SubmitBtn busy={busy}>Create free account</SubmitBtn>
        <p className="text-center text-[11.5px] leading-relaxed text-[var(--neu-mut)]">By continuing you agree to the <Link href="/terms" className="underline underline-offset-2 hover:text-[var(--neu-ink)]">Terms</Link> and <Link href="/privacy" className="underline underline-offset-2 hover:text-[var(--neu-ink)]">Privacy Policy</Link>.</p>
      </form>
      <Switcher text="Already have an account?" label="Back to sign in" onClick={flip} icon={<ArrowLeft className="h-4 w-4" />} />
    </div>
  );
}

function DemoButton() {
  const set = useSession((s) => s.set);
  const after = useAfterAuth();
  const [busy, setBusy] = useState(false);
  if (!repo.signInDemo) return null;
  return (
    <div className="mt-7 text-center">
      <button type="button" disabled={busy} onClick={async () => { setBusy(true); try { set(await repo.signInDemo!()); after(); } finally { setBusy(false); } }} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--neu-mut)] transition hover:text-[var(--neu-ink)]">
        Explore the demo account <ArrowRight className="h-3.5 w-3.5" />
      </button>
      <p className="mt-1 text-[11.5px] text-[var(--neu-mut)] opacity-80">Pre-loaded with 3 sites, analytics and form submissions.</p>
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
  const login = <LoginFace key="login" active={face === 'login'} flip={flip('signup')} />;
  const signup = <SignupFace key="signup" active={face === 'signup'} flip={flip('login')} />;
  return (
    <div className="neu neu-surface relative flex min-h-screen flex-col overflow-hidden px-4 py-6 text-[var(--neu-ink)] sm:px-8">
      {/* soft floating forms, purely decorative */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="neu-raised neu-float absolute -left-24 top-[8%] h-72 w-72 rounded-full sm:left-[6%] sm:h-80 sm:w-80" />
        <div className="neu-inset absolute right-[8%] top-[14%] hidden h-24 w-24 rounded-full sm:block" />
        <div className="neu-raised neu-float absolute -bottom-20 right-[-3rem] h-64 w-64 rounded-full sm:right-[12%]" style={{ animationDelay: '-4s' }} />
        <div className="neu-raised-sm neu-float absolute bottom-[18%] left-[10%] hidden h-14 w-14 rounded-full sm:block" style={{ animationDelay: '-2s' }} />
      </div>
      <header className="relative z-10"><Link href="/" className="inline-flex text-[var(--neu-ink)]"><Logo /></Link></header>
      <main className="relative z-10 mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-8">
        {user?.isGuest && <p className="neu-inset mb-5 rounded-xl px-4 py-3 text-center text-[12.5px] text-[var(--neu-mut)]">Your guest project will be moved into this account automatically — nothing is lost.</p>}
        <div className="flip-scene">
          <div className="flip-card" data-face={face} data-testid="auth-card">
            {face === 'login' ? <>{login}{signup}</> : <>{signup}{login}</>}
          </div>
        </div>
        <DemoButton />
      </main>
    </div>
  );
}

export function LoginScreen() { return <AuthScreen initial="login" />; }
export function SignupScreen() { return <AuthScreen initial="signup" />; }
