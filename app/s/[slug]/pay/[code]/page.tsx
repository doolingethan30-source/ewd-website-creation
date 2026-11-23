import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PayPageScreen } from '@/screens/pay-page';
import { getPublished } from '@/server/published';

type Props = { params: Promise<{ slug: string; code: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await getPublished(slug);
  return { title: { absolute: site ? `Payment request | ${site.name}` : 'Payment request' }, robots: { index: false, follow: false } };
}

/** Pay link page on the business's own website: {site}/pay/{code}. */
export default async function PayLinkPage({ params, searchParams }: Props) {
  const { slug, code } = await params;
  const sp = await searchParams;
  const site = await getPublished(slug);
  if (site === null) notFound();
  const initial = site ? { id: site.id, theme: { primary: site.theme.primary, headingFont: site.theme.headingFont, bodyFont: site.theme.bodyFont } } : undefined;
  return <PayPageScreen slug={slug} code={code} initial={initial} returned={sp.return === '1'} />;
}
