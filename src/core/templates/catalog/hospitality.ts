import { about, bento, blog, booking, collection, contact, cta, defineTemplate, events, faq, features, footer, gallery, header, hero, marquee, nav, newsletter, page, pricing, quotes, stats, team, text, theme } from '../dsl';

const MENU_FIELDS = [
  { key: 'dish', label: 'Dish', type: 'text' as const }, { key: 'section', label: 'Section', type: 'select' as const, options: ['Starters', 'Mains', 'Sides', 'Desserts', 'Drinks', 'Breakfast', 'Bowls', 'Coffee', 'Bakery'] },
  { key: 'price', label: 'Price', type: 'number' as const }, { key: 'description', label: 'Description', type: 'text' as const }, { key: 'vegetarian', label: 'Vegetarian', type: 'boolean' as const },
];
const dish = (dish: string, section: string, price: number, description: string, vegetarian = false) => ({ dish, section, price, description, vegetarian });
const table = (name = 'Table reservation', capacity = 40) => ({ name, description: 'Lunch and dinner reservations.', kind: 'table' as const, duration: 120, price: 0, deposit: 0, capacity, staffIds: [], schedule: [], bufferMinutes: 0, active: true });
const room = (name: string, price: number, capacity: number, description: string, deposit = 0) => ({ name, description, kind: 'room' as const, duration: 1440, price, deposit, capacity, staffIds: [], schedule: [], bufferMinutes: 0, active: true });

// ============ RESTAURANTS & CAFÉS ============
export const smokeSalt = defineTemplate({
  id: 'smoke-salt', name: 'Smoke & Salt', tagline: 'Fire-driven restaurant & grill', category: 'Restaurants & Cafés',
  description: 'A moody, cinematic restaurant site with a full menu, table reservations and private dining enquiries.',
  industries: ['Restaurant', 'Steakhouse', 'Grill'], styles: ['Dark', 'Luxury'], keywords: ['restaurant', 'grill', 'steakhouse', 'braai', 'fine dining', 'dinner', 'bistro', 'bar'],
  features: ['menu', 'bookings', 'gallery', 'forms'], defaultName: 'Smoke & Salt', featured: true, popularity: 91, addedAt: '2026-09-08',
  palette: ['#0F0C0A', '#3A2A20', '#C87A3B', '#2A211C', '#E8A15A'],
  theme: theme({ primary: '#17110D', accent: '#D4823D', background: '#120E0B', surface: '#1E1712', text: '#F3E9DE', headingFont: 'Playfair Display', bodyFont: 'Work Sans', radius: 'none' }),
  globalStyles: { buttonStyle: 'sharp', headingScale: 1.1, sectionSpacing: 1.1, customCss: '& .ewd-h1{font-style:italic;font-weight:500}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'minimal', cta: ['Reserve', '/reserve'] }),
      hero({ layout: 'cover', eyebrow: 'Open fire · Dry-aged · Local', title: 'Cooked over flame. Served with soul.', sub: 'A wood-fired kitchen{{at}} celebrating ethically farmed meat, coastal fish and seasonal vegetables.', primary: ['Reserve a table', '/reserve'], secondary: ['View the menu', '/menu'], image: 'art:plate:hero:1600x900' }, { full: true }),
      text('Our fire never goes out', 'Every dish at {{name}} passes through our hand-built hearth — ironwood and vine cuttings, burning from noon until the last plate leaves the pass.', { align: 'center', width: 'narrow', pad: 'xl' }),
      bento({ items: [['The Hearth', 'Watch the chefs at work from the counter seats.', 'art:plate:b1', 'large'], ['Dry-aging room', 'Beef aged in-house for 28 to 45 days.', 'art:food:b2', 'tall'], ['Wine cellar', '300 labels, with a focus on small Cape producers.', '', 'small'], ['Private dining', 'Seats 16 — set menus from R850.', '', 'small']] }),
      collection('menu', 'Signature plates', { layout: 'list', enquiry: false }, { bg: 'muted' }),
      quotes([['The best steak I’ve eaten in this country. The atmosphere is pure theatre.', 'Food & Wine Review', ''], ['Moody, generous and unforgettable.', 'Eat Out', '']], { variant: 'spotlight', avatars: false }),
      cta({ variant: 'image', title: 'Tables fill fast on weekends', text: 'Book online in seconds.', button: ['Reserve a table', '/reserve'], image: 'art:plate:cta:1600x800' }),
      footer({ variant: 'compact', socials: ['Instagram'] }),
    ]),
    page('Menu', '/menu', [
      nav({ variant: 'minimal', cta: ['Reserve', '/reserve'] }),
      header('The menu', 'Changes with the seasons and the supply.', { layout: 'cover', image: 'art:plate:mh:1600x700' }),
      collection('menu', 'À la carte', { layout: 'list', filter: 'section', filters: true, enquiry: false }),
      footer({ variant: 'compact', socials: ['Instagram'] }),
    ]),
    page('Private dining', '/private-dining', [
      nav({ variant: 'minimal', cta: ['Reserve', '/reserve'] }),
      header('Private dining', 'Birthdays, board dinners and celebrations for up to 16 guests.'),
      gallery({ variant: 'carousel', images: [['art:interior:pd1'], ['art:plate:pd2'], ['art:food:pd3'], ['art:interior:pd4']] }),
      contact({ title: 'Plan your event', fields: [['Name', 'text', true], ['Email', 'email', true], ['Date', 'text', true], ['Guests', 'text', true], ['Tell us more', 'textarea', false]], submit: 'Send enquiry', form: 'Private dining' }, { bg: 'muted' }),
      footer({ variant: 'compact', socials: ['Instagram'] }),
    ]),
    page('Reserve', '/reserve', [
      nav({ variant: 'minimal' }),
      booking('Reserve a table', 'table', 'Tuesday to Sunday, 12:00–22:00. Tables held for 15 minutes.'),
      footer({ variant: 'compact', socials: ['Instagram'] }),
    ]),
  ],
  navExclude: ['/reserve'],
  business: {
    services: [table('Dinner table', 60)],
    collections: [{ name: 'Menu', slug: 'menu', fields: MENU_FIELDS, items: [
      dish('Ember-roasted bone marrow', 'Starters', 135, 'Chimichurri, grilled sourdough'), dish('Charred octopus', 'Starters', 165, 'Smoked paprika, potato, lemon'),
      dish('Dry-aged rib-eye 400g', 'Mains', 395, '35-day aged, bone marrow butter'), dish('Whole line fish', 'Mains', 285, 'Fire-roasted, salsa verde'),
      dish('Coal-roasted cauliflower', 'Mains', 175, 'Tahini, pomegranate, dukkah', true), dish('Duck-fat potatoes', 'Sides', 65, 'Rosemary salt', true),
      dish('Burnt Basque cheesecake', 'Desserts', 95, 'Seasonal fruit', true), dish('Smoked old fashioned', 'Drinks', 125, 'Bourbon, rooibos syrup, bitters', true),
    ] }],
  },
});

