/** Configure industry business tools on a freshly generated site (bookings, events, listings, courses, menus). */
import { createBlock, uid } from '../blocks';
import { art } from '../images';
import type { Preset } from '../presets';
import type { Block, Page, Site } from '../types';
import { biz, defaultBusiness, withBiz } from './defaults';
import type { BookingService, ContentCollection, Course, SiteEvent } from './types';

const has = (t: string, words: string[]) => words.some((w) => new RegExp(`\\b${w}`, 'i').test(t));

function addPage(site: Site, title: string, path: string, middle: Block[], access?: 'members'): Site {
  if (site.pages.some((p) => p.path === path)) {
    return { ...site, pages: site.pages.map((p) => (p.path === path ? { ...p, blocks: [...p.blocks.slice(0, -1), ...middle, p.blocks[p.blocks.length - 1]] } : p)) };
  }
  const home = site.pages[0];
  const nav = home.blocks.find((b) => b.type === 'navbar');
  const foot = home.blocks.find((b) => b.type === 'footer');
  const hero = createBlock('hero', { eyebrow: site.name, title, subtitle: '', layout: 'minimal', primaryLabel: '', secondaryLabel: '' });
  hero.style = { ...hero.style, paddingY: 'lg', background: 'muted', align: 'center' };
  const page: Page = { id: uid('p'), title, path, access, seo: { title: `${title} | ${site.name}`, description: `${title} — ${site.name}` }, blocks: [nav ? { ...nav, id: uid() } : createBlock('navbar'), hero, ...middle, foot ? { ...foot, id: uid() } : createBlock('footer')] };
  const pages = [...site.pages, page].map((p) => ({ ...p, blocks: p.blocks.map((b) => (b.type === 'navbar' && !(b.props.links ?? []).some((l: any) => l.href === path) ? { ...b, props: { ...b.props, links: [...(b.props.links ?? []), { id: uid('i'), label: title, href: path }] } } : b)) }));
  return { ...site, pages };
}

const svc = (p: Partial<BookingService> & Pick<BookingService, 'name' | 'kind'>): BookingService => ({ id: uid('svc'), description: '', duration: 60, price: 0, deposit: 0, capacity: 1, staffIds: [], schedule: [], bufferMinutes: 0, active: true, ...p });

