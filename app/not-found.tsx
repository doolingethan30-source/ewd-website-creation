import Link from 'next/link';

export const metadata = { title: 'Page not found' };

/** 404 for the EWD app. Customer sites have their own, unbranded one (app/s/[slug]/not-found.tsx). */
export default function NotFound() {
  return (
    <main className="lg-ambient flex min-h-screen flex-col items-center justify-center px-6 text-center text-ink">
      <div className="t-num text-[13px] font-semibold uppercase tracking-[.18em] text-ink-faint">Error 404</div>
      <h1 className="mt-4 max-w-xl text-[40px] font-semibold leading-[1.05] tracking-[-.035em] sm:text-[56px]">This page doesn’t exist.</h1>
      <p className="mt-4 max-w-md text-[16px] leading-relaxed text-ink-muted">The link may be old or mistyped. You can still build a complete website in about a minute.</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/new" className="lg-btn-primary rounded-full px-6 py-3 text-[15px] font-semibold text-white">Start building for free</Link>
        <Link href="/" className="lg-btn-secondary rounded-full px-6 py-3 text-[15px] font-semibold text-ink">Go to the home page</Link>
      </div>
      <nav className="mt-10 flex flex-wrap justify-center gap-5 text-[14px] text-ink-muted">
        <Link href="/templates" className="hover:text-ink">Templates</Link>
        <Link href="/pricing" className="hover:text-ink">Pricing</Link>
        <Link href="/help" className="hover:text-ink">Help</Link>
        <Link href="/login" className="hover:text-ink">Sign in</Link>
      </nav>
    </main>
  );
}
