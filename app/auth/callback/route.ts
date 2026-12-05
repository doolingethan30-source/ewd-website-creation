import { NextResponse } from 'next/server';
import { userClient } from '@/server/supabase';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const next = url.searchParams.get('next') || '/dashboard';
  if (code) {
    const sb = await userClient();
    await sb.auth.exchangeCodeForSession(code);
  }
  // Only same-site paths: "//evil.com" or "/\evil.com" would otherwise send people to another website.
  const safe = /^\/(?![/\\])/.test(next) ? next : '/dashboard';
  return NextResponse.redirect(new URL(safe, url.origin));
}
