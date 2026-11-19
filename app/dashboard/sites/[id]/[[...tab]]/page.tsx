import { BusinessHubScreen } from '@/screens/biz/Hub';
export const metadata = { title: 'Business hub' };
export default async function Page({ params }: { params: Promise<{ id: string; tab?: string[] }> }) { const { id, tab } = await params; return <BusinessHubScreen siteId={id} tab={tab?.[0] ?? 'overview'} />; }
