import { builtinTemplate } from '@/core/templates';
import { TemplatesScreen } from '@/screens/templates';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = builtinTemplate(id);
  return { title: t ? `${t.name} — ${t.tagline} template` : 'Template preview', description: t?.description };
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <TemplatesScreen templateId={id} />; }