export function setupBusiness(site: Site, preset: Preset, prompt: string): Site {
  let s = withBiz(site, { ...defaultBusiness(), ...(site.business ?? {}) });
  const t = `${prompt} ${preset.id}`;
  const b = () => biz(s);

  // ---- Bookings ----
  const wantsBooking = ['salon', 'fitness', 'guesthouse', 'restaurant'].includes(preset.id) || has(t, ['book', 'appointment', 'reservation', 'reserve', 'clinic', 'dentist', 'spa', 'therap', 'consultation', 'class']);
  if (wantsBooking) {
    const services: BookingService[] =
      preset.id === 'guesthouse' ? [svc({ name: 'Deluxe Room', kind: 'room', price: 1350, deposit: 400, capacity: 4, description: 'King bed, breakfast included.' }), svc({ name: 'Standard Room', kind: 'room', price: 950, deposit: 300, capacity: 6, description: 'Queen bed, breakfast included.' })]
      : preset.id === 'restaurant' ? [svc({ name: 'Table reservation', kind: 'table', duration: 90, capacity: 30, description: 'Lunch and dinner bookings.' })]
      : preset.id === 'fitness' ? [svc({ name: 'HIIT class', kind: 'class', duration: 45, price: 120, capacity: 16, schedule: [1, 3, 5].map((day) => ({ day, time: '06:00' })).concat([2, 4].map((day) => ({ day, time: '18:00' }))) }), svc({ name: 'Personal training', kind: 'appointment', duration: 60, price: 450, deposit: 150 })]
      : preset.id === 'salon' ? [svc({ name: 'Cut & blow-dry', kind: 'appointment', duration: 60, price: 350 }), svc({ name: 'Gel manicure', kind: 'appointment', duration: 45, price: 320 }), svc({ name: 'Signature facial', kind: 'appointment', duration: 60, price: 650, deposit: 200 })]
      : [svc({ name: 'Consultation', kind: 'appointment', duration: 30, price: 0, description: 'A free 30-minute introductory session.' }), svc({ name: 'Full session', kind: 'appointment', duration: 60, price: 750, deposit: 250 })];
    s = withBiz(s, { bookings: { ...b().bookings, services } });
    const label = preset.id === 'guesthouse' ? 'Book a stay' : preset.id === 'restaurant' ? 'Reserve a table' : 'Book online';
    s = addPage(s, label.replace(' online', ''), '/book', [createBlock('booking', { title: label, subtitle: 'Live availability — confirmed instantly.' })]);
    s.pages = s.pages.map((p) => ({ ...p, blocks: p.blocks.map((x) => (x.type === 'navbar' ? { ...x, props: { ...x.props, ctaHref: '/book', ctaLabel: preset.id === 'guesthouse' ? 'Book now' : x.props.ctaLabel } } : x.type === 'hero' && p.path === '/' ? { ...x, props: { ...x.props, primaryHref: '/book' } } : x)) }));
  }

  // ---- Events ----
  if (['events', 'church'].includes(preset.id) || has(t, ['event', 'ticket', 'conference', 'festival', 'rsvp', 'concert'])) {
    const day = (n: number, time: string) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10) + 'T' + time;
    const events: SiteEvent[] = preset.id === 'church'
      ? [{ id: uid('ev'), title: 'Worship Night', description: 'An evening of worship and prayer. Everyone welcome.', start: day(9, '18:30'), end: day(9, '21:00'), venue: 'Main auditorium', image: '', tickets: [{ id: uid('tk'), name: 'Free RSVP', price: 0, quantity: 300 }], rsvpOnly: true, status: 'published' }]
      : [
        { id: uid('ev'), title: `${s.name} — Day pass`, description: 'Full access to all stages and sessions on one day.', start: day(30, '10:00'), end: day(30, '22:00'), venue: 'Main grounds', image: art(s.slug + 'ev1', 'abstract', 'dusk'), tickets: [{ id: uid('tk'), name: 'Early bird', price: 350, quantity: 200 }, { id: uid('tk'), name: 'General', price: 450, quantity: 800 }, { id: uid('tk'), name: 'VIP', price: 1200, quantity: 60 }], rsvpOnly: false, status: 'published' },
        { id: uid('ev'), title: 'Opening night', description: 'Welcome drinks and live music to kick off the weekend.', start: day(29, '18:00'), end: day(29, '23:00'), venue: 'The Pavilion', image: art(s.slug + 'ev2', 'scene', 'dusk'), tickets: [{ id: uid('tk'), name: 'Entry', price: 150, quantity: 300 }], rsvpOnly: false, status: 'published' },
      ];
    s = withBiz(s, { events });
    s = addPage(s, preset.id === 'events' ? 'Tickets' : 'Events', preset.id === 'events' ? '/tickets' : '/events', [createBlock('events', { title: preset.id === 'events' ? 'Choose your tickets' : 'Upcoming events' })]);
    if (preset.id === 'events') s.pages[0].blocks.splice(s.pages[0].blocks.length - 1, 0, createBlock('countdown', { title: 'The countdown is on', text: 'Gates open soon.', target: events[0].start, ctaLabel: 'Get tickets', ctaHref: '/tickets' }));
  }

  // ---- Real estate listings ----
  if (preset.id === 'realestate' || has(t, ['propert', 'listing', 'real estate'])) {
    const col: ContentCollection = {
      id: uid('col'), name: 'Properties', slug: 'properties',
      fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'image', label: 'Photo', type: 'image' }, { key: 'price', label: 'Price', type: 'number' }, { key: 'type', label: 'Type', type: 'select', options: ['House', 'Apartment', 'Townhouse', 'Plot'] }, { key: 'status', label: 'Status', type: 'select', options: ['For sale', 'To rent', 'Sold'] }, { key: 'beds', label: 'Bedrooms', type: 'number' }, { key: 'baths', label: 'Bathrooms', type: 'number' }, { key: 'area', label: 'Suburb', type: 'text' }, { key: 'description', label: 'Description', type: 'longtext' }],
      items: [['Garden family home', 'House', 'For sale', 2450000, 4, 2, 'Belgravia'], ['Modern loft apartment', 'Apartment', 'To rent', 12500, 2, 1, 'CBD'], ['Townhouse with pool', 'Townhouse', 'For sale', 1795000, 3, 2, 'Royldene'], ['Corner plot, mountain views', 'Plot', 'For sale', 650000, 0, 0, 'Hadison Park'], ['Character cottage', 'House', 'To rent', 9800, 2, 1, 'Kenilworth'], ['Executive residence', 'House', 'For sale', 4950000, 5, 4, 'Kimberley North']].map(([title, type, status, price, beds, baths, area], i) => ({ id: uid('it'), slug: String(title).toLowerCase().replace(/\W+/g, '-'), status: 'published' as const, data: { title, type, status, price, beds, baths, area, image: art(s.slug + 'prop' + i, i % 2 ? 'interior' : 'scene', 'sand'), description: 'Light-filled living spaces, a modern kitchen and a private garden. Close to schools and shops.' } })),
    };
    s = withBiz(s, { cms: { ...b().cms, collections: [...b().cms.collections, col] } });
    s = addPage(s, 'Properties', '/properties', [{ ...createBlock('collection', { title: 'Available properties', collectionId: col.id, filterField: 'type' }) }]);
    s.pages[0].blocks.splice(2, 0, createBlock('collection', { title: 'Featured properties', collectionId: col.id, showFilters: false }));
  }

  // ---- Restaurant menu ----
  if (preset.id === 'restaurant') {
    const col: ContentCollection = {
      id: uid('col'), name: 'Menu', slug: 'menu',
      fields: [{ key: 'dish', label: 'Dish', type: 'text' }, { key: 'section', label: 'Section', type: 'select', options: ['Breakfast', 'Mains', 'Desserts', 'Drinks'] }, { key: 'price', label: 'Price', type: 'number' }, { key: 'description', label: 'Description', type: 'text' }, { key: 'vegetarian', label: 'Vegetarian', type: 'boolean' }],
      items: [['Shakshuka', 'Breakfast', 95, 'Baked eggs, spiced tomato, feta, sourdough', true], ['Wood-fired lamb shoulder', 'Mains', 245, 'Slow-roasted, salsa verde, crushed potatoes', false], ['Roast butternut risotto', 'Mains', 165, 'Sage brown butter, pecorino', true], ['Malva pudding', 'Desserts', 75, 'Warm custard, vanilla ice cream', true], ['Flat white', 'Drinks', 38, 'House espresso blend', true]].map(([dish, section, price, description, vegetarian]) => ({ id: uid('it'), slug: String(dish).toLowerCase().replace(/\W+/g, '-'), status: 'published' as const, data: { dish, section, price, description, vegetarian } })),
    };
    s = withBiz(s, { cms: { ...b().cms, collections: [...b().cms.collections, col] } });
    const menuPage = s.pages.find((p) => p.path === '/menu');
    if (menuPage) menuPage.blocks.splice(menuPage.blocks.length - 1, 0, createBlock('collection', { title: 'Full menu', collectionId: col.id, layout: 'list', filterField: 'section', enquiry: false }));
  }

  // ---- Courses & members ----
  if (preset.id === 'education' || has(t, ['course', 'academy', 'lesson', 'members area', 'membership', 'student'])) {
    const course: Course = { id: uid('crs'), title: 'Getting started', description: 'A short, practical introduction — perfect first course.', image: art(s.slug + 'crs', 'abstract', 'ocean'), price: 0, status: 'published', lessons: ['Welcome & how this works', 'Core concepts', 'Your first project', 'Next steps'].map((title, i) => ({ id: uid('ls'), title, content: `Lesson ${i + 1}: ${title}.\n\nReplace this text with your lesson content. Add a video link to embed a lesson video.`, videoUrl: '', minutes: 8 + i * 4 })) };
    s = withBiz(s, { courses: [course], members: { enabled: true, allowSignup: true, welcome: 'Create a free account to access courses and track your progress.' } });
    s = addPage(s, 'Courses', '/courses', [createBlock('courses', { title: 'All courses' })]);
    s = addPage(s, 'Account', '/account', [createBlock('members', { title: 'Your account' })]);
  }

  // ---- Store categories ----
  if (s.collections.products.length) {
    const cats = preset.id === 'store' ? ['Bags', 'Home', 'Stationery'] : ['Shop'];
    s.collections.products = s.collections.products.map((p, i) => ({ ...p, category: p.category ?? cats[i % cats.length], stock: p.stock ?? 20, type: p.type ?? 'physical' }));
    s = withBiz(s, { commerce: { ...b().commerce, categories: cats } });
  }

  // ---- Newsletter lead capture on home ----
  const home = s.pages[0];
  if (!home.blocks.some((x) => x.type === 'newsletter')) home.blocks.splice(home.blocks.length - 1, 0, createBlock('newsletter', { title: `Stay close to ${s.name}`, text: 'News, offers and updates — straight to your inbox.' }));
  return s;
}