export const morningRitual = defineTemplate({
  id: 'morning-ritual', name: 'Morning Ritual', tagline: 'Specialty coffee shop & bakery', category: 'Restaurants & Cafés',
  description: 'A cheerful café site with a scrolling specials band, a simple menu, opening hours and an online order shop.',
  industries: ['Coffee shop', 'Café', 'Bakery'], styles: ['Warm', 'Playful'], keywords: ['coffee', 'cafe', 'café', 'bakery', 'espresso', 'brunch', 'roastery', 'tea'],
  features: ['menu', 'store', 'newsletter'], defaultName: 'Morning Ritual', popularity: 85, addedAt: '2026-09-20',
  palette: ['#3A2618', '#A0623A', '#F2D3A9', '#FFF4E6', '#E9573F'],
  theme: theme({ primary: '#3A2618', accent: '#E9573F', background: '#FFF8EE', surface: '#FCE9D0', text: '#3A2618', headingFont: 'Young Serif', bodyFont: 'Nunito', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.04 },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Order ahead', '/shop'] }),
      hero({ layout: 'split', eyebrow: 'Roasted here, every Tuesday', title: 'Good coffee, slow mornings.', sub: 'Single-origin espresso, flaky pastries and a sunny corner table{{at}}. Open daily from 6:30.', primary: ['See the menu', '/menu'], secondary: ['Order beans', '/shop'], image: 'art:coffee:hero', shape: 'circle' }),
      marquee(['Flat white', 'Cardamom bun', 'Cold brew', 'Sourdough toast', 'Matcha latte', 'Almond croissant'], { sep: '☕', speed: 30 }, { bg: 'accent' }),
      features({ variant: 'cards', title: 'Made with care', items: [['☕', 'Roasted in-house', 'Small-batch roasting means every cup is fresh.'], ['🥐', 'Baked at 4am', 'Croissants, buns and loaves straight from our oven.'], ['🌱', 'Plant milks, no extra cost', 'Oat, almond and soy — always free.']] }),
      about({ title: 'A neighbourhood living room', text: 'We opened {{name}} because our street needed a place to slow down. Bring a book, meet a friend, or just watch the world go by with a proper cup.', image: 'art:interior:about', shape: 'arch', side: 'right' }, { bg: 'muted' }),
      stats([['06:30', 'Doors open'], ['4.9★', 'Google rating'], ['12', 'Origins roasted']], { variant: 'plain' }),
      newsletter('Free coffee on your birthday', 'Join our list for new roasts, events and a birthday treat.', 'Count me in', { bg: 'dark' }),
      footer({ variant: 'compact', socials: ['Instagram', 'TikTok'] }),
    ]),
    page('Menu', '/menu', [
      nav({ cta: ['Order ahead', '/shop'] }),
      header('Menu', 'Breakfast served until 11:30, all-day pastries.'),
      collection('menu', 'What we’re serving', { layout: 'list', filter: 'section', filters: true, enquiry: false }),
      footer({ variant: 'compact', socials: ['Instagram', 'TikTok'] }),
    ]),
    page('Shop', '/shop', [
      nav({ cta: ['Order ahead', '/shop'] }),
      header('Beans & merch', 'Freshly roasted coffee delivered to your door.'),
      { type: 'products', props: { title: 'Shop', limit: 12, buttonLabel: 'Add to cart', category: '', showFilters: false }, style: { paddingY: 'lg' } },
      footer({ variant: 'compact', socials: ['Instagram', 'TikTok'] }),
    ]),
    page('Visit', '/contact', [
      nav(),
      contact({ title: 'Come say hi', text: 'Mon–Fri 06:30–16:00 · Sat–Sun 07:30–14:00', fields: [['Name', 'text', true], ['Email', 'email', true], ['Message', 'textarea', true]] }),
      footer({ variant: 'compact', socials: ['Instagram', 'TikTok'] }),
    ]),
  ],
  navExclude: [],
  business: { collections: [{ name: 'Menu', slug: 'menu', fields: MENU_FIELDS, items: [
    dish('Flat white', 'Coffee', 38, 'Double ristretto, silky milk', true), dish('Cold brew', 'Coffee', 42, '18-hour steep, served over ice', true),
    dish('Cardamom bun', 'Bakery', 36, 'Swedish-style, pearl sugar', true), dish('Almond croissant', 'Bakery', 42, 'Twice-baked with frangipane', true),
    dish('Sourdough & avo', 'Breakfast', 95, 'Lime, chilli, dukkah, poached egg', true), dish('Big breakfast', 'Breakfast', 125, 'Eggs, boerewors, mushrooms, toast'),
  ] }] },
  products: [
    { name: 'House Espresso Blend 250g', price: 145, description: 'Chocolate, caramel and red apple.', image: 'art:coffee:p1:800x800', category: 'Coffee', variantLabel: 'Grind', variants: [{ id: 'wb', name: 'Whole bean', price: 145, stock: 30 }, { id: 'fp', name: 'Plunger', price: 145, stock: 30 }, { id: 'es', name: 'Espresso', price: 145, stock: 30 }] },
    { name: 'Ethiopia Yirgacheffe 250g', price: 175, description: 'Jasmine, bergamot, peach.', image: 'art:coffee:p2:800x800', category: 'Coffee' },
    { name: 'Coffee subscription', price: 320, description: 'Two bags of our roaster’s choice every month.', image: 'art:coffee:p3:800x800', category: 'Coffee', type: 'subscription', interval: 'month' },
    { name: 'Ceramic cup', price: 220, description: 'Hand-thrown by a local potter.', image: 'art:product:p4:800x800', category: 'Merch' },
  ],
});

