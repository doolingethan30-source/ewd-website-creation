import { handler, json } from '@/server/http';
import { requireUser } from '@/server/supabase';
import { claimWelcome, welcomeState } from '@/server/welcome';

export const runtime = 'nodejs';

/** Welcome offer state for the signed-in account (drives the countdown). */
export const GET = handler(async () => {
  const { user } = await requireUser();
  return json(await welcomeState(user.id, { isAnonymous: !!user.is_anonymous }));
});

/** Claim the welcome offer. */
export const POST = handler(async (req: Request) => {
  const { user } = await requireUser();
  if (user.is_anonymous) return json(await welcomeState(user.id, { isAnonymous: true }));
  return json(await claimWelcome(req, user.id));
});
