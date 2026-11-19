import { z } from 'zod';
import { builtinTemplate, TEMPLATE_CATEGORIES, type TemplateDef } from '@/core/templates';
import { validateTemplate } from '@/core/templates/validate';
import { HttpError, handler, json } from '@/server/http';
import { requireUser, serviceClient } from '@/server/supabase';

export const runtime = 'nodejs';

/** Template management is restricted to administrators (profiles.is_admin). */
async function requireAdmin() {
  const { user } = await requireUser();
  const { data } = await serviceClient().from('profiles').select('is_admin').eq('id', user.id).single();
  if (!data?.is_admin) throw new HttpError(403, 'Only administrators can manage templates.');
  return user;
}

const TemplateSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{2,48}$/), name: z.string().min(1).max(80), category: z.enum(TEMPLATE_CATEGORIES),
  status: z.enum(['published', 'draft']), pages: z.array(z.any()).min(1), theme: z.record(z.string(), z.any()), palette: z.array(z.string()).length(5),
}).passthrough();

export const POST = handler(async (req: Request) => {
  const user = await requireAdmin();
  const body = z.object({ template: TemplateSchema }).parse(await req.json());
  const t = body.template as unknown as TemplateDef;
  if (JSON.stringify(t).length > 2_000_000) throw new HttpError(413, 'Template is too large (max 2 MB).');
  const errors = validateTemplate(t).filter((i) => i.level === 'error');
  if (t.status === 'published' && errors.length) throw new HttpError(400, `Fix before publishing: ${errors[0].message}`);
  const admin = serviceClient();
  const { data: prev } = await admin.from('templates').select('data').eq('id', t.id).maybeSingle();
  const data: TemplateDef = { ...t, source: builtinTemplate(t.id) ? 'builtin' : 'custom', version: ((prev?.data as TemplateDef | null)?.version ?? t.version ?? 0) + 1, addedAt: t.addedAt || new Date().toISOString() };
  const { error } = await admin.from('templates').upsert({ id: t.id, data, hidden: false, updated_by: user.id, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
  return json({ template: data });
});

export const DELETE = handler(async (req: Request) => {
  const user = await requireAdmin();
  const { id } = z.object({ id: z.string() }).parse(await req.json());
  const admin = serviceClient();
  if (builtinTemplate(id)) await admin.from('templates').upsert({ id, hidden: true, updated_by: user.id, updated_at: new Date().toISOString() });
  else await admin.from('templates').delete().eq('id', id);
  return json({ ok: true });
});

export const PATCH = handler(async (req: Request) => {
  const user = await requireAdmin();
  const { id } = z.object({ id: z.string(), restore: z.literal(true) }).parse(await req.json());
  const patch = builtinTemplate(id) ? { hidden: false, data: null } : { hidden: false };
  await serviceClient().from('templates').update({ ...patch, updated_by: user.id, updated_at: new Date().toISOString() }).eq('id', id);
  return json({ ok: true });
});
