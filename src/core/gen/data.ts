/**
 * Starter business data for generated sites — services, events, menus, listings, products,
 * courses and posts — so every business tool works on day one. All of it is clearly sample
 * content the owner edits (prices, dates, items); nothing is presented as a real claim.
 */
import { uid } from '../blocks';
import type { BookingService, ContentCollection, Course, SiteEvent } from '../biz/types';
import { art, type ArtKind } from '../images';
import type { BlogPost, Product } from '../types';
import { slugify } from '../factory';
import type { Brief } from './brief';
import { industryById } from './industries';

export interface StarterData {
  services: BookingService[];
  events: SiteEvent[];
  collections: ContentCollection[];
  products: Product[];
  courses: Course[];
  posts: BlogPost[];
  menuId?: string;
  listingsId?: string;
}

const svc = (p: Partial<BookingService> & Pick<BookingService, 'name' | 'kind'>): BookingService => ({ id: uid('svc'), description: '', duration: 60, price: 0, deposit: 0, capacity: 1, staffIds: [], schedule: [], bufferMinutes: 0, active: true, ...p });
const day = (n: number, time: string) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10) + 'T' + time;

export function starterData(brief: Brief, palette: string[]): StarterData {
  const pack = industryById(brief.industry);
  const seed = slugify(brief.name);
  const img = (k: ArtKind, s: string, w = 1200, h = 800) => art(seed + s, k, palette, w, h);
  const f = new Set(brief.features);
  const out: StarterData = { services: [], events: [], collections: [], products: [], courses: [], posts: [] };

  if (f.has('booking')) {
    out.services =
      brief.industry === 'hotel' ? [svc({ name: 'Deluxe Room', kind: 'room', price: 1350, deposit: 400, capacity: 2, description: 'Sample rate — edit room details and pricing.' }), svc({ name: 'Standard Room', kind: 'room', price: 950, deposit: 300, capacity: 2, description: 'Sample rate — edit room details and pricing.' })]
      : brief.industry === 'restaurant' ? [svc({ name: 'Table reservation', kind: 'table', duration: 90, capacity: 30, description: 'Lunch and dinner bookings.' })]
      : brief.industry === 'gym' ? [svc({ name: 'Group class', kind: 'class', duration: 45, price: 0, capacity: 16, description: 'Free trial class — set your timetable.', schedule: [1, 3, 5].map((d) => ({ day: d, time: '06:00' })).concat([2, 4].map((d) => ({ day: d, time: '18:00' }))) }), svc({ name: 'Personal training', kind: 'appointment', duration: 60, price: 450 })]
      : brief.industry === 'beauty' ? [svc({ name: 'Cut & finish', kind: 'appointment', duration: 60, price: 350 }), svc({ name: 'Facial', kind: 'appointment', duration: 60, price: 550 }), svc({ name: 'Gel manicure', kind: 'appointment', duration: 45, price: 300 })]
      : brief.industry === 'travel' ? [svc({ name: 'Half-day guided tour', kind: 'class', duration: 240, price: 850, capacity: 12, schedule: [2, 4, 6].map((d) => ({ day: d, time: '08:00' })), description: 'Sample tour — edit times and pricing.' })]
      : [svc({ name: 'Consultation', kind: 'appointment', duration: 30, price: 0, description: 'An introductory appointment.' }), svc({ name: 'Standard appointment', kind: 'appointment', duration: 60, price: 0, description: 'Set your price and duration.' })];
  }
  if (f.has('events')) {
    out.events = brief.industry === 'church'
      ? [{ id: uid('ev'), title: 'Sunday Gathering', description: 'Worship, teaching and community. Everyone welcome.', start: day(4, '09:00'), end: day(4, '11:00'), venue: 'Main auditorium', image: img('chapel', 'ev1'), tickets: [{ id: uid('tk'), name: 'Free RSVP', price: 0, quantity: 300 }], rsvpOnly: true, status: 'published' },
        { id: uid('ev'), title: 'Youth Night', description: 'Games, worship and real conversations for teens.', start: day(9, '18:30'), end: day(9, '21:00'), venue: 'Youth hall', image: img('stage', 'ev2'), tickets: [{ id: uid('tk'), name: 'Free RSVP', price: 0, quantity: 120 }], rsvpOnly: true, status: 'published' }]
      : brief.industry === 'school'
        ? [{ id: uid('ev'), title: 'Open Day', description: 'Tour the campus, meet teachers and ask questions.', start: day(14, '09:00'), end: day(14, '12:00'), venue: 'Main campus', image: img('books', 'ev1'), tickets: [{ id: uid('tk'), name: 'Free registration', price: 0, quantity: 150 }], rsvpOnly: true, status: 'published' }]
        : [{ id: uid('ev'), title: `${brief.name}`, description: 'Sample event — set your date, venue and ticket prices.', start: day(30, '16:00'), end: day(30, '23:00'), venue: brief.location || 'Venue to be announced', image: img('stage', 'ev1'), tickets: [{ id: uid('tk'), name: 'General admission', price: 250, quantity: 500 }, { id: uid('tk'), name: 'VIP', price: 650, quantity: 80 }], rsvpOnly: false, status: 'published' }];
  }
  if (brief.industry === 'restaurant' || f.has('menu')) {
    const col: ContentCollection = {
      id: uid('col'), name: 'Menu', slug: 'menu',
      fields: [{ key: 'dish', label: 'Dish', type: 'text' }, { key: 'section', label: 'Section', type: 'select', options: ['Starters', 'Mains', 'Desserts', 'Drinks'] }, { key: 'price', label: 'Price', type: 'number' }, { key: 'description', label: 'Description', type: 'longtext' }],
      items: [['Seasonal soup', 'Starters', 85, 'Sample dish — replace with your menu.'], ['House salad', 'Starters', 95, 'Sample dish — replace with your menu.'], ['Signature main', 'Mains', 185, 'Sample dish — replace with your menu.'], ['Vegetarian main', 'Mains', 160, 'Sample dish — replace with your menu.'], ['Dessert of the day', 'Desserts', 75, 'Sample dish — replace with your menu.'], ['Coffee', 'Drinks', 35, 'Sample item — replace with your menu.']]
        .map(([dish, section, price, description], i) => ({ id: uid('it'), slug: slugify(String(dish)) + i, status: 'published' as const, data: { dish, section, price, description } })),
    };
    out.collections.push(col); out.menuId = col.id;
  }
  if (f.has('listings')) {
    const isTravel = brief.industry === 'travel';
    const col: ContentCollection = isTravel
      ? { id: uid('col'), name: 'Tours', slug: 'tours', fields: [{ key: 'title', label: 'Tour', type: 'text' }, { key: 'image', label: 'Photo', type: 'image' }, { key: 'duration', label: 'Duration', type: 'text' }, { key: 'price', label: 'From (R)', type: 'number' }, { key: 'summary', label: 'Summary', type: 'longtext' }],
        items: ['Coastal escape', 'Mountain trails', 'City & culture'].map((title, i) => ({ id: uid('it'), slug: slugify(title), status: 'published' as const, data: { title, image: img((['beach', 'mountain', 'skyline'] as ArtKind[])[i], 'tour' + i), duration: ['3 days', 'Full day', 'Half day'][i], price: [4500, 1200, 650][i], summary: 'Sample tour — describe the itinerary, inclusions and price.' } })) }
      : { id: uid('col'), name: 'Properties', slug: 'properties', fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'image', label: 'Photo', type: 'image' }, { key: 'price', label: 'Price', type: 'number' }, { key: 'type', label: 'Type', type: 'select', options: ['House', 'Apartment', 'Townhouse', 'Plot'] }, { key: 'beds', label: 'Bedrooms', type: 'number' }, { key: 'area', label: 'Area', type: 'text' }],
        items: [['Family home with garden', 'House', 4, img('house', 'p1')], ['Modern apartment', 'Apartment', 2, img('architecture', 'p2')], ['Townhouse near schools', 'Townhouse', 3, img('house', 'p3')]].map(([title, type, beds, image], i) => ({ id: uid('it'), slug: slugify(String(title)), status: 'published' as const, data: { title, type, beds, image, price: 0, area: brief.location || 'Add suburb' } })) };
    out.collections.push(col); out.listingsId = col.id;
  }
  if (f.has('shop')) {
    const names = brief.offerings.length >= 2 ? brief.offerings.slice(0, 6) : ['Signature product', 'Everyday essential', 'Gift set', 'Limited edition'];
    const kinds: ArtKind[] = brief.industry === 'store' ? ['product', 'bottle', 'fashion', 'botanical'] : ['product', 'product', 'bottle', 'product'];
    out.products = names.map((n, i) => ({ id: uid('prod'), name: n.replace(/^\w/, (c) => c.toUpperCase()), price: [295, 450, 650, 180, 320, 520][i % 6], currency: 'ZAR', description: 'Sample product — add your description, price and photos.', image: img(kinds[i % kinds.length], 'prod' + i, 900, 900), inStock: true, stock: 20, type: 'physical' as const, category: i % 2 ? 'Bestsellers' : 'New in' }));
  }
  if (f.has('courses')) {
    out.courses = [{ id: uid('crs'), title: 'Getting started', description: 'A short introductory course — replace with your own lessons.', image: img('books', 'crs'), price: 0, status: 'published', lessons: ['Welcome', 'Core ideas', 'Next steps'].map((title, i) => ({ id: uid('ls'), title, content: 'Write this lesson in the Courses tab.', videoUrl: '', minutes: 5 + i * 3 })) }];
  }
  if (f.has('blog')) {
    const titles = brief.industry === 'church' ? ['Welcome to our new website', 'What to expect on a Sunday', 'Join a small group'] : [`Welcome to ${brief.name}`, `How we work`, `Getting the most from ${pack.label.toLowerCase()}`];
    out.posts = titles.map((title, i) => ({ id: uid('post'), title, slug: slugify(title), excerpt: 'A short summary of this post — edit it in the Blog tab.', content: `${title}\n\nThis is a starter post. Replace it with your own news, stories or advice.`, cover: img(pack.art.gallery[i % pack.art.gallery.length], 'post' + i), author: brief.name, date: new Date(Date.now() - i * 864e5 * 8).toISOString().slice(0, 10), status: 'published' as const }));
  }
  return out;
}
