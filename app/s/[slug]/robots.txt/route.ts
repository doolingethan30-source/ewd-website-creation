import { robotsTxt } from '@/core/seo';
import { getPublished } from '@/server/published';

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const host = req.headers.get('host') ?? '';
  const site = await getPublished(slug).catch(() => null);
  return new Response(robotsTxt(site ?? null, host), { headers: { 'content-type': 'text/plain', 'cache-control': 'public, max-age=3600' } });
}