export const verde = defineTemplate({
  id: 'verde-kitchen', name: 'Verde', tagline: 'Plant-based café & catering', category: 'Restaurants & Cafés',
  description: 'A fresh, photo-led site for healthy eateries — bowls menu, catering packages and a weekly specials newsletter.',
  industries: ['Healthy food', 'Vegan', 'Catering'], styles: ['Organic', 'Minimal'], keywords: ['vegan', 'plant-based', 'healthy', 'salad', 'bowls', 'juice', 'catering', 'vegetarian'],
  features: ['menu', 'pricing', 'forms', 'newsletter'], defaultName: 'Verde Kitchen', popularity: 66, addedAt: '2026-10-18',
  palette: ['#16301F', '#3F7A4A', '#C8E3B4', '#F4F8EE', '#F2A541'],
  theme: theme({ primary: '#16301F', accent: '#3F7A4A', background: '#FBFDF7', surface: '#EAF3DF', text: '#16301F', headingFont: 'Outfit', bodyFont: 'Outfit', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.02, customCss: '& .ewd-h1,& .ewd-h2{font-weight:500;letter-spacing:-.03em}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Catering', '/catering'] }),
      hero({ layout: 'collage', eyebrow: '100% plant-based', title: 'Food that makes you feel good.', sub: 'Colourful bowls, cold-pressed juices and catering that converts the sceptics.', primary: ['See the menu', '/menu'], secondary: ['Book catering', '/catering'], image: 'art:food:h1', image2: 'art:botanical:h2', image3: 'art:plate:h3' }),
      stats([['0', 'Animal products'], ['90%', 'Locally grown'], ['Compostable', 'Packaging']], { variant: 'cards' }),
      collection('menu', 'Bowls of the moment', { layout: 'grid', enquiry: false }, { bg: 'muted' }),
      about({ variant: 'banner', title: 'From farm to bowl in 48 hours', text: 'We buy direct from three organic farms within 80 km. What arrives on Monday is on your plate by Wednesday — no cold storage, no compromise.', image: 'art:botanical:farm' }),
      quotes([['I’m not vegan, but I come here three times a week.', 'Mark T.', 'Regular'], ['Catered our office launch — 120 happy people and zero leftovers.', 'Nomvula S.', 'Events manager']], { variant: 'cards' }),
      footer({ variant: 'columns', tagline: 'Plant-based kitchen & catering.', socials: ['Instagram'] }),
    ]),
    page('Menu', '/menu', [
      nav({ variant: 'floating', cta: ['Catering', '/catering'] }),
      header('Menu', 'All dishes are vegan. Most are gluten-free.'),
      collection('menu', 'Full menu', { layout: 'list', filter: 'section', filters: true, enquiry: false }),
      footer({ tagline: 'Plant-based kitchen & catering.', socials: ['Instagram'] }),
    ]),
    page('Catering', '/catering', [
      nav({ variant: 'floating' }),
      header('Catering', 'Office lunches, launches and celebrations — from 10 to 500 guests.'),
      pricing({ plans: [
        { name: 'Office lunch', price: 'R145', period: 'per person', features: ['Choice of 3 bowls', 'Seasonal salad', 'Cold-pressed juice', 'Min. 10 people'], cta: ['Enquire', '#enquire'] },
        { name: 'Grazing table', price: 'R220', period: 'per person', features: ['Dips, breads & crudités', 'Hot & cold canapés', 'Dessert bites', 'Styling included'], featured: true, cta: ['Enquire', '#enquire'] },
        { name: 'Plated dinner', price: 'R420', period: 'per person', features: ['Three courses', 'Wait staff', 'Custom menu'], cta: ['Enquire', '#enquire'] },
      ] }),
      contact({ title: 'Request a catering quote', fields: [['Name', 'text', true], ['Email', 'email', true], ['Event date', 'text', true], ['Number of guests', 'text', true], ['Details', 'textarea', false]], submit: 'Request quote', form: 'Catering quote' }, { bg: 'muted' }),
      footer({ tagline: 'Plant-based kitchen & catering.', socials: ['Instagram'] }),
    ]),
  ],
  business: { collections: [{ name: 'Menu', slug: 'menu', fields: MENU_FIELDS, items: [
    dish('Rainbow buddha bowl', 'Bowls', 115, 'Quinoa, roast veg, hummus, tahini', true), dish('Thai peanut crunch', 'Bowls', 120, 'Noodles, edamame, peanut satay', true),
    dish('Smoky tempeh burrito bowl', 'Bowls', 125, 'Black beans, corn, guac, chipotle', true), dish('Green goddess juice', 'Drinks', 55, 'Kale, apple, cucumber, ginger', true),
    dish('Raw cacao brownie', 'Desserts', 45, 'Dates, walnuts, sea salt', true),
  ] }] },
});

