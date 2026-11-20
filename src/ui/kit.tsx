'use client';
import clsx from 'clsx';
import { Loader2, X } from 'lucide-react';
import { forwardRef, useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { create } from 'zustand';

export const cn = clsx;

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'navy' | 'outline';
type Size = 'xs' | 'sm' | 'md' | 'lg';

/**
 * Buttons. `primary` is Denim ink (the workhorse). `accent` is Kumquat and is reserved for the single most
 * important action on a screen (generate, publish, start building). No glows; depth comes from a 1px inner edge.
 */
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-denim-900 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.08),0_1px_2px_rgba(11,23,38,.2)] hover:bg-denim-800 dark:bg-salt dark:text-denim-950 dark:hover:bg-white',
  navy: 'bg-denim-900 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.08),0_1px_2px_rgba(11,23,38,.2)] hover:bg-denim-800 dark:bg-salt dark:text-denim-950 dark:hover:bg-white',
  accent: 'bg-kumquat text-stealth shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_1px_2px_rgba(185,87,12,.35)] hover:bg-kumquat-600',
  secondary: 'bg-white text-ink border border-line shadow-[0_1px_2px_rgba(11,23,38,.04)] hover:border-line-strong hover:bg-salt-50 dark:bg-white/[.04] dark:text-salt dark:border-line-dark dark:hover:bg-white/[.07] dark:hover:border-line-dark-strong',
  outline: 'border border-current/25 hover:bg-black/[.04] dark:hover:bg-white/[.06]',
  ghost: 'text-ink-soft hover:bg-denim-900/[.05] hover:text-ink dark:text-denim-100 dark:hover:bg-white/[.06] dark:hover:text-white',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-[inset_0_1px_0_rgba(255,255,255,.12)]',
};
const SIZES: Record<Size, string> = {
  xs: 'h-7 px-2.5 text-xs gap-1.5 rounded-md',
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg',
  md: 'h-9 px-3.5 text-[13.5px] gap-2 rounded-lg',
  lg: 'h-11 px-5 text-[15px] gap-2 rounded-lg',
};

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean; icon?: ReactNode }>(
  ({ variant = 'primary', size = 'md', loading, icon, className, children, disabled, ...rest }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn('inline-flex select-none items-center justify-center font-medium tracking-[-.005em] whitespace-nowrap transition-[background-color,border-color,color,box-shadow,opacity] duration-150 disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-denim-500/25 dark:focus-visible:ring-salt/25', VARIANTS[variant], SIZES[size], className)}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';

export const IconButton = ({ label, active, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) => (
  <button
    aria-label={label}
    title={label}
    className={cn('inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-denim-900/[.06] hover:text-ink disabled:opacity-30 disabled:pointer-events-none dark:text-denim-200 dark:hover:bg-white/[.07] dark:hover:text-white', active && 'bg-denim-900/[.07] text-ink dark:bg-white/[.09] dark:text-white', className)}
    {...rest}
  >
    {children}
  </button>
);

const fieldBase = 'w-full rounded-lg border border-line bg-white px-3 text-[13.5px] text-ink shadow-[0_1px_2px_rgba(11,23,38,.03)] placeholder:text-ink-faint transition-[border-color,box-shadow] hover:border-line-strong focus:border-denim-400 focus:outline-none focus:ring-[3px] focus:ring-denim-500/[.12] disabled:bg-salt-50 disabled:text-ink-muted dark:border-line-dark dark:bg-white/[.03] dark:text-salt dark:placeholder:text-denim-300/50 dark:hover:border-line-dark-strong dark:focus:border-denim-300 dark:focus:ring-salt/10';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => <input ref={ref} className={cn(fieldBase, 'h-9', className)} {...p} />);
Input.displayName = 'Input';
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => <textarea ref={ref} className={cn(fieldBase, 'py-2 leading-relaxed', className)} {...p} />);
Textarea.displayName = 'Textarea';
const chevron = "bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238A97AA' stroke-width='2.2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")] bg-[length:12px] bg-[right_10px_center] bg-no-repeat";
export const Select = ({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select className={cn(fieldBase, chevron, 'h-9 appearance-none pr-8', className)} {...p}>{children}</select>;

export function Label({ children, hint, htmlFor }: { children: ReactNode; hint?: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px] font-medium text-ink-soft dark:text-denim-100">
      <span>{children}</span>
      {hint && <span className="text-xs font-normal text-ink-faint dark:text-denim-300">{hint}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn('relative inline-flex h-[18px] w-8 shrink-0 items-center rounded-full transition-colors', checked ? 'bg-denim-900 dark:bg-kumquat' : 'bg-salt-300 dark:bg-white/15')}>
      <span className={cn('inline-block h-3.5 w-3.5 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.25)] transition-transform', checked ? 'translate-x-[16px]' : 'translate-x-0.5')} />
    </button>
  );
}

export function Badge({ children, tone = 'neutral', className, dot }: { children: ReactNode; tone?: 'neutral' | 'success' | 'warning' | 'accent' | 'navy' | 'danger'; className?: string; dot?: boolean }) {
  const tones = {
    neutral: 'bg-denim-900/[.05] text-ink-soft ring-denim-900/[.06] dark:bg-white/[.07] dark:text-denim-100 dark:ring-white/[.06]',
    success: 'bg-emerald-600/[.08] text-emerald-800 ring-emerald-700/15 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20',
    warning: 'bg-amber-500/10 text-amber-800 ring-amber-600/15 dark:bg-amber-400/10 dark:text-amber-200 dark:ring-amber-400/20',
    accent: 'bg-kumquat/10 text-kumquat-700 ring-kumquat/20 dark:bg-kumquat/12 dark:text-kumquat-400 dark:ring-kumquat/25',
    navy: 'bg-denim-900 text-white ring-transparent dark:bg-salt dark:text-denim-950',
    danger: 'bg-red-600/[.08] text-red-700 ring-red-600/15 dark:bg-red-400/10 dark:text-red-300 dark:ring-red-400/20',
  };
  const dots = { neutral: 'bg-ink-faint', success: 'bg-emerald-500', warning: 'bg-amber-500', accent: 'bg-kumquat', navy: 'bg-kumquat', danger: 'bg-red-500' };
  return <span className={cn('inline-flex h-5 items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 text-[11px] font-medium ring-1 ring-inset', tones[tone], className)}>{dot && <span className={cn('h-1.5 w-1.5 rounded-full', dots[tone])} />}{children}</span>;
}

export function Card({ children, className, ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl border border-line bg-white shadow-card dark:border-line-dark dark:bg-denim-900', className)} {...rest}>{children}</div>;
}

/** Page header used across the product: title, optional description, actions on the right. */
export function PageHeader({ title, description, actions, eyebrow, className }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-8 flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        {eyebrow && <div className="t-eyebrow mb-2 text-ink-faint dark:text-denim-300">{eyebrow}</div>}
        <h1 className="t-title text-ink dark:text-white">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[14px] text-ink-muted dark:text-denim-300">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Small uppercase label that introduces a group of controls or content. */
export function SectionLabel({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return <div className={cn('mb-3 flex items-center justify-between gap-2', className)}><span className="t-label dark:text-denim-300">{children}</span>{action}</div>;
}

/** Segmented control (exclusive options). */
export function Segmented<T extends string>({ value, onChange, options, size = 'md', className, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; icon?: ReactNode; title?: string }[]; size?: 'sm' | 'md'; className?: string; label?: string }) {
  return (
    <div role="group" aria-label={label} className={cn('inline-flex items-center gap-0.5 rounded-lg bg-denim-900/[.05] p-0.5 dark:bg-white/[.06]', className)}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} aria-pressed={value === o.value} aria-label={o.title} title={o.title} className={cn('inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors', size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-[13px]', value === o.value ? 'bg-white text-ink shadow-[0_1px_2px_rgba(11,23,38,.1),0_0_0_1px_rgba(11,23,38,.04)] dark:bg-white/[.12] dark:text-white dark:shadow-none' : 'text-ink-muted hover:text-ink dark:text-denim-300 dark:hover:text-white')}>
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-line bg-salt-50 px-1 font-mono text-[10.5px] text-ink-muted dark:border-line-dark dark:bg-white/5 dark:text-denim-200">{children}</kbd>;
}

export function Modal({ open, onClose, title, description, children, footer, wide }: { open: boolean; onClose: () => void; title: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    ref.current?.querySelector<HTMLElement>('input,textarea,button')?.focus();
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-denim-950/45 animate-fade-up" style={{ animationDuration: '.18s' }} onClick={onClose} />
      <div ref={ref} className={cn('relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-pop animate-scale-in dark:bg-denim-900 dark:text-salt dark:ring-1 dark:ring-white/10', wide ? 'max-w-4xl' : 'max-w-lg')}>
        <div className="flex items-start justify-between gap-4 px-6 pb-4 pt-5">
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-.015em] text-ink dark:text-white">{title}</h2>
            {description && <p className="mt-1 text-[13.5px] text-ink-muted dark:text-denim-300">{description}</p>}
          </div>
          <IconButton label="Close" onClick={onClose} className="-mr-2 -mt-1"><X className="h-4 w-4" /></IconButton>
        </div>
        <div className="overflow-y-auto px-6 pb-6">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line bg-salt-50/70 px-6 py-3 dark:border-line-dark dark:bg-white/[.02]">{footer}</div>}
      </div>
    </div>
  );
}

// ---------- Toasts ----------
interface Toast { id: number; message: ReactNode; tone: 'default' | 'success' | 'error' }
const useToasts = create<{ items: Toast[]; push: (t: Omit<Toast, 'id'>) => void; drop: (id: number) => void }>((set) => ({
  items: [],
  push: (t) => {
    const id = Date.now() + Math.random();
    set((s) => ({ items: [...s.items, { ...t, id }] }));
    setTimeout(() => set((s) => ({ items: s.items.filter((x) => x.id !== id) })), 4200);
  },
  drop: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
}));

export const toast = Object.assign((message: ReactNode) => useToasts.getState().push({ message, tone: 'default' }), {
  success: (message: ReactNode) => useToasts.getState().push({ message, tone: 'success' }),
  error: (message: ReactNode) => useToasts.getState().push({ message, tone: 'error' }),
});

export function Toaster() {
  const { items, drop } = useToasts();
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-[200] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} onClick={() => drop(t.id)} className="pointer-events-auto flex items-start gap-2.5 rounded-xl bg-denim-950 px-4 py-3 text-[13.5px] text-white shadow-pop ring-1 ring-white/10 animate-fade-up dark:bg-denim-800">
          <span className={cn('mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full', t.tone === 'error' ? 'bg-red-400' : t.tone === 'success' ? 'bg-emerald-400' : 'bg-kumquat')} />
          <div className="leading-snug">{t.message}</div>
        </div>
      ))}
    </div>
  );
}

