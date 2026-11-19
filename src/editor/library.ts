/** Professional section designs — pre-styled blocks that stay fully editable. */
import { createBlock, uid } from '@/core/blocks';
import { art } from '@/core/images';
import type { Block, BlockType } from '@/core/types';

export interface LibraryItem { id: string; name: string; group: string; type: BlockType; build: () => Block; preview: string }

const b = (type: BlockType, props: Record<string, any>, style: Partial<Block['style']>): Block => {
  const x = createBlock(type, props);
  return { ...x, style: { ...x.style, ...style } };
};

export const LIBRARY: LibraryItem[] = [
  { id: 'hero-cinematic', group: 'Hero sections', name: 'Cinematic cover', type: 'hero', preview: 'linear-gradient(160deg,#2a3b4f,#0b1220)', build: () => b('hero', { layout: 'cover', eyebrow: 'Welcome', title: 'Make an entrance worth remembering', subtitle: 'Full-bleed imagery, bold type and a clear next step.', image: art(uid(), 'interior', 'sand') }, { fullHeight: true, align: 'center', animation: 'fade' }) },
  { id: 'hero-wave', group: 'Hero sections', name: '3D flow wave', type: 'hero', preview: 'radial-gradient(circle at 70% 90%,#F7882F,#140f2d 60%)', build: () => b('hero', { layout: 'wave', eyebrow: 'New', title: 'Motion that sets the mood', subtitle: 'An animated 3D wave in your brand colours.' }, { fullHeight: true, align: 'center', animation: 'fade' }) },
  { id: 'hero-video', group: 'Hero sections', name: 'Video background', type: 'hero', preview: 'linear-gradient(135deg,#111,#3b3b3b)', build: () => b('hero', { layout: 'video', eyebrow: 'Watch', title: 'Let the story play', subtitle: 'Add any MP4, YouTube or Vimeo link in the inspector.', image: art(uid(), 'scene') }, { fullHeight: true, align: 'center', animation: 'fade' }) },
  { id: 'hero-editorial', group: 'Hero sections', name: 'Editorial', type: 'hero', preview: 'linear-gradient(#f5f2ec,#f5f2ec)', build: () => b('hero', { layout: 'editorial', eyebrow: 'Issue 01', title: 'Big ideas, beautifully told', subtitle: 'Magazine-style hierarchy with an oversized headline.', image: art(uid(), 'abstract') }, { paddingY: 'xl', align: 'left', animation: 'fade-up' }) },
  { id: 'hero-minimal', group: 'Hero sections', name: 'Minimal type', type: 'hero', preview: 'linear-gradient(#fff,#fff)', build: () => b('hero', { layout: 'minimal', eyebrow: 'Studio', title: 'Less, but better.', subtitle: 'Typography does the talking.', image: '' }, { paddingY: 'xl', align: 'center', animation: 'blur' }) },
  { id: 'feat-bento', group: 'Content', name: 'Bento grid', type: 'bento', preview: 'linear-gradient(90deg,#eae5db 50%,#dcd5c7 50%)', build: () => createBlock('bento') },
  { id: 'feat-numbered', group: 'Content', name: 'Numbered process', type: 'features', preview: 'repeating-linear-gradient(#fff 0 22px,#eae5db 22px 24px)', build: () => b('features', { variant: 'numbered', eyebrow: 'Process', title: 'How it works', subtitle: 'Three simple steps from first call to finished result.' }, { animation: 'fade-up', background: 'default' }) },
  { id: 'feat-dark', group: 'Content', name: 'Dark feature cards', type: 'features', preview: 'linear-gradient(#0b1726,#1e3a5f)', build: () => b('features', { variant: 'cards' }, { background: 'dark', animation: 'zoom', stagger: true }) },
  { id: 'marquee', group: 'Content', name: 'Marquee ribbon', type: 'marquee', preview: 'linear-gradient(#1e3a5f,#1e3a5f)', build: () => createBlock('marquee') },
  { id: 'gal-masonry', group: 'Galleries', name: 'Masonry gallery', type: 'gallery', preview: 'linear-gradient(90deg,#c9a27e 33%,#8c5e3c 33% 66%,#ead9c2 66%)', build: () => b('gallery', { variant: 'masonry', title: 'Gallery' }, { animation: 'fade-up' }) },
  { id: 'gal-carousel', group: 'Galleries', name: 'Carousel', type: 'gallery', preview: 'linear-gradient(90deg,#2d6a8f 40%,#7fb7be 40%)', build: () => b('gallery', { variant: 'carousel', title: 'Highlights' }, { animation: 'slide-left' }) },
  { id: 'test-spot', group: 'Testimonials', name: 'Spotlight quote', type: 'testimonials', preview: 'linear-gradient(#f5f2ec,#f5f2ec)', build: () => b('testimonials', { variant: 'spotlight', title: '' }, { background: 'muted', align: 'center', animation: 'fade' }) },
  { id: 'test-marquee', group: 'Testimonials', name: 'Scrolling reviews', type: 'testimonials', preview: 'linear-gradient(90deg,#fff,#eae5db)', build: () => b('testimonials', { variant: 'marquee', title: 'Loved by customers' }, { align: 'center' }) },
  { id: 'price-dark', group: 'Pricing', name: 'Pricing on dark', type: 'pricing', preview: 'linear-gradient(#070f1a,#172e4b)', build: () => b('pricing', {}, { background: 'dark', animation: 'fade-up', stagger: true }) },
  { id: 'cta-image', group: 'Conversion', name: 'CTA over image', type: 'cta', preview: 'linear-gradient(160deg,#3b2a20,#0b1220)', build: () => b('cta', {}, { background: 'default', bgImage: art(uid(), 'scene', 'warm'), overlay: 0.55, paddingY: 'xl', align: 'center', animation: 'zoom' }) },
  { id: 'countdown', group: 'Conversion', name: 'Launch countdown', type: 'countdown', preview: 'linear-gradient(#0b1726,#0b1726)', build: () => createBlock('countdown') },
  { id: 'newsletter', group: 'Conversion', name: 'Newsletter signup', type: 'newsletter', preview: 'linear-gradient(#f5f2ec,#eae5db)', build: () => createBlock('newsletter') },
  { id: 'booking', group: 'Business', name: 'Booking widget', type: 'booking', preview: 'linear-gradient(90deg,#fff 40%,#f5f2ec 40%)', build: () => createBlock('booking') },
  { id: 'events', group: 'Business', name: 'Events & tickets', type: 'events', preview: 'linear-gradient(90deg,#1e3a5f 18%,#fff 18%)', build: () => createBlock('events') },
  { id: 'listings', group: 'Business', name: 'Listings with filters', type: 'collection', preview: 'linear-gradient(90deg,#dcd5c7 31%,#fff 31% 34%,#dcd5c7 34% 65%,#fff 65% 68%,#dcd5c7 68%)', build: () => createBlock('collection') },
  { id: 'shop-grid', group: 'Business', name: 'Shop with categories', type: 'products', preview: 'linear-gradient(90deg,#f5f2ec 31%,#fff 31% 34%,#f5f2ec 34%)', build: () => b('products', { title: 'Shop the collection', showFilters: true }, { animation: 'fade-up', stagger: true }) },
  { id: 'courses', group: 'Business', name: 'Online courses', type: 'courses', preview: 'linear-gradient(#fff,#f5f2ec)', build: () => createBlock('courses') },
];