// ============ HOTELS & ACCOMMODATION ============
export const driftwood = defineTemplate({
  id: 'driftwood', name: 'Driftwood', tagline: 'Coastal hotel & beach lodge', category: 'Hotels & Accommodation',
  description: 'A breezy coastal hotel site with rooms and rates, online room booking, experiences and a guest gallery.',
  industries: ['Hotel', 'Beach lodge', 'Resort'], styles: ['Warm', 'Organic'], keywords: ['hotel', 'beach', 'coastal', 'resort', 'lodge', 'seaside', 'holiday', 'accommodation'],
  features: ['bookings', 'gallery', 'pricing'], defaultName: 'Driftwood Bay Hotel', featured: true, popularity: 87, addedAt: '2026-09-12',
  palette: ['#123642', '#2E7C8C', '#A8D8DB', '#F7F1E6', '#F2B880'],
  theme: theme({ primary: '#123642', accent: '#E08E5B', background: '#FFFDF9', surface: '#F3EDE2', text: '#123642', headingFont: 'Marcellus', bodyFont: 'Karla', radius: 'md' }),
  globalStyles: { buttonStyle: 'solid', headingScale: 1.08, sectionSpacing: 1.1 },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Book your stay', '/book'] }),
      hero({ layout: 'cover', eyebrow: 'Barefoot luxury on the coast', title: 'Wake up to the sound of the sea.', sub: 'Twenty-two rooms a few steps from the sand, with sunrise breakfasts and a pool that faces the waves.', primary: ['Check availability', '/book'], secondary: ['Explore rooms', '/rooms'], image: 'art:beach:hero:1600x900' }, { full: true }),
      features({ variant: 'minimal', title: 'Your stay includes', items: [['🌅', 'Ocean views', 'Every room faces the sea.'], ['🍳', 'Breakfast on the deck', 'Cooked to order, served until 11.'], ['🏄', 'Surf & SUP', 'Boards and wetsuits on the house.'], ['🧖', 'Spa', 'Massages in the dunes.']] }),
      about({ variant: 'overlap', eyebrow: 'The hotel', title: 'Built from salvaged wood and sea air', text: 'A family-run hotel where days drift by: long breakfasts, afternoon swims, sundowners on the deck. We’ve kept things simple and beautiful so you can switch off.', image: 'art:interior:about' }, { bg: 'muted' }),
      gallery({ variant: 'carousel', title: 'Life at Driftwood', images: [['art:beach:g1', 'The deck'], ['art:interior:g2', 'Ocean suite'], ['art:plate:g3', 'Breakfast'], ['art:photo:g4', 'Sunset walks'], ['art:spa:g5', 'The spa']] }),
      quotes([['Honestly the most relaxing place we have ever stayed. The staff made our anniversary unforgettable.', 'Thandeka & Luke', 'Stayed in March'], ['Waking up to whales breaching from bed. Magical.', 'Marie L.', 'Stayed in August']], { variant: 'spotlight' }),
      cta({ variant: 'boxed', title: 'Midweek escape — 3 nights for 2', text: 'Stay Sunday to Thursday and your third night is on us.', button: ['Book now', '/book'] }),
      footer({ variant: 'columns', tagline: 'A barefoot hotel by the sea.', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Rooms', '/rooms', [
      nav({ variant: 'floating', cta: ['Book your stay', '/book'] }),
      header('Rooms & suites', 'Rates per room per night, breakfast included.', { layout: 'cover', image: 'art:interior:rooms:1600x700' }),
      pricing({ plans: [
        { name: 'Dune Room', price: 'R1,850', period: '/night', features: ['Queen bed', 'Garden & sea view', 'Rain shower'], cta: ['Book', '/book'] },
        { name: 'Ocean Suite', price: 'R2,900', period: '/night', features: ['King bed', 'Private balcony', 'Freestanding bath', 'Espresso machine'], featured: true, cta: ['Book', '/book'] },
        { name: 'Beach Cottage', price: 'R4,200', period: '/night', features: ['Sleeps 4', 'Private plunge pool', 'Kitchenette', 'Direct beach access'], cta: ['Book', '/book'] },
      ] }),
      faq([['What time is check-in?', 'From 14:00; check-out by 10:30.'], ['Are children welcome?', 'Yes — our Beach Cottages are ideal for families.'], ['Is there parking?', 'Free secure parking on site.']], 'Good to know', { bg: 'muted' }),
      footer({ tagline: 'A barefoot hotel by the sea.', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Experiences', '/experiences', [
      nav({ variant: 'floating', cta: ['Book your stay', '/book'] }),
      header('Experiences', 'Make the most of the coast.'),
      bento({ items: [['Whale watching', 'June to November, right from the deck.', 'art:beach:e1', 'large'], ['Surf lessons', 'Beginners welcome.', 'art:photo:e2', 'tall'], ['Dune massages', '60 or 90 minutes.', '', 'small'], ['Seafood braai', 'Every Saturday night.', '', 'small']] }),
      footer({ tagline: 'A barefoot hotel by the sea.', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Book', '/book', [
      nav({ variant: 'floating' }),
      booking('Book your stay', 'room', 'Live availability. Pay a 30% deposit to confirm.'),
      footer({ tagline: 'A barefoot hotel by the sea.', socials: ['Instagram', 'Facebook'] }),
    ]),
  ],
  navExclude: ['/book'],
  business: { services: [room('Dune Room', 1850, 8, 'Queen bed, sea view, breakfast included.', 550), room('Ocean Suite', 2900, 10, 'King bed, balcony, breakfast included.', 870), room('Beach Cottage', 4200, 4, 'Sleeps 4, plunge pool.', 1260)] },
});

export const karooHouse = defineTemplate({
  id: 'karoo-house', name: 'Karoo House', tagline: 'Boutique guesthouse & farm stay', category: 'Hotels & Accommodation',
  description: 'An editorial guesthouse site with storytelling, room booking, local experiences and a journal.',
  industries: ['Guesthouse', 'B&B', 'Farm stay'], styles: ['Editorial', 'Warm', 'Classic'], keywords: ['guesthouse', 'guest house', 'b&b', 'bed and breakfast', 'farm stay', 'karoo', 'country', 'cottage'],
  features: ['bookings', 'blog', 'gallery'], defaultName: 'The Karoo House', popularity: 76, addedAt: '2026-09-26',
  palette: ['#3B2B22', '#9A5B34', '#E7C9A0', '#F7EFE3', '#C47A3D'],
  theme: theme({ primary: '#3B2B22', accent: '#B5652F', background: '#FBF6EE', surface: '#F1E6D6', text: '#2F231C', headingFont: 'EB Garamond', bodyFont: 'Lora', radius: 'sm' }),
  globalStyles: { buttonStyle: 'solid', headingScale: 1.12, sectionSpacing: 1.15 },
  pages: [
    page('Home', '/', [
      nav({ variant: 'centered', cta: ['Book', '/book'] }),
      hero({ layout: 'editorial', eyebrow: 'Est. 1902 · Six rooms', title: 'Big skies, slow days, starlit nights.', sub: 'A restored Victorian farmhouse{{at}} where the only schedule is breakfast.', primary: ['Book a room', '/book'], secondary: ['Read our story', '/story'], image: 'art:mountain:hero' }),
      text('“The Karoo teaches you to be still.”', 'Six rooms in a 120-year-old farmhouse, a long table for shared dinners and 400 hectares to wander. Come for a night; stay for four.', { align: 'center', width: 'narrow', pad: 'xl' }),
      gallery({ variant: 'masonry', images: [['art:photo:g1', 'The stoep at dusk'], ['art:interior:g2', 'The Blue Room'], ['art:mountain:g3'], ['art:plate:g4', 'Farm breakfast'], ['art:photo:g5']] }, { bg: 'muted' }),
      features({ variant: 'numbered', eyebrow: 'Things to do', title: 'Days at the farm', items: [['01', 'Stargazing', 'No light pollution — just the Milky Way.'], ['02', 'Fossil walks', 'Guided hikes to 250-million-year-old fossils.'], ['03', 'Long-table dinners', 'Karoo lamb and local wine, shared with other guests.']] }),
      blog('From the journal', 2),
      footer({ variant: 'wordmark', tagline: 'A farmhouse guesthouse in the Karoo.', socials: ['Instagram'] }),
    ]),
    page('Rooms', '/rooms', [
      nav({ variant: 'centered', cta: ['Book', '/book'] }),
      header('The rooms', 'Six rooms, each with its own character.', { layout: 'editorial', image: 'art:interior:rooms' }, { bg: 'default' }),
      pricing({ plans: [{ name: 'Garden Room', price: 'R1,350', period: '/night', features: ['Queen bed', 'Opens onto the rose garden', 'Breakfast included'], cta: ['Book', '/book'] }, { name: 'The Blue Room', price: 'R1,650', period: '/night', features: ['King bed', 'Claw-foot bath', 'Fireplace', 'Breakfast included'], featured: true, cta: ['Book', '/book'] }, { name: 'Shearer’s Cottage', price: 'R2,400', period: '/night', features: ['Sleeps 4', 'Self-catering kitchen', 'Private stoep'], cta: ['Book', '/book'] }] }),
      footer({ variant: 'wordmark', socials: ['Instagram'] }),
    ]),
    page('Our story', '/story', [
      nav({ variant: 'centered', cta: ['Book', '/book'] }),
      header('Our story', 'Four generations on the same land.'),
      about({ variant: 'banner', title: 'A house that has seen a century', text: 'Built by a wool farmer in 1902, the house was lovingly restored by his great-granddaughter in 2018. Much of the original yellowwood and pressed-ceiling detail survives.', image: 'art:photo:story' }),
      footer({ variant: 'wordmark', socials: ['Instagram'] }),
    ]),
    page('Journal', '/blog', [nav({ variant: 'centered', cta: ['Book', '/book'] }), header('Journal', 'Notes from the farm.'), blog('All entries', 9), footer({ variant: 'wordmark', socials: ['Instagram'] })]),
    page('Book', '/book', [nav({ variant: 'centered' }), booking('Book your stay', 'room'), footer({ variant: 'wordmark', socials: ['Instagram'] })]),
    page('Contact', '/contact', [nav({ variant: 'centered', cta: ['Book', '/book'] }), contact({ title: 'Getting here & enquiries', text: 'We’re 12 km off the N1 on a good gravel road. Directions are sent with every booking — or send us a note.', fields: [['Name', 'text', true], ['Email', 'email', true], ['Dates', 'text', false], ['Message', 'textarea', true]], form: 'Guest enquiry' }), footer({ variant: 'wordmark', socials: ['Instagram'] })]),
  ],
  navExclude: ['/book'],
  business: { services: [room('Garden Room', 1350, 2, 'Queen bed, breakfast included.'), room('The Blue Room', 1650, 1, 'King bed with fireplace.'), room('Shearer’s Cottage', 2400, 1, 'Self-catering, sleeps 4.')] },
  posts: [
    { title: 'A beginner’s guide to the Karoo night sky', excerpt: 'What to look for on a clear winter night.', content: 'Away from city lights, the Karoo offers some of the darkest skies on earth. Here is what to look for.', cover: 'art:photo:post1', author: 'Annelie' },
    { title: 'Our farm breakfast, explained', excerpt: 'Where every ingredient on your plate comes from.', content: 'Eggs from our hens, honey from the hives behind the shearing shed, and bread baked in the old coal stove.', cover: 'art:plate:post2', author: 'Annelie' },
  ],
});

export const altitude = defineTemplate({
  id: 'altitude', name: 'Altitude', tagline: 'Luxury city hotel', category: 'Hotels & Accommodation',
  description: 'A sleek urban hotel site with suites, rooftop dining, meetings & events and a booking engine.',
  industries: ['City hotel', 'Luxury hotel', 'Business hotel'], styles: ['Luxury', 'Dark', 'Minimal'], keywords: ['hotel', 'city hotel', 'luxury', 'suites', 'rooftop', 'business travel', 'conference'],
  features: ['bookings', 'forms', 'gallery'], defaultName: 'Altitude Hotel', premium: true, popularity: 72, addedAt: '2026-10-28',
  palette: ['#0B0D12', '#1E2430', '#8E99AE', '#E8E6E1', '#C9A86A'],
  theme: theme({ primary: '#0B0D12', accent: '#C9A86A', background: '#FAFAF8', surface: '#EDEBE6', text: '#0B0D12', headingFont: 'Cormorant Garamond', bodyFont: 'Montserrat', radius: 'none' }),
  globalStyles: { buttonStyle: 'sharp', headingScale: 1.22, sectionSpacing: 1.2, customCss: '& .ewd-btn{text-transform:uppercase;letter-spacing:.14em;font-size:12px}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'dark', cta: ['Reserve', '/book'] }),
      hero({ layout: 'framed', eyebrow: 'Twenty-four floors above the city', title: 'Elevated, in every sense.', sub: 'Suites with floor-to-ceiling views, a rooftop restaurant and service that anticipates.', primary: ['Reserve a suite', '/book'], secondary: ['Discover', '/suites'], image: 'art:skyline:hero:1600x900' }, { full: true, pad: 'md', bg: 'dark' }),
      stats([['124', 'Suites'], ['24', 'Floors'], ['1', 'Rooftop restaurant'], ['24/7', 'Concierge']], { variant: 'divided' }, { bg: 'dark' }),
      bento({ title: 'The Altitude experience', items: [['Skyline suites', 'Panoramic glass and Italian marble.', 'art:interior:b1', 'large'], ['Rooftop at 24', 'Modern grill with the city at your feet.', 'art:plate:b2', 'tall'], ['The spa', 'Infinity pool and steam rooms.', 'art:spa:b3', 'wide'], ['Meetings', 'Boardrooms for 8 to 200.', '', 'small']] }),
      quotes([['Faultless. From the arrival to the view, everything felt considered.', 'Condé Traveller', '']], { variant: 'spotlight', avatars: false }, { bg: 'muted' }),
      cta({ variant: 'image', title: 'Dinner on the 24th floor', text: 'Reservations recommended.', button: ['Book a table', '/contact'], image: 'art:skyline:cta:1600x700' }),
      footer({ variant: 'columns', tagline: 'A luxury hotel in the heart of the city.', socials: ['Instagram', 'LinkedIn'] }),
    ]),
    page('Suites', '/suites', [
      nav({ variant: 'dark', cta: ['Reserve', '/book'] }),
      header('Suites', 'From R4,500 per night.', { layout: 'cover', image: 'art:interior:s:1600x700' }),
      pricing({ plans: [{ name: 'City Suite', price: 'R4,500', period: '/night', features: ['48 m²', 'King bed', 'City view'], cta: ['Reserve', '/book'] }, { name: 'Skyline Suite', price: 'R7,200', period: '/night', features: ['72 m²', 'Corner views', 'Soaking tub', 'Club lounge access'], featured: true, cta: ['Reserve', '/book'] }, { name: 'Penthouse', price: 'R18,000', period: '/night', features: ['210 m²', 'Private terrace', 'Butler service'], cta: ['Reserve', '/book'] }] }),
      footer({ tagline: 'A luxury hotel in the heart of the city.', socials: ['Instagram', 'LinkedIn'] }),
    ]),
    page('Meetings & events', '/events', [
      nav({ variant: 'dark', cta: ['Reserve', '/book'] }),
      header('Meetings & events', 'Six venues, one dedicated events team.'),
      features({ variant: 'list', items: [['—', 'The Summit Ballroom', 'Up to 200 guests, banquet or theatre.'], ['—', 'Boardrooms', 'Four private boardrooms seating 8–20.'], ['—', 'Rooftop terrace', 'Cocktail functions for 120.']] }),
      contact({ title: 'Request a proposal', fields: [['Name', 'text', true], ['Company', 'text', false], ['Email', 'email', true], ['Date & guests', 'text', true], ['Details', 'textarea', false]], form: 'Events proposal', submit: 'Request proposal' }, { bg: 'muted' }),
      footer({ tagline: 'A luxury hotel in the heart of the city.', socials: ['Instagram', 'LinkedIn'] }),
    ]),
    page('Book', '/book', [nav({ variant: 'dark' }), booking('Reserve your suite', 'room'), footer({ tagline: 'A luxury hotel in the heart of the city.', socials: ['Instagram', 'LinkedIn'] })]),
    page('Contact', '/contact', [nav({ variant: 'dark' }), contact({ title: 'Concierge', text: 'Restaurant bookings, transfers and special requests.' }), footer({ tagline: 'A luxury hotel in the heart of the city.', socials: ['Instagram', 'LinkedIn'] })]),
  ],
  navExclude: ['/book', '/contact'],
  business: { services: [room('City Suite', 4500, 60, '48 m², king bed.', 1500), room('Skyline Suite', 7200, 40, 'Corner suite with club access.', 2400), room('Penthouse', 18000, 2, 'Private terrace and butler.', 6000)] },
});

// ============ TRAVEL & TOURISM ============
const TOUR_FIELDS = [
  { key: 'title', label: 'Tour', type: 'text' as const }, { key: 'image', label: 'Photo', type: 'image' as const }, { key: 'price', label: 'Price from', type: 'number' as const },
  { key: 'type', label: 'Type', type: 'select' as const, options: ['Safari', 'Coast', 'City', 'Adventure', 'Culture'] }, { key: 'duration', label: 'Duration', type: 'text' as const }, { key: 'description', label: 'Description', type: 'longtext' as const },
];
const tour = (title: string, type: string, price: number, duration: string, image: string, description: string) => ({ title, type, price, duration, image, description });

export const wander = defineTemplate({
  id: 'wander-africa', name: 'Wander', tagline: 'Safari & tour operator', category: 'Travel & Tourism',
  description: 'An immersive tour-operator site with filterable tours, enquiry on every itinerary, guide profiles and reviews.',
  industries: ['Tour operator', 'Safari', 'Travel'], styles: ['Organic', 'Editorial'], keywords: ['safari', 'tours', 'tour operator', 'travel', 'wildlife', 'game drive', 'adventure', 'tourism'],
  features: ['listings', 'forms', 'gallery'], defaultName: 'Wander Africa', featured: true, popularity: 84, addedAt: '2026-09-18',
  palette: ['#2A2116', '#7A5A2E', '#E3C48D', '#F6EEDC', '#C1652F'],
  theme: theme({ primary: '#2A2116', accent: '#C1652F', background: '#FCF8F0', surface: '#F2E7D2', text: '#2A2116', headingFont: 'Syne', bodyFont: 'Karla', radius: 'md' }),
  globalStyles: { buttonStyle: 'solid', headingScale: 1.05, customCss: '& .ewd-h1,& .ewd-h2{font-weight:700;letter-spacing:-.03em}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'minimal', cta: ['Plan my trip', '/contact'] }),
      hero({ layout: 'cover', eyebrow: 'Small groups · Expert guides', title: 'Go further into wild Africa.', sub: 'Safaris, coastal journeys and cultural tours designed by people who were born here.', primary: ['Explore tours', '/tours'], secondary: ['Plan a private trip', '/contact'], image: 'art:photo:hero:1600x900' }, { full: true }),
      stats([['18', 'Years guiding'], ['9,000+', 'Travellers'], ['4.97', 'Average rating'], ['1%', 'Of revenue to conservation']], { variant: 'divided' }),
      collection('tours', 'Most-loved journeys', { layout: 'grid', enquiry: true }, { bg: 'muted' }),
      about({ variant: 'overlap', eyebrow: 'Responsible travel', title: 'Travel that gives back', text: 'We partner with community-owned lodges, employ local guides and contribute to anti-poaching units in every reserve we visit.', image: 'art:mountain:about', cta: ['Our commitments', '/about'] }),
      quotes([['Our guide could read the bush like a book. We saw the Big Five in two days.', 'Hannah & Tom', 'UK'], ['Flawless planning and unforgettable moments.', 'Rui M.', 'Portugal'], ['Life-changing. Already planning our return.', 'Ama K.', 'Ghana']], { variant: 'marquee' }, { bg: 'dark' }),
      cta({ variant: 'split', title: 'Dreaming of a private safari?', text: 'Tell us your dates and wishlist — we’ll design it around you.', button: ['Start planning', '/contact'] }),
      footer({ variant: 'columns', tagline: 'Small-group and private tours across Southern Africa.', socials: ['Instagram', 'YouTube', 'Facebook'] }),
    ]),
    page('Tours', '/tours', [nav({ variant: 'minimal', cta: ['Plan my trip', '/contact'] }), header('All tours', 'Filter by type and enquire about dates.', { layout: 'cover', image: 'art:mountain:th:1600x700' }), collection('tours', 'Tours', { filter: 'type', filters: true, enquiry: true }), footer({ tagline: 'Small-group and private tours across Southern Africa.', socials: ['Instagram', 'YouTube', 'Facebook'] })]),
    page('About', '/about', [nav({ variant: 'minimal', cta: ['Plan my trip', '/contact'] }), header('About Wander', 'Locally owned since 2008.'), team([['Sibusiso Mahlangu', 'Founder & Head Guide'], ['Anja Kruger', 'Trip Designer'], ['Tumelo Seleka', 'Field Guide'], ['Grace Okafor', 'Guest Experience']]), footer({ tagline: 'Small-group and private tours across Southern Africa.', socials: ['Instagram'] })]),
    page('Contact', '/contact', [nav({ variant: 'minimal' }), contact({ title: 'Plan your journey', text: 'Share a few details and a trip designer will send ideas within 48 hours.', fields: [['Name', 'text', true], ['Email', 'email', true], ['Travel dates', 'text', false], ['Number of travellers', 'text', false], ['What would you love to experience?', 'textarea', true]], submit: 'Send my wishlist', form: 'Trip enquiry' }), footer({ tagline: 'Small-group and private tours across Southern Africa.', socials: ['Instagram'] })]),
  ],
  business: { collections: [{ name: 'Tours', slug: 'tours', fields: TOUR_FIELDS, items: [
    tour('Kruger Big Five Safari', 'Safari', 18500, '4 days', 'art:photo:t1', 'Game drives, bush walks and sundowners in the Greater Kruger.'),
    tour('Garden Route Explorer', 'Coast', 14900, '6 days', 'art:beach:t2', 'Forests, lagoons and whale watching along the Garden Route.'),
    tour('Cape Town Highlights', 'City', 6200, '3 days', 'art:mountain:t3', 'Table Mountain, Cape Point and the winelands.'),
    tour('Okavango Delta by Mokoro', 'Adventure', 32500, '5 days', 'art:photo:t4', 'Glide through the Delta in traditional dugout canoes.'),
    tour('Soweto & Freedom Trail', 'Culture', 2900, '1 day', 'art:skyline:t5', 'A powerful journey through history with local storytellers.'),
    tour('Drakensberg Hiking', 'Adventure', 8900, '4 days', 'art:mountain:t6', 'Amphitheatre trails, rock art and mountain lodges.'),
  ] }] },
});

