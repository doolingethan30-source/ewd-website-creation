import { PREMIUM_CSS, about, bento, blog, booking, collection, contact, cta, defineTemplate, events, faq, features, footer, gallery, header, hero, image, marquee, nav, newsletter, page, photo, pricing, products, quotes, stats, team, text, theme } from '../dsl';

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
  description: 'A cinematic, candle-lit restaurant site: full-bleed fire photography, an editorial story, a filterable menu, private dining and live table reservations.',
  industries: ['Restaurant', 'Steakhouse', 'Grill'], styles: ['Dark', 'Luxury', 'Editorial'], keywords: ['restaurant', 'grill', 'steakhouse', 'braai', 'fine dining', 'dinner', 'bistro', 'bar'],
  features: ['menu', 'bookings', 'gallery', 'forms'], defaultName: 'Smoke & Salt', featured: true, popularity: 96, addedAt: '2026-11-20',
  palette: ['#0D0A08', '#2A1D15', '#C8803F', '#1A130F', '#E9A55E'],
  theme: theme({ primary: '#120D0A', accent: '#D98B43', background: '#0F0B09', surface: '#1A1310', text: '#F2E8DC', headingFont: 'Cormorant Garamond', bodyFont: 'Manrope', radius: 'none' }),
  globalStyles: { buttonStyle: 'sharp', headingScale: 1.18, sectionSpacing: 1.15, customCss: PREMIUM_CSS + '& .ewd-h1,& .ewd-h2{font-weight:500;letter-spacing:-.01em}& .ewd-h1 em,& .ewd-h1{font-style:italic}& .ewd-eyebrow{color:var(--c-accent)}& .ewd-ratio img{filter:saturate(.92) contrast(1.05)}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'minimal', cta: ['Reserve', '/reserve'] }),
      hero({ layout: 'cover', eyebrow: 'Open fire · Dry-aged · Local', title: 'Cooked over flame. Served with soul.', sub: 'A wood-fired kitchen{{at}} — ironwood embers, ethically farmed meat, coastal fish and the season’s vegetables.', primary: ['Reserve a table', '/reserve'], secondary: ['See the menu', '/menu'], image: photo('1558030089-02acba3c214e', 2000) }, { full: true, overlay: 0.62 }),
      marquee(['Ironwood hearth', 'Dry-aged in-house', 'Small Cape producers', 'Open Tue–Sun', 'Private dining for 16']),
      about({ variant: 'split', eyebrow: 'The kitchen', title: 'Our fire never goes out.', text: 'Every plate at {{name}} passes through a hand-built hearth that burns from noon until the last order leaves the pass. We cook simply and let smoke, salt and time do the rest.', image: photo('1558030018-d461fe79233e', 1200, 1500), side: 'right', shape: 'portrait', cta: ['Our story', '/story'] }, { pad: 'xl' }),
      bento({ eyebrow: 'Inside', title: 'An evening at the hearth', items: [['Counter seats', 'Watch the chefs work the coals.', photo('1709548145082-04d0cde481d4', 1400), 'large'], ['Dry-aging room', 'Beef aged 28 to 45 days.', photo('1588168333986-5078d3ae3976', 900), 'tall'], ['The cellar', '300 labels from small producers.', photo('1469234496837-d0101f54be3e', 900), 'small'], ['After dark', 'Cocktails until late.', photo('1531973968078-9bb02785f13d', 900), 'small']] }, { bg: 'muted' }),
      collection('menu', 'Signature plates', { sub: 'A taste of tonight — the full menu changes with the supply.', layout: 'list', enquiry: false }, { width: 'narrow' }),
      gallery({ variant: 'carousel', images: [[photo('1706650616334-97875fae8521', 1400), 'Rib-eye, asparagus, red wine jus'], [photo('1644704265419-96ddaf628e71', 1400), 'Lamb, coal-roasted vegetables'], [photo('1615937657715-bc7b4b7962c1', 1400), 'From the cast iron'], [photo('1712746785126-e9f28b5b3cc0', 1400), 'Tasting menu']] }, { pad: 'md' }),
      cta({ variant: 'image', title: 'Tables fill fast on weekends.', text: 'Reserve online in seconds — we’ll hold your table for 15 minutes.', button: ['Reserve a table', '/reserve'], image: photo('1701722952679-beffce26d77a', 2000) }),
      footer({ variant: 'wordmark', tagline: 'Wood-fired kitchen & bar.', socials: ['Instagram'] }),
    ]),
    page('Menu', '/menu', [
      nav({ variant: 'minimal', cta: ['Reserve', '/reserve'] }),
      header('The menu', 'Changes with the seasons and the supply.', { layout: 'cover', image: photo('1600891964092-4316c288032e', 2000), eyebrow: 'À la carte' }, { overlay: 0.6 }),
      collection('menu', 'Tonight', { layout: 'list', filter: 'section', filters: true, enquiry: false }, { width: 'narrow' }),
      cta({ variant: 'center', title: 'Dietary needs?', text: 'Tell us when you book and the kitchen will look after you.', button: ['Reserve', '/reserve'] }, { bg: 'muted' }),
      footer({ variant: 'wordmark', tagline: 'Wood-fired kitchen & bar.', socials: ['Instagram'] }),
    ]),
    page('Our story', '/story', [
      nav({ variant: 'minimal', cta: ['Reserve', '/reserve'] }),
      header('Our story', 'A restaurant built around a fire.', { layout: 'editorial', image: photo('1546964124-0cce460f38ef', 1600), eyebrow: 'Since {{year}}' }),
      text('Fire, then everything else', 'We wanted a kitchen with nowhere to hide. No gas, no shortcuts — just a hearth, good wood and produce from farmers we know by name. Replace this with the real story of how {{name}} began.', { width: 'narrow', pad: 'xl', align: 'center' }),
      features({ variant: 'numbered', title: 'What we believe', items: [['', 'Cook with fire', 'Every dish touches the coals — even dessert.'], ['', 'Buy whole', 'Whole animals, whole fish. Nothing wasted.'], ['', 'Know the farmer', 'Short supply chains, real relationships.']] }, { bg: 'muted' }),
      image(photo('1652195960911-c9f55224bd89', 2000), 'The dining room', 'full', { pad: 'none' }),
      footer({ variant: 'wordmark', tagline: 'Wood-fired kitchen & bar.', socials: ['Instagram'] }),
    ]),
    page('Private dining', '/private-dining', [
      nav({ variant: 'minimal', cta: ['Reserve', '/reserve'] }),
      header('Private dining', 'Birthdays, board dinners and celebrations for up to 16 guests.', { layout: 'cover', image: photo('1650490632010-e18cbb694dd1', 2000) }, { overlay: 0.55 }),
      features({ variant: 'minimal', items: [['—', 'Set menus', 'Three to six courses, built with the chef.'], ['—', 'Wine pairing', 'Matched by our sommelier.'], ['—', 'Exclusive use', 'The cellar room is yours for the night.']] }),
      contact({ title: 'Plan your event', fields: [['Name', 'text', true], ['Email', 'email', true], ['Date', 'text', true], ['Guests', 'text', true], ['Tell us more', 'textarea', false]], submit: 'Send enquiry', form: 'Private dining' }, { bg: 'muted' }),
      footer({ variant: 'wordmark', tagline: 'Wood-fired kitchen & bar.', socials: ['Instagram'] }),
    ]),
    page('Reserve', '/reserve', [
      nav({ variant: 'minimal' }),
      booking('Reserve a table', 'table', 'Tuesday to Sunday, 12:00–22:00. Tables are held for 15 minutes.'),
      footer({ variant: 'wordmark', tagline: 'Wood-fired kitchen & bar.', socials: ['Instagram'] }),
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
      hero({ layout: 'split', eyebrow: 'Roasted here, every Tuesday', title: 'Good coffee, slow mornings.', sub: 'Single-origin espresso, flaky pastries and a sunny corner table{{at}}. Open daily from 6:30.', primary: ['See the menu', '/menu'], secondary: ['Order beans', '/shop'], image: photo('1509042239860-f550ce710b93', 1600), shape: 'circle' }),
      marquee(['Flat white', 'Cardamom bun', 'Cold brew', 'Sourdough toast', 'Matcha latte', 'Almond croissant'], { sep: '☕', speed: 30 }, { bg: 'accent' }),
      features({ variant: 'cards', title: 'Made with care', items: [['☕', 'Roasted in-house', 'Small-batch roasting means every cup is fresh.'], ['🥐', 'Baked at 4am', 'Croissants, buns and loaves straight from our oven.'], ['🌱', 'Plant milks, no extra cost', 'Oat, almond and soy — always free.']] }),
      about({ title: 'A neighbourhood living room', text: 'We opened {{name}} because our street needed a place to slow down. Bring a book, meet a friend, or just watch the world go by with a proper cup.', image: photo('1542372147193-a7aca54189cd', 1600), shape: 'arch', side: 'right' }, { bg: 'muted' }),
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
    { name: 'House Espresso Blend 250g', price: 145, description: 'Chocolate, caramel and red apple.', image: photo('1447933601403-0c6688de566e', 1000), category: 'Coffee', variantLabel: 'Grind', variants: [{ id: 'wb', name: 'Whole bean', price: 145, stock: 30 }, { id: 'fp', name: 'Plunger', price: 145, stock: 30 }, { id: 'es', name: 'Espresso', price: 145, stock: 30 }] },
    { name: 'Ethiopia Yirgacheffe 250g', price: 175, description: 'Jasmine, bergamot, peach.', image: photo('1495474472287-4d71bcdd2085', 1000), category: 'Coffee' },
    { name: 'Coffee subscription', price: 320, description: 'Two bags of our roaster’s choice every month.', image: photo('1511920170033-f8396924c348', 1000), category: 'Coffee', type: 'subscription', interval: 'month' },
    { name: 'Ceramic cup', price: 220, description: 'Hand-thrown by a local potter.', image: photo('1541167760496-1628856ab772', 1000), category: 'Merch' },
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
      hero({ layout: 'collage', eyebrow: '100% plant-based', title: 'Food that makes you feel good.', sub: 'Colourful bowls, cold-pressed juices and catering that converts the sceptics.', primary: ['See the menu', '/menu'], secondary: ['Book catering', '/catering'], image: photo('1625862692743-3f57873bb37c', 1000), image2: photo('1631303494240-7c3bc6bd8c03', 1000), image3: photo('1623123726825-6e3487e7a15e', 1000) }),
      stats([['0', 'Animal products'], ['90%', 'Locally grown'], ['Compostable', 'Packaging']], { variant: 'cards' }),
      collection('menu', 'Bowls of the moment', { layout: 'grid', enquiry: false }, { bg: 'muted' }),
      about({ variant: 'banner', title: 'From farm to bowl in 48 hours', text: 'We buy direct from three organic farms within 80 km. What arrives on Monday is on your plate by Wednesday — no cold storage, no compromise.', image: photo('1515668166700-4c11137632fc', 1000) }),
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
      hero({ layout: 'cover', eyebrow: 'Barefoot luxury on the coast', title: 'Wake up to the sound of the sea.', sub: 'Twenty-two rooms a few steps from the sand, with sunrise breakfasts and a pool that faces the waves.', primary: ['Check availability', '/book'], secondary: ['Explore rooms', '/rooms'], image: photo('1672841828459-bc913fdcd995', 1600) }, { full: true }),
      features({ variant: 'minimal', title: 'Your stay includes', items: [['🌅', 'Ocean views', 'Every room faces the sea.'], ['🍳', 'Breakfast on the deck', 'Cooked to order, served until 11.'], ['🏄', 'Surf & SUP', 'Boards and wetsuits on the house.'], ['🧖', 'Spa', 'Massages in the dunes.']] }),
      about({ variant: 'overlap', eyebrow: 'The hotel', title: 'Built from salvaged wood and sea air', text: 'A family-run hotel where days drift by: long breakfasts, afternoon swims, sundowners on the deck. We’ve kept things simple and beautiful so you can switch off.', image: photo('1502005097973-6a7082348e28', 1600) }, { bg: 'muted' }),
      gallery({ variant: 'carousel', title: 'Life at Driftwood', images: [[photo('1586500036706-41963de24d8b', 1000), 'The deck'], [photo('1616047006789-b7af5afb8c20', 1000), 'Ocean suite'], [photo('1518133683791-0b9de5a055f0', 1000), 'Breakfast'], [photo('1561571994-3c61c554181a', 1000), 'Sunset walks'], [photo('1515377905703-c4788e51af15', 1000), 'The spa']] }),
      quotes([['Honestly the most relaxing place we have ever stayed. The staff made our anniversary unforgettable.', 'Thandeka & Luke', 'Stayed in March'], ['Waking up to whales breaching from bed. Magical.', 'Marie L.', 'Stayed in August']], { variant: 'spotlight' }),
      cta({ variant: 'boxed', title: 'Midweek escape — 3 nights for 2', text: 'Stay Sunday to Thursday and your third night is on us.', button: ['Book now', '/book'] }),
      footer({ variant: 'columns', tagline: 'A barefoot hotel by the sea.', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Rooms', '/rooms', [
      nav({ variant: 'floating', cta: ['Book your stay', '/book'] }),
      header('Rooms & suites', 'Rates per room per night, breakfast included.', { layout: 'cover', image: photo('1600210491892-03d54c0aaf87', 1000) }),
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
      bento({ items: [['Whale watching', 'June to November, right from the deck.', photo('1541417904950-b855846fe074', 1000), 'large'], ['Surf lessons', 'Beginners welcome.', photo('1546536582-cdabb1daf509', 1000), 'tall'], ['Dune massages', '60 or 90 minutes.', '', 'small'], ['Seafood braai', 'Every Saturday night.', '', 'small']] }),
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
  description: 'An editorial farm-stay site with sweeping landscape photography, room showcase with live booking, local experiences and a journal.',
  industries: ['Guesthouse', 'B&B', 'Farm stay'], styles: ['Editorial', 'Warm', 'Classic'], keywords: ['guesthouse', 'guest house', 'b&b', 'bed and breakfast', 'farm stay', 'karoo', 'country', 'cottage', 'lodge'],
  features: ['bookings', 'blog', 'gallery'], defaultName: 'The Karoo House', featured: true, popularity: 91, addedAt: '2026-11-20',
  palette: ['#32241C', '#9A5B34', '#E6CBA4', '#F8F1E6', '#B8692F'],
  theme: theme({ primary: '#32241C', accent: '#B5652F', background: '#FBF6EE', surface: '#F1E6D6', text: '#2B2019', headingFont: 'Cormorant Garamond', bodyFont: 'Karla', radius: 'sm' }),
  globalStyles: { buttonStyle: 'solid', headingScale: 1.2, sectionSpacing: 1.1, customCss: PREMIUM_CSS + '& .ewd-h1,& .ewd-h2{font-weight:500;letter-spacing:-.01em}& .ewd-h1{font-style:italic}& .ewd-ratio img{filter:sepia(.08) saturate(1.05)}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'centered', cta: ['Book your stay', '/book'] }),
      hero({ layout: 'cover', eyebrow: 'A farm stay in the Great Karoo', title: 'Where the sky does the talking.', sub: 'Three rooms, a shearer’s cottage and ten thousand stars{{at}}. Breakfast from the farm, silence included.', primary: ['Book your stay', '/book'], secondary: ['See the rooms', '/rooms'], image: photo('1546606140-a091bc3f6ad9', 2400) }, { full: true }),
      text('Slow down. Stay a while.', 'Our family has farmed this land for four generations. Today we share it with guests who want space, quiet and honest country food. Replace this with your own story.', { width: 'narrow', align: 'center', pad: 'xl' }),
      bento({ eyebrow: 'The rooms', title: 'Simple, beautiful, comfortable', items: [['The Blue Room', 'King bed, claw-foot bath and a fireplace.', photo('1790419683322-b08a7050c424', 1400), 'large'], ['Garden Room', 'Opens onto the rose garden.', photo('1776763255122-3d35e32aee64', 900), 'tall'], ['Shearer’s Cottage', 'Self-catering, sleeps four.', photo('1761757821641-3b347c034042', 900), 'small'], ['Farm breakfast', 'Eggs, honey and bread from the farm.', photo('1603122747359-ec6e6bd89c7c', 900), 'small']] }, { bg: 'muted' }),
      gallery({ variant: 'carousel', title: 'The land', images: [[photo('1645364512476-21a64c578ca6', 1600), 'The old camelthorn'], [photo('1584967315603-ee0b86917b69', 1600), 'The windmill at dusk'], [photo('1548275709-ae49cf37542f', 1600), 'The road in'], [photo('1610299738489-de1b7066aaec', 1600), 'The koppies']] }, { pad: 'xl' }),
      features({ variant: 'minimal', eyebrow: 'Experiences', title: 'Things to do (or not)', items: [['✶', 'Stargazing', 'Some of the darkest skies on earth — telescopes provided.'], ['〰', 'Farm walks', 'Follow the shepherd at sunrise.'], ['☕', 'Long breakfasts', 'Served on the stoep until 10:30.']] }),
      blog('From the journal', 2, { bg: 'muted' }),
      cta({ variant: 'image', title: 'Your room is waiting.', text: 'Book direct for the best rate.', button: ['Book your stay', '/book'], image: photo('1645364512519-5efd4cfaa1c6', 2000) }),
      footer({ variant: 'columns', tagline: 'Farm stay & guesthouse in the Karoo.', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Rooms', '/rooms', [
      nav({ variant: 'centered', cta: ['Book your stay', '/book'] }),
      header('Rooms', 'Every stay includes breakfast and starlight.', { layout: 'cover', image: photo('1776763255197-495b343d5a33', 2000) }),
      pricing({ plans: [{ name: 'Garden Room', price: 'R1 350', period: '/night', features: ['Queen bed', 'Opens onto the rose garden', 'Breakfast included'], cta: ['Book', '/book'] }, { name: 'The Blue Room', price: 'R1 650', period: '/night', features: ['King bed', 'Claw-foot bath', 'Fireplace', 'Breakfast included'], featured: true, cta: ['Book', '/book'] }, { name: 'Shearer’s Cottage', price: 'R2 400', period: '/night', features: ['Sleeps 4', 'Self-catering kitchen', 'Private braai'], cta: ['Book', '/book'] }] }),
      gallery({ variant: 'grid', images: [[photo('1790419683322-b08a7050c424', 1200)], [photo('1762255128166-22aa9b5a7084', 1200)], [photo('1557122764-dc9f8447fafb', 1200)]] }, { bg: 'muted' }),
      footer({ variant: 'columns', tagline: 'Farm stay & guesthouse in the Karoo.', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Our story', '/story', [
      nav({ variant: 'centered', cta: ['Book your stay', '/book'] }),
      header('Our story', 'Four generations on the same land.', { layout: 'editorial', image: photo('1587024991139-2fa513c1df33', 1600) }),
      about({ variant: 'split', title: 'From sheep farm to guesthouse', text: 'The old farmhouse was built in 1912. We restored it room by room, keeping the yellowwood floors and pressed-ceiling details. Replace this with the true history of your place.', image: photo('1667125095636-dce94dcbdd96', 1200, 1400), side: 'right' }),
      footer({ variant: 'columns', tagline: 'Farm stay & guesthouse in the Karoo.', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Journal', '/blog', [
      nav({ variant: 'centered', cta: ['Book your stay', '/book'] }),
      header('Journal', 'Notes from the farm.'),
      blog('All entries', 9),
      footer({ variant: 'columns', tagline: 'Farm stay & guesthouse in the Karoo.', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Book', '/book', [
      nav({ variant: 'centered' }),
      booking('Book your stay', 'room'),
      footer({ variant: 'columns', tagline: 'Farm stay & guesthouse in the Karoo.', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Contact', '/contact', [
      nav({ variant: 'centered', cta: ['Book your stay', '/book'] }),
      contact({ title: 'Get in touch', text: 'Questions about your stay, directions or group bookings — we’re happy to help.' }),
      footer({ variant: 'columns', tagline: 'Farm stay & guesthouse in the Karoo.', socials: ['Instagram', 'Facebook'] }),
    ]),
  ],
  navExclude: ['/book'],
  business: { services: [room('Garden Room', 1350, 2, 'Queen bed, breakfast included.'), room('The Blue Room', 1650, 1, 'King bed with fireplace.'), room('Shearer’s Cottage', 2400, 1, 'Self-catering, sleeps 4.')] },
  posts: [
    { title: 'A beginner’s guide to the Karoo night sky', excerpt: 'What to look for on a clear winter night.', content: 'Away from city lights, the Karoo offers some of the darkest skies on earth. Here is what to look for.', cover: photo('1645364512623-5f85e3e52ffc', 1200, 800), author: 'The hosts' },
    { title: 'Our farm breakfast, explained', excerpt: 'Where every ingredient on your plate comes from.', content: 'Eggs from our hens, honey from the hives behind the shearing shed, and bread baked in the old coal stove.', cover: photo('1603122747359-ec6e6bd89c7c', 1200, 800), author: 'The hosts' },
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
      hero({ layout: 'framed', eyebrow: 'Twenty-four floors above the city', title: 'Elevated, in every sense.', sub: 'Suites with floor-to-ceiling views, a rooftop restaurant and service that anticipates.', primary: ['Reserve a suite', '/book'], secondary: ['Discover', '/suites'], image: photo('1493134799591-2c9eed26201a', 1600) }, { full: true, pad: 'md', bg: 'dark' }),
      stats([['124', 'Suites'], ['24', 'Floors'], ['1', 'Rooftop restaurant'], ['24/7', 'Concierge']], { variant: 'divided' }, { bg: 'dark' }),
      bento({ title: 'The Altitude experience', items: [['Skyline suites', 'Panoramic glass and Italian marble.', photo('1615529182904-14819c35db37', 1000), 'large'], ['Rooftop at 24', 'Modern grill with the city at your feet.', photo('1519233991914-26a44330ccd7', 1000), 'tall'], ['The spa', 'Infinity pool and steam rooms.', photo('1519823551278-64ac92734fb1', 1000), 'wide'], ['Meetings', 'Boardrooms for 8 to 200.', '', 'small']] }),
      quotes([['Faultless. From the arrival to the view, everything felt considered.', 'Travel Journal', '']], { variant: 'spotlight', avatars: false }, { bg: 'muted' }),
      cta({ variant: 'image', title: 'Dinner on the 24th floor', text: 'Reservations recommended.', button: ['Book a table', '/contact'], image: photo('1535498730771-e735b998cd64', 1600) }),
      footer({ variant: 'columns', tagline: 'A luxury hotel in the heart of the city.', socials: ['Instagram', 'LinkedIn'] }),
    ]),
    page('Suites', '/suites', [
      nav({ variant: 'dark', cta: ['Reserve', '/book'] }),
      header('Suites', 'From R4,500 per night.', { layout: 'cover', image: photo('1615873968403-89e068629265', 1000) }),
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
      hero({ layout: 'cover', eyebrow: 'Small groups · Expert guides', title: 'Go further into wild Africa.', sub: 'Safaris, coastal journeys and cultural tours designed by people who were born here.', primary: ['Explore tours', '/tours'], secondary: ['Plan a private trip', '/contact'], image: photo('1693045625402-545cf309c5b1', 1600) }, { full: true }),
      stats([['18', 'Years guiding'], ['9,000+', 'Travellers'], ['4.97', 'Average rating'], ['1%', 'Of revenue to conservation']], { variant: 'divided' }),
      collection('tours', 'Most-loved journeys', { layout: 'grid', enquiry: true }, { bg: 'muted' }),
      about({ variant: 'overlap', eyebrow: 'Responsible travel', title: 'Travel that gives back', text: 'We partner with community-owned lodges, employ local guides and contribute to anti-poaching units in every reserve we visit.', image: photo('1695020967077-41bda90f1322', 1600), cta: ['Our commitments', '/about'] }),
      quotes([['Our guide could read the bush like a book. We saw the Big Five in two days.', 'Hannah & Tom', 'UK'], ['Flawless planning and unforgettable moments.', 'Rui M.', 'Portugal'], ['Life-changing. Already planning our return.', 'Ama K.', 'Ghana']], { variant: 'marquee' }, { bg: 'dark' }),
      cta({ variant: 'split', title: 'Dreaming of a private safari?', text: 'Tell us your dates and wishlist — we’ll design it around you.', button: ['Start planning', '/contact'] }),
      footer({ variant: 'columns', tagline: 'Small-group and private tours across Southern Africa.', socials: ['Instagram', 'YouTube', 'Facebook'] }),
    ]),
    page('Tours', '/tours', [nav({ variant: 'minimal', cta: ['Plan my trip', '/contact'] }), header('All tours', 'Filter by type and enquire about dates.', { layout: 'cover', image: photo('1586031489479-fab204a2cfb3', 1000) }), collection('tours', 'Tours', { filter: 'type', filters: true, enquiry: true }), footer({ tagline: 'Small-group and private tours across Southern Africa.', socials: ['Instagram', 'YouTube', 'Facebook'] })]),
    page('About', '/about', [nav({ variant: 'minimal', cta: ['Plan my trip', '/contact'] }), header('About Wander', 'Locally owned since 2008.'), team([['Sibusiso Mahlangu', 'Founder & Head Guide'], ['Anja Kruger', 'Trip Designer'], ['Tumelo Seleka', 'Field Guide'], ['Grace Okafor', 'Guest Experience']]), footer({ tagline: 'Small-group and private tours across Southern Africa.', socials: ['Instagram'] })]),
    page('Contact', '/contact', [nav({ variant: 'minimal' }), contact({ title: 'Plan your journey', text: 'Share a few details and a trip designer will send ideas within 48 hours.', fields: [['Name', 'text', true], ['Email', 'email', true], ['Travel dates', 'text', false], ['Number of travellers', 'text', false], ['What would you love to experience?', 'textarea', true]], submit: 'Send my wishlist', form: 'Trip enquiry' }), footer({ tagline: 'Small-group and private tours across Southern Africa.', socials: ['Instagram'] })]),
  ],
  business: { collections: [{ name: 'Tours', slug: 'tours', fields: TOUR_FIELDS, items: [
    tour('Kruger Big Five Safari', 'Safari', 18500, '4 days', photo('1553683700-cb04c63e144a', 1000), 'Game drives, bush walks and sundowners in the Greater Kruger.'),
    tour('Garden Route Explorer', 'Coast', 14900, '6 days', photo('1571043281665-9debfed10719', 1000), 'Forests, lagoons and whale watching along the Garden Route.'),
    tour('Cape Town Highlights', 'City', 6200, '3 days', photo('1547471080-7cc2caa01a7e', 1000), 'Table Mountain, Cape Point and the winelands.'),
    tour('Okavango Delta by Mokoro', 'Adventure', 32500, '5 days', photo('1535940360221-641a69c43bac', 1000), 'Glide through the Delta in traditional dugout canoes.'),
    tour('Soweto & Freedom Trail', 'Culture', 2900, '1 day', photo('1485871981521-5b1fd3805eee', 1000), 'A powerful journey through history with local storytellers.'),
    tour('Drakensberg Hiking', 'Adventure', 8900, '4 days', photo('1621139261252-27d1a67449f4', 1000), 'Amphitheatre trails, rock art and mountain lodges.'),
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
      hero({ layout: 'split', eyebrow: 'Flights + hotel + transfers', title: 'Your island holiday, sorted.', sub: 'All-inclusive packages to Mauritius, Zanzibar, the Seychelles and beyond — planned by real travel experts.', primary: ['See packages', '/packages'], secondary: ['Talk to an agent', '/contact'], image: photo('1551523713-c1473aa01d9f', 1600), shape: 'blob' }),
      bento({ title: 'Where to next?', items: [['Mauritius', 'Turquoise lagoons, from R18,990 pp.', photo('1432889490240-84df33d47091', 1000), 'large'], ['Zanzibar', 'Spice island, from R16,500 pp.', photo('1468413253725-0d5181091126', 1000), 'tall'], ['Seychelles', 'Granite beaches, from R29,900 pp.', photo('1646199805006-30626c687037', 1000), 'wide'], ['Maldives', 'Over-water villas.', '', 'small']] }),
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
      hero({ layout: 'centered', eyebrow: 'Rated #1 experience in the city', title: 'See the city like a local.', sub: 'Street food, street art and stories you won’t find in a guidebook. Two-hour walking tours, daily.', primary: ['Book a tour', '/tours'], secondary: ['How it works', '/faq'], image: photo('1534298261662-f8fdd25317db', 1600) }),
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
    { title: 'Street Food Crawl', description: 'Five tastings across the old quarter.', start: '{{date:+3:11:00}}', end: '{{date:+3:13:30}}', venue: 'City Hall steps', image: photo('1561429684-1ddb421f1654', 1000), tickets: [{ name: 'Adult', price: 450, quantity: 12 }, { name: 'Child (under 12)', price: 0, quantity: 4 }], rsvpOnly: false, status: 'published' },
    { title: 'Murals & Makers', description: 'Street art and studio visits.', start: '{{date:+5:15:00}}', end: '{{date:+5:17:00}}', venue: 'City Hall steps', image: 'art:pattern:e2', tickets: [{ name: 'Adult', price: 350, quantity: 12 }], rsvpOnly: false, status: 'published' },
    { title: 'History by Night', description: 'Lantern-lit stories of the city.', start: '{{date:+6:19:00}}', end: '{{date:+6:21:00}}', venue: 'Old Library', image: photo('1507961455425-0caef37ef6fe', 1000), tickets: [{ name: 'Adult', price: 380, quantity: 12 }], rsvpOnly: false, status: 'published' },
  ] },
});

export const HOSPITALITY_TEMPLATES = [smokeSalt, morningRitual, verde, driftwood, karooHouse, altitude, wander, islandEscapes, urbanTrails];