// ---------- Confirm dialog (replaces window.confirm, which sandboxed previews block) ----------
const useConfirm = create<{ req: null | { title: string; body?: string; confirmLabel?: string; danger?: boolean; resolve: (v: boolean) => void } }>(() => ({ req: null }));
export function confirmDialog(opts: { title: string; body?: string; confirmLabel?: string; danger?: boolean }) {
  return new Promise<boolean>((resolve) => useConfirm.setState({ req: { ...opts, resolve } }));
}
export function ConfirmHost() {
  const req = useConfirm((s) => s.req);
  const close = (v: boolean) => { req?.resolve(v); useConfirm.setState({ req: null }); };
  return (
    <Modal open={!!req} onClose={() => close(false)} title={req?.title} footer={<><Button variant="secondary" onClick={() => close(false)}>Cancel</Button><Button variant={req?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{req?.confirmLabel ?? 'Confirm'}</Button></>}>
      <p className="text-sm text-ink-soft dark:text-denim-100">{req?.body}</p>
    </Modal>
  );
}

const usePrompt = create<{ req: null | { title: string; label: string; initial: string; confirmLabel?: string; resolve: (v: string | null) => void } }>(() => ({ req: null }));
export function promptDialog(opts: { title: string; label: string; initial?: string; confirmLabel?: string }) {
  return new Promise<string | null>((resolve) => usePrompt.setState({ req: { initial: '', ...opts, resolve } }));
}
export function PromptHost() {
  const req = usePrompt((s) => s.req);
  const [v, setV] = useState('');
  useEffect(() => { setV(req?.initial ?? ''); }, [req]);
  const close = (val: string | null) => { req?.resolve(val); usePrompt.setState({ req: null }); };
  return (
    <Modal open={!!req} onClose={() => close(null)} title={req?.title} footer={<><Button variant="secondary" onClick={() => close(null)}>Cancel</Button><Button onClick={() => close(v.trim() || null)}>{req?.confirmLabel ?? 'Save'}</Button></>}>
      <form onSubmit={(e) => { e.preventDefault(); close(v.trim() || null); }}>
        <Label>{req?.label}</Label>
        <Input value={v} onChange={(e) => setV(e.target.value)} autoFocus />
      </form>
    </Modal>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-ink-faint dark:text-denim-300', className)} />;
}

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-strong bg-white/40 px-6 py-14 text-center dark:border-line-dark-strong dark:bg-white/[.02]">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink-soft shadow-card dark:border-line-dark dark:bg-white/5 dark:text-denim-100 [&_svg]:h-[18px] [&_svg]:w-[18px]">{icon}</div>
      <h3 className="t-heading text-ink dark:text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-[13.5px] text-ink-muted dark:text-denim-300">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export const fmtDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const timeAgo = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return fmtDate(iso);
};