export const islandEscapes = defineTemplate({
  id: 'island-escapes', name: 'Island Escapes', tagline: 'Travel agency & holiday packages', category: 'Travel & Tourism',
  description: 'A bright travel-agency site with destination tiles, all-inclusive package pricing and a newsletter for deals.',
  industries: ['Travel agency', 'Holiday packages'], styles: ['Playful', 'Bold'], keywords: ['travel agency', 'holiday', 'holidays', 'packages', 'island', 'mauritius', 'flights', 'honeymoon'],
  features: ['pricing', 'forms', 'newsletter'], defaultName: 'Island Escapes', popularity: 70, addedAt: '2026-10-22',
  palette: ['#0A3D62', '#1E88B6', '#7DD3E8', '#FFF8EC', '#FF7A59'],
  theme: theme({ primary: '#0A3D62', accent: '#FF7A59', background: '#FFFFFF', surface: '#EAF7FB', text: '#0A2A40', headingFont: 'Poppins', bodyFont: 'Poppins', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.02, customCss: '& .ewd-h1{font-weight:700}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Get a quote', '/contact'] }),
      hero({ layout: 'split', eyebrow: 'Flights + hotel + transfers', title: 'Your island holiday, sorted.', sub: 'All-inclusive packages to Mauritius, Zanzibar, the Seychelles and beyond — planned by real travel experts.', primary: ['See packages', '/packages'], secondary: ['Talk to an agent', '/contact'], image: 'art:beach:hero', shape: 'blob' }),
      bento({ title: 'Where to next?', items: [['Mauritius', 'Turquoise lagoons, from R18,990 pp.', 'art:beach:d1', 'large'], ['Zanzibar', 'Spice island, from R16,500 pp.', 'art:beach:d2', 'tall'], ['Seychelles', 'Granite beaches, from R29,900 pp.', 'art:mountain:d3', 'wide'], ['Maldives', 'Over-water villas.', '', 'small']] }),
      features({ variant: 'cards', title: 'Why book with us', items: [['💰', 'Best-price promise', 'We match any like-for-like quote.'], ['🛟', '24/7 support', 'A real person on WhatsApp, wherever you are.'], ['✈️', 'IATA accredited', 'Your money is protected.']] }, { bg: 'muted' }),
      newsletter('Secret deals, weekly', 'Last-minute specials and honeymoon offers you won’t find online.', 'Send me deals', { bg: 'primary' }),
      footer({ variant: 'compact', socials: ['Instagram', 'Facebook', 'TikTok'] }),
    ]),
    page('Packages', '/packages', [
      nav({ variant: 'floating', cta: ['Get a quote', '/contact'] }),
      header('Holiday packages', 'Prices per person sharing, including flights from Johannesburg.'),
      pricing({ plans: [{ name: 'Zanzibar Beach Week', price: 'R16,500', period: 'pp · 7 nights', features: ['Return flights', '4★ beachfront resort', 'Breakfast & dinner', 'Airport transfers'], cta: ['Enquire', '/contact'] }, { name: 'Mauritius All-Inclusive', price: 'R18,990', period: 'pp · 7 nights', features: ['Return flights', '5★ resort', 'All meals & drinks', 'Water sports', 'Transfers'], featured: true, cta: ['Enquire', '/contact'] }, { name: 'Seychelles Honeymoon', price: 'R29,900', period: 'pp · 8 nights', features: ['Return flights', 'Two islands', 'Ocean-view villa', 'Couples spa treatment'], cta: ['Enquire', '/contact'] }] }),
      faq([['Can I pay in instalments?', 'Yes — secure your trip with a deposit and pay the balance monthly.'], ['Do I need a visa?', 'South African passport holders don’t need a visa for Mauritius, Zanzibar or the Seychelles.']], 'FAQs', { bg: 'muted' }),
      footer({ variant: 'compact', socials: ['Instagram', 'Facebook', 'TikTok'] }),
    ]),
    page('Contact', '/contact', [nav({ variant: 'floating' }), contact({ title: 'Get a free quote', fields: [['Name', 'text', true], ['Email', 'email', true], ['Phone', 'tel', true], ['Destination', 'text', false], ['Dates & travellers', 'textarea', false]], submit: 'Get my quote', form: 'Quote request' }), footer({ variant: 'compact', socials: ['Instagram'] })]),
  ],
});

