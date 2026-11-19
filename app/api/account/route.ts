import { handler, json } from '@/server/http';
import { requireUser, serviceClient } from '@/server/supabase';

export const runtime = 'nodejs';

export const DELETE = handler(async () => {
  const { user } = await requireUser();
  const admin = serviceClient();
  const { data: files } = await admin.from('media').select('path').eq('owner_id', user.id);
  if (files?.length) await admin.storage.from('media').remove(files.map((f) => f.path));
  await admin.auth.admin.deleteUser(user.id); // cascades to all owned rows
  return json({ ok: true });
});
