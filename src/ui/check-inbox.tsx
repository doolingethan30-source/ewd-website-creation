'use client';
import { MailCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { repo } from '@/data';
import { toast } from './kit';

/** Shown after sign-up when the account needs its email confirmed. A good outcome, so it is calm, not an error. */
export function CheckInbox({ email, keepsProject, onBack }: { email: string; keepsProject?: boolean; onBack: () => void }) {
  const [wait, setWait] = useState(45);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);
  const resend = async () => {
    if (!repo.resendConfirmation) return;
    setBusy(true);
    try { await repo.resendConfirmation(email); toast.success('Sent again. It can take a minute to arrive.'); setWait(60); }
    catch (x: any) { toast.error(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-col items-center text-center" data-testid="check-inbox" role="status">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100"><MailCheck className="h-6 w-6" strokeWidth={1.8} aria-hidden /></span>
      <h2 className="mt-5 text-[22px] font-semibold tracking-[-.02em] text-ink">Check your inbox</h2>
      <p className="mt-2 max-w-sm text-[14.5px] leading-relaxed text-ink-muted">
        We sent a confirmation link to <span className="font-medium text-ink">{email}</span>. Tap it to finish creating your account{keepsProject ? ', and your website moves across automatically' : ''}.
      </p>
      <p className="mt-4 w-full rounded-xl bg-salt-50 px-4 py-3 text-[13px] leading-snug text-ink-soft ring-1 ring-line">
        Not there after a minute? Look in <b className="font-medium">Spam</b> or <b className="font-medium">Promotions</b>, and mark it “Not spam” so future emails arrive.
      </p>
      {repo.resendConfirmation && (
        <button type="button" onClick={resend} disabled={wait > 0 || busy} className="mt-5 text-[14px] font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink disabled:cursor-default disabled:text-ink-faint disabled:no-underline">
          {busy ? 'Sending…' : wait > 0 ? `Resend email in ${wait}s` : 'Resend email'}
        </button>
      )}
      <button type="button" onClick={onBack} className="mt-3 text-[13px] text-ink-muted hover:underline">Use a different email</button>
    </div>
  );
}
