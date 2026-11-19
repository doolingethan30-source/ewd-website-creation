import NewSiteScreen from '@/screens/new-site';
export default async function Page({ params }: { params: Promise<{ template: string }> }) { const { template } = await params; return <NewSiteScreen templateId={template} />; }