export const urbanTrails = defineTemplate({
  id: 'urban-trails', name: 'Urban Trails', tagline: 'City tours & experiences', category: 'Travel & Tourism',
  description: 'A bold, energetic site for walking tours and experiences with ticketed events, reviews and a meeting-point FAQ.',
  industries: ['Walking tours', 'Experiences', 'Activities'], styles: ['Bold', 'Playful'], keywords: ['walking tour', 'city tour', 'experiences', 'food tour', 'activities', 'tickets', 'things to do'],
  features: ['events', 'forms'], defaultName: 'Urban Trails', popularity: 58, addedAt: '2026-11-10',
  palette: ['#1A1A1A', '#FF4F2E', '#FFD23F', '#FFF9EB', '#2E5BFF'],
  theme: theme({ primary: '#1A1A1A', accent: '#FF4F2E', background: '#FFF9EB', surface: '#FFEFC2', text: '#1A1A1A', headingFont: 'Archivo Black', bodyFont: 'Archivo', radius: 'md' }),
  globalStyles: { buttonStyle: 'solid', headingScale: 0.95, customCss: '& .ewd-h1,& .ewd-h2{text-transform:uppercase;letter-spacing:-.01em} & .ewd-btn{box-shadow:4px 4px 0 #1A1A1A!important;border:2px solid #1A1A1A}' },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Book a tour', '/tours'] }),
      hero({ layout: 'centered', eyebrow: 'Rated #1 experience in the city', title: 'See the city like a local.', sub: 'Street food, street art and stories you won’t find in a guidebook. Two-hour walking tours, daily.', primary: ['Book a tour', '/tours'], secondary: ['How it works', '/faq'], image: 'art:skyline:hero:1600x700' }),
      marquee(['Street food crawl', 'Graffiti & murals', 'History by night', 'Craft beer trail'], { sep: '★', speed: 22 }, { bg: 'accent' }),
      events('Upcoming tours', 'Small groups of max 12. Tickets include tastings.', 4),
      features({ variant: 'cards', title: 'Why people love us', items: [['🌮', 'Tastings included', 'Five stops, five local bites.'], ['🎨', 'Hidden spots', 'Rooftops, alleys and studios.'], ['👟', 'Easy walking', 'Under 3 km, step-free routes available.']] }, { bg: 'muted' }),
      quotes([['Best two hours of our whole trip!', 'Lena', 'Germany'], ['Our guide was hilarious and the food was incredible.', 'Mike', 'USA']], { variant: 'cards' }),
      footer({ variant: 'compact', socials: ['Instagram', 'TikTok'] }),
    ]),
    page('Tours', '/tours', [nav({ cta: ['Book a tour', '/tours'] }), header('Book a tour', 'Pick a date and grab your tickets.'), events('All tours', '', 12), footer({ variant: 'compact', socials: ['Instagram', 'TikTok'] })]),
    page('FAQ', '/faq', [nav({ cta: ['Book a tour', '/tours'] }), header('Good to know'), faq([['Where do we meet?', 'Outside the City Hall steps — look for the orange flag.'], ['What if it rains?', 'Tours run rain or shine. We provide ponchos.'], ['Are kids welcome?', 'Yes! Under 12s go free.'], ['Can I book a private tour?', 'Absolutely — send us a message.']]), contact({ title: 'Private & group bookings', form: 'Private tour' }, { bg: 'muted' }), footer({ variant: 'compact', socials: ['Instagram', 'TikTok'] })]),
  ],
  business: { events: [
    { title: 'Street Food Crawl', description: 'Five tastings across the old quarter.', start: '{{date:+3:11:00}}', end: '{{date:+3:13:30}}', venue: 'City Hall steps', image: 'art:food:e1', tickets: [{ name: 'Adult', price: 450, quantity: 12 }, { name: 'Child (under 12)', price: 0, quantity: 4 }], rsvpOnly: false, status: 'published' },
    { title: 'Murals & Makers', description: 'Street art and studio visits.', start: '{{date:+5:15:00}}', end: '{{date:+5:17:00}}', venue: 'City Hall steps', image: 'art:pattern:e2', tickets: [{ name: 'Adult', price: 350, quantity: 12 }], rsvpOnly: false, status: 'published' },
    { title: 'History by Night', description: 'Lantern-lit stories of the city.', start: '{{date:+6:19:00}}', end: '{{date:+6:21:00}}', venue: 'Old Library', image: 'art:skyline:e3', tickets: [{ name: 'Adult', price: 380, quantity: 12 }], rsvpOnly: false, status: 'published' },
  ] },
});

export const HOSPITALITY_TEMPLATES = [smokeSalt, morningRitual, verde, driftwood, karooHouse, altitude, wander, islandEscapes, urbanTrails];
