import { PREMIUM_CSS, about, bento, blog, booking, contact, cta, defineTemplate, events, faq, features, footer, gallery, header, hero, image, logos, marquee, nav, newsletter, page, photo, pricing, products, quotes, stats, team, text, theme } from '../dsl';

const appt = (name: string, duration: number, price: number, description: string, deposit = 0) => ({ name, description, kind: 'appointment' as const, duration, price, deposit, capacity: 1, staffIds: [] as string[], schedule: [], bufferMinutes: 10, active: true });
const klass = (name: string, duration: number, price: number, capacity: number, schedule: [number, string][], description: string) => ({ name, description, kind: 'class' as const, duration, price, deposit: 0, capacity, staffIds: [], schedule: schedule.map(([day, time]) => ({ day, time })), bufferMinutes: 0, active: true });
const staff = (name: string, role: string) => ({ name, role, photo: `art:portrait:s${name}:400x400`, bio: '', hours: { 0: null, 1: ['08:00', '17:00'], 2: ['08:00', '17:00'], 3: ['08:00', '17:00'], 4: ['08:00', '17:00'], 5: ['08:00', '17:00'], 6: ['09:00', '13:00'] } as any });

// ============ FITNESS & WELLNESS ============
export const ironDistrict = defineTemplate({
  id: 'iron-district', name: 'Iron District', tagline: 'Gym & strength club', category: 'Fitness & Wellness',
  description: 'A loud, high-contrast gym site with gritty training photography, programme cards, live class booking, membership pricing, coaches and a free-trial offer.',
  industries: ['Gym', 'CrossFit', 'Strength training'], styles: ['Bold', 'Dark'], keywords: ['gym', 'fitness', 'crossfit', 'strength', 'personal trainer', 'bootcamp', 'training', 'workout'],
  features: ['bookings', 'pricing'], defaultName: 'Iron District', featured: true, popularity: 92, addedAt: '2026-11-20',
  palette: ['#0A0A0A', '#1C1C1C', '#5A5A5A', '#121212', '#FFD400'],
  theme: theme({ primary: '#0A0A0A', accent: '#FFD400', background: '#0C0C0C', surface: '#161616', text: '#F2F2F2', headingFont: 'Bebas Neue', bodyFont: 'Barlow Condensed', radius: 'none' }),
  globalStyles: { buttonStyle: 'sharp', headingScale: 1.35, customCss: PREMIUM_CSS + '& .ewd-h1,& .ewd-h2{text-transform:uppercase;letter-spacing:.01em;line-height:.92}& .ewd-btn{text-transform:uppercase;letter-spacing:.12em;font-weight:700}& .ewd-btn-primary{color:#0A0A0A}& .ewd-ratio img,& .ewd-bento-img img{filter:grayscale(.35) contrast(1.1)}& .ewd-bento-cell:hover .ewd-bento-img img{filter:none}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'dark', cta: ['Free trial', '/classes'] }),
      hero({ layout: 'cover', eyebrow: 'Strength · Conditioning · Community', title: 'Stronger every week.', sub: 'Coached classes, serious equipment and people who show up{{at}}. Your first week is on us.', primary: ['Claim your free week', '/classes'], secondary: ['See memberships', '/memberships'], image: photo('1517836357463-d25dfeac3438', 2200) }, { full: true }),
      marquee(['No contracts', 'Coached every session', 'Open 05:00–21:00', 'First week free'], { sep: '■' }, { bg: 'accent' }),
      bento({ eyebrow: 'Programmes', title: 'Train with purpose', items: [['Strength', 'Barbell programming for real, measurable progress.', photo('1605296867304-46d5465a13f1', 1400), 'large'], ['Conditioning', '45 minutes. Max effort.', photo('1758875569612-94d5e0f1a35f', 900), 'tall'], ['Boxing', 'Pads, bags and footwork.', photo('1526506118085-60ce8714f8c5', 900), 'small'], ['Open gym', 'Your session, our equipment.', photo('1689877020200-403d8542d95d', 900), 'small']] }, { pad: 'xl' }),
      about({ variant: 'banner', eyebrow: 'The floor', title: 'Built for lifting.', text: 'Competition plates, calibrated bars, sleds, rigs and plenty of space. Everything you need — nothing you don’t.', image: photo('1778828494354-9b717d36dc99', 2000) }),
      booking('This week’s classes', 'class', 'Book any class — your first week is free.', { bg: 'muted' }),
      cta({ variant: 'image', title: 'Your first week is free.', text: 'No card. No contract. Just show up.', button: ['Start today', '/classes'], image: photo('1772450014622-1c209d012c2e', 2000) }),
      footer({ variant: 'wordmark', tagline: 'Strength & conditioning club.', socials: ['Instagram', 'TikTok'] }),
    ]),
    page('Classes', '/classes', [
      nav({ variant: 'dark', cta: ['Free trial', '/classes'] }),
      header('Classes', 'Coached sessions for every level.', { layout: 'cover', image: photo('1761839258420-5c3e2f2e2a74', 2000) }),
      booking('Book a class', 'class', 'Your first week is free — choose any class.'),
      footer({ variant: 'wordmark', tagline: 'Strength & conditioning club.', socials: ['Instagram', 'TikTok'] }),
    ]),
    page('Memberships', '/memberships', [
      nav({ variant: 'dark', cta: ['Free trial', '/classes'] }),
      header('Memberships', 'Simple pricing. Cancel any time.'),
      pricing({ plans: [{ name: 'Open gym', price: 'R450', period: '/month', features: ['Open gym access', 'Free weights & machines', 'App programming'], cta: ['Join', '/contact'] }, { name: 'Unlimited', price: 'R750', period: '/month', features: ['All classes', 'Open gym', 'Monthly progress check-in', 'Bring a friend free'], featured: true, cta: ['Join', '/contact'] }, { name: 'Personal training', price: 'R1 800', period: '/month', features: ['4 one-on-one sessions', 'Custom programme', 'Nutrition guidance'], cta: ['Enquire', '/contact'] }] }),
      faq([['Is there a joining fee?', 'No joining fee and no contracts.'], ['Can I freeze my membership?', 'Yes — up to two months a year.'], ['I’m a beginner. Is that OK?', 'Absolutely. Every class is coached and scaled to you.']], 'Questions', { bg: 'muted' }),
      footer({ variant: 'wordmark', tagline: 'Strength & conditioning club.', socials: ['Instagram', 'TikTok'] }),
    ]),
    page('Coaches', '/coaches', [
      nav({ variant: 'dark', cta: ['Free trial', '/classes'] }),
      header('Coaches', 'Qualified, experienced and invested in your progress.'),
      team([['Coach Thabo', 'Head coach · Strength', photo('1581009146145-b5ef050c2e1e', 800, 1000)], ['Coach Mia', 'Conditioning', photo('1722925541142-5db2668ca492', 800, 1000)], ['Coach Leon', 'Boxing', photo('1526506118085-60ce8714f8c5', 800, 1000)]], ''),
      footer({ variant: 'wordmark', tagline: 'Strength & conditioning club.', socials: ['Instagram', 'TikTok'] }),
    ]),
    page('Contact', '/contact', [
      nav({ variant: 'dark' }),
      contact({ title: 'Join the club', text: 'Tell us your goals and we’ll set up your first week.', fields: [['Name', 'text', true], ['Email', 'email', true], ['Phone', 'tel', true], ['Your goals', 'textarea', false]], submit: 'Get started', form: 'Membership enquiry' }),
      footer({ variant: 'wordmark', tagline: 'Strength & conditioning club.', socials: ['Instagram', 'TikTok'] }),
    ]),
  ],
  business: { services: [
    klass('HIIT Conditioning', 45, 0, 16, [[1, '05:30'], [3, '05:30'], [5, '05:30'], [2, '18:00'], [4, '18:00']], 'High-intensity interval training.'),
    klass('Strength', 60, 0, 12, [[1, '18:00'], [3, '18:00'], [6, '08:00']], 'Coached barbell strength.'),
    klass('Boxing', 45, 0, 14, [[2, '06:00'], [4, '06:00']], 'Pads, bags and conditioning.'),
  ] },
});

export const stillPoint = defineTemplate({
  id: 'still-point', name: 'Still Point', tagline: 'Yoga & meditation studio', category: 'Fitness & Wellness',
  description: 'A calm, airy yoga studio site with class booking, class packs, teacher profiles, retreats and a newsletter.',
  industries: ['Yoga studio', 'Meditation', 'Wellness'], styles: ['Minimal', 'Organic'], keywords: ['yoga', 'meditation', 'mindfulness', 'studio', 'breathwork', 'retreat', 'wellness', 'pilates'],
  features: ['bookings', 'pricing', 'newsletter'], defaultName: 'Still Point Yoga', popularity: 81, addedAt: '2026-09-19',
  palette: ['#3C4A3E', '#7D9277', '#D9E2D2', '#F6F4EE', '#C98E6B'],
  theme: theme({ primary: '#3C4A3E', accent: '#7D9277', background: '#FAF8F3', surface: '#EEF0E7', text: '#2F3A31', headingFont: 'Lora', bodyFont: 'Quicksand', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.02, sectionSpacing: 1.2, customCss: '& .ewd-h1,& .ewd-h2{font-weight:400}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'minimal', cta: ['Book a class', '/classes'] }),
      hero({ layout: 'split', eyebrow: 'Yoga · Breath · Rest', title: 'Come home to your breath.', sub: 'A small, light-filled studio{{at}} offering slow flow, yin and meditation for every body.', primary: ['Book your first class', '/classes'], secondary: ['New here?', '/about'], image: photo('1620733723572-11c53f73a416', 1600), shape: 'arch', side: 'left' }),
      text('Your first class is free', 'No experience needed. Mats, blocks and herbal tea provided.', { align: 'center', width: 'narrow', bg: 'muted', pad: 'md' }),
      features({ variant: 'minimal', title: 'Classes', items: [['〰', 'Slow Flow', 'Mindful vinyasa to build strength and ease.'], ['☾', 'Yin & Restore', 'Long holds, deep release, total calm.'], ['◯', 'Meditation', 'Guided practice for a quieter mind.'], ['△', 'Prenatal', 'Gentle yoga for every trimester.']] }),
      about({ variant: 'banner', title: 'A space to slow down', text: 'We keep classes small — never more than 14 — so teachers can see you, adjust you and help you build a practice that lasts.', image: photo('1544161515-4ab6ce6db874', 1000) }),
      quotes([['The most peaceful hour of my week.', 'Nadia', 'Student'], ['Warm teachers, beautiful space, and I sleep so much better.', 'Peter', 'Student']], { variant: 'cards' }, { bg: 'muted' }),
      newsletter('Gentle reminders', 'Monthly notes on practice, new classes and retreats.', 'Subscribe'),
      footer({ variant: 'compact', socials: ['Instagram'], bg: 'muted' }),
    ]),
    page('Classes', '/classes', [nav({ variant: 'minimal', cta: ['Book a class', '/classes'] }), header('Timetable', 'Book online — cancellations up to 4 hours before.'), booking('Book a class', 'class'), footer({ variant: 'compact', socials: ['Instagram'], bg: 'muted' })]),
    page('Pricing', '/pricing', [nav({ variant: 'minimal', cta: ['Book a class', '/classes'] }), header('Class passes'), pricing({ plans: [{ name: 'Drop-in', price: 'R140', features: ['Single class', 'Mat included'], cta: ['Book', '/classes'] }, { name: '10-class pass', price: 'R1,150', features: ['Valid 3 months', 'Share with a friend'], featured: true, cta: ['Buy', '/contact'] }, { name: 'Unlimited', price: 'R890', period: '/month', features: ['All classes', '10% off workshops'], cta: ['Join', '/contact'] }] }), footer({ variant: 'compact', socials: ['Instagram'], bg: 'muted' })]),
    page('About', '/about', [nav({ variant: 'minimal', cta: ['Book a class', '/classes'] }), header('About the studio'), team([['Sarah Naidoo', 'Founder & Teacher'], ['Liam O’Connor', 'Yin Teacher'], ['Thuli Zwane', 'Meditation Guide']], 'Teachers'), footer({ variant: 'compact', socials: ['Instagram'], bg: 'muted' })]),
    page('Contact', '/contact', [nav({ variant: 'minimal' }), contact({ title: 'Say hello' }), footer({ variant: 'compact', socials: ['Instagram'], bg: 'muted' })]),
  ],
  business: { services: [
    klass('Slow Flow', 60, 140, 14, [[1, '07:00'], [3, '07:00'], [5, '07:00'], [2, '18:30']], 'Mindful vinyasa.'),
    klass('Yin & Restore', 75, 140, 14, [[2, '19:00'], [4, '19:00'], [0, '17:00']], 'Long holds and deep rest.'),
    klass('Meditation', 30, 80, 20, [[1, '12:30'], [4, '12:30']], 'Guided meditation.'),
  ] },
});

export const pulsePilates = defineTemplate({
  id: 'pulse-pilates', name: 'Pulse', tagline: 'Reformer Pilates studio', category: 'Fitness & Wellness',
  description: 'A fresh, upbeat Pilates studio site with reformer class booking, intro offer, pricing packs and studio gallery.',
  industries: ['Pilates', 'Barre', 'Boutique fitness'], styles: ['Playful', 'Minimal'], keywords: ['pilates', 'reformer', 'barre', 'boutique fitness', 'studio', 'core', 'classes'],
  features: ['bookings', 'pricing', 'gallery'], defaultName: 'Pulse Pilates', popularity: 73, addedAt: '2026-10-25',
  palette: ['#3B1F2B', '#E76F8A', '#F8C8D2', '#FFF5F6', '#3FA796'],
  theme: theme({ primary: '#3B1F2B', accent: '#E76F8A', background: '#FFFBFB', surface: '#FFEFF2', text: '#3B1F2B', headingFont: 'Urbanist', bodyFont: 'Urbanist', radius: 'full' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.05, customCss: '& .ewd-h1,& .ewd-h2{font-weight:800;letter-spacing:-.04em}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Book now', '/book'] }),
      hero({ layout: 'centered', eyebrow: 'Intro offer: 3 classes for R399', title: 'Strong core. Good mood. Every time.', sub: 'Reformer Pilates in small groups of 10, with instructors who know your name.', primary: ['Grab the intro offer', '/book'], secondary: ['Pricing', '/pricing'], image: photo('1552196527-bffef41ef674', 1600) }),
      bento({ items: [['Reformer Flow', 'Full-body, low impact, high burn.', photo('1715780463401-b9ef0567943e', 1000), 'large'], ['Jump Board', 'Cardio meets Pilates.', 'art:pattern:b2', 'tall'], ['Barre Fusion', 'Ballet-inspired sculpt.', '', 'small'], ['Mat Pilates', 'Back to basics.', '', 'small']] }),
      gallery({ variant: 'carousel', title: 'Inside the studio', images: [[photo('1717500252297-b09508db7ceb', 1000)], [photo('1713201435382-bb915a39be16', 1000)], [photo('1530049478161-0780526964f4', 1000)], [photo('1717500252709-05a73fc4f1da', 1000)]] }, { bg: 'muted' }),
      quotes([['I’ve tried every gym. Pulse is the only place I actually look forward to.', 'Chloe', 'Member'], ['My back pain is gone after two months.', 'Andile', 'Member'], ['The playlists alone are worth it.', 'Sam', 'Member']], { variant: 'marquee' }),
      cta({ variant: 'boxed', title: 'New here? Start for R399.', text: 'Three reformer classes to use within 30 days.', button: ['Book your first class', '/book'] }),
      footer({ variant: 'compact', socials: ['Instagram', 'TikTok'] }),
    ]),
    page('Book', '/book', [nav({ variant: 'floating' }), booking('Book a reformer class', 'class'), footer({ variant: 'compact', socials: ['Instagram'] })]),
    page('Pricing', '/pricing', [nav({ variant: 'floating', cta: ['Book now', '/book'] }), header('Pricing', 'Packs and memberships.'), pricing({ plans: [{ name: 'Intro offer', price: 'R399', features: ['3 classes', 'Valid 30 days', 'New clients only'], cta: ['Book', '/book'] }, { name: '8 classes', price: 'R1,520', period: '/month', features: ['2 classes a week', 'Priority booking'], featured: true, cta: ['Join', '/contact'] }, { name: 'Unlimited', price: 'R2,100', period: '/month', features: ['Unlimited classes', 'Free guest pass monthly'], cta: ['Join', '/contact'] }] }), footer({ variant: 'compact', socials: ['Instagram'] })]),
    page('Contact', '/contact', [nav({ variant: 'floating', cta: ['Book now', '/book'] }), contact({ title: 'Questions? We’d love to help' }), footer({ variant: 'compact', socials: ['Instagram'] })]),
  ],
  navExclude: ['/book'],
  business: { services: [klass('Reformer Flow', 50, 180, 10, [[1, '06:00'], [1, '17:30'], [2, '07:00'], [3, '06:00'], [3, '17:30'], [4, '07:00'], [5, '06:00'], [6, '08:30']], 'Full-body reformer class.'), klass('Jump Board', 45, 180, 10, [[2, '18:00'], [4, '18:00']], 'Cardio Pilates.')] },
});

// ============ BEAUTY & SALONS ============
export const maisonBelle = defineTemplate({
  id: 'maison-belle', name: 'Maison Belle', tagline: 'Luxury hair salon', category: 'Beauty & Salons',
  description: 'An elegant salon site with stylist profiles, a service menu, online appointment booking and a style gallery.',
  industries: ['Hair salon', 'Hairdresser', 'Barber'], styles: ['Luxury', 'Editorial'], keywords: ['salon', 'hair salon', 'hairdresser', 'stylist', 'colour', 'balayage', 'blow-dry', 'hair'],
  features: ['bookings', 'gallery', 'pricing'], defaultName: 'Maison Belle', featured: true, popularity: 84, addedAt: '2026-09-11',
  palette: ['#2B2220', '#8E6E5C', '#E8D5C8', '#FAF5F1', '#C19A6B'],
  theme: theme({ primary: '#2B2220', accent: '#A47A57', background: '#FFFCFA', surface: '#F4ECE5', text: '#2B2220', headingFont: 'Bodoni Moda', bodyFont: 'Montserrat', radius: 'none' }),
  globalStyles: { buttonStyle: 'sharp', headingScale: 1.12, sectionSpacing: 1.1, customCss: '& .ewd-btn{text-transform:uppercase;letter-spacing:.12em;font-size:12px}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'centered', cta: ['Book', '/book'] }),
      hero({ layout: 'editorial', eyebrow: 'Hair atelier', title: 'Effortless hair, expertly made.', sub: 'Colour specialists, precision cutting and the best blow-dry{{at}}.', primary: ['Book an appointment', '/book'], secondary: ['Services & prices', '/services'], image: 'art:portrait:hero' }),
      features({ variant: 'list', title: 'Signature services', items: [['—', 'Lived-in colour', 'Balayage and babylights that grow out beautifully.'], ['—', 'Precision cuts', 'Tailored to your face, texture and lifestyle.'], ['—', 'Bridal & events', 'Trials, on-site styling and veils.']] }, { bg: 'muted' }),
      gallery({ variant: 'masonry', images: [['art:portrait:g1'], ['art:portrait:g2'], [photo('1615540732559-882b276c6786', 1000)], ['art:portrait:g4'], [photo('1632345031435-8727f6897d53', 1000)]] }),
      team([['Isabelle Roux', 'Creative Director'], ['Kamo Phiri', 'Colour Specialist'], ['Yusuf Khan', 'Senior Stylist']], 'Our stylists', { bg: 'muted' }),
      cta({ variant: 'split', title: 'Ready for your best hair yet?', button: ['Book online', '/book'] }),
      footer({ variant: 'columns', tagline: 'Hair atelier. Tuesday – Saturday.', socials: ['Instagram', 'Pinterest'] }),
    ]),
    page('Services', '/services', [nav({ variant: 'centered', cta: ['Book', '/book'] }), header('Services & prices', 'Prices vary by stylist level and hair length.', { layout: 'editorial', image: photo('1643123158858-eac2aabaa1ec', 1000) }, { bg: 'default' }), pricing({ plans: [{ name: 'Cut & style', price: 'From R450', features: ['Consultation', 'Wash & treatment', 'Cut & blow-dry'], cta: ['Book', '/book'] }, { name: 'Balayage', price: 'From R1,650', features: ['Hand-painted colour', 'Toner & gloss', 'Bond-building treatment', 'Blow-dry'], featured: true, cta: ['Book', '/book'] }, { name: 'Bridal', price: 'From R2,200', features: ['Trial session', 'Day-of styling', 'On-site available'], cta: ['Enquire', '/contact'] }] }), footer({ tagline: 'Hair atelier.', socials: ['Instagram'] })]),
    page('Book', '/book', [nav({ variant: 'centered' }), booking('Book an appointment', 'appointment', 'Choose a service and stylist. A deposit applies to colour services.'), footer({ tagline: 'Hair atelier.', socials: ['Instagram'] })]),
    page('Contact', '/contact', [nav({ variant: 'centered', cta: ['Book', '/book'] }), contact({ title: 'Visit the salon', text: 'Tue–Fri 09:00–18:00 · Sat 08:00–15:00' }), footer({ tagline: 'Hair atelier.', socials: ['Instagram'] })]),
  ],
  navExclude: ['/book'],
  business: {
    staff: [staff('Isabelle Roux', 'Creative Director'), staff('Kamo Phiri', 'Colour Specialist'), staff('Yusuf Khan', 'Senior Stylist')],
    services: [{ ...appt('Cut & blow-dry', 60, 450, 'Consultation, cut and style.'), staffIds: ['all'] }, { ...appt('Balayage', 180, 1650, 'Hand-painted colour with toner.', 500), staffIds: ['all'] }, { ...appt('Blow-dry', 45, 320, 'Wash and bouncy blow-dry.'), staffIds: ['all'] }],
  },
});

export const polished = defineTemplate({
  id: 'polished-nails', name: 'Polished', tagline: 'Nail bar & lash studio', category: 'Beauty & Salons',
  description: 'A sweet, playful nail bar site with a nail-art gallery, simple price list, quick booking and loyalty sign-up.',
  industries: ['Nail salon', 'Lash studio', 'Brows'], styles: ['Playful', 'Warm'], keywords: ['nails', 'nail salon', 'nail bar', 'manicure', 'pedicure', 'gel', 'lashes', 'brows'],
  features: ['bookings', 'gallery', 'newsletter'], defaultName: 'Polished Nail Bar', popularity: 71, addedAt: '2026-10-08',
  palette: ['#4A2C40', '#F28DB2', '#FFD6E5', '#FFF6FA', '#A78BFA'],
  theme: theme({ primary: '#4A2C40', accent: '#E8679A', background: '#FFF9FB', surface: '#FFEAF2', text: '#4A2C40', headingFont: 'Abril Fatface', bodyFont: 'Nunito', radius: 'full' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.04 },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Book now', '/book'] }),
      hero({ layout: 'split', eyebrow: 'Gel · Acrylic · Nail art · Lashes', title: 'Tiny canvases, big personality.', sub: 'Long-lasting gel, custom nail art and lash lifts in a bright, happy studio. Walk-ins welcome!', primary: ['Book an appointment', '/book'], secondary: ['See our art', '/gallery'], image: photo('1604654894610-df63bc536371', 1600), shape: 'blob' }),
      marquee(['Gel manicure R280', 'Nail art from R20/nail', 'Lash lift R450', 'Pedi & bubbles Fridays'], { sep: '💅', speed: 30 }, { bg: 'accent' }),
      gallery({ variant: 'grid', title: 'Fresh sets this week', images: [['art:pattern:g1'], [photo('1610992015762-45dca7fa3a85', 1000)], ['art:pattern:g3'], ['art:mesh:g4'], ['art:pattern:g5'], [photo('1690749138086-7422f71dc159', 1000)]] }),
      pricing({ title: 'Price list', plans: [{ name: 'Hands', price: 'From R220', features: ['Classic manicure R220', 'Gel overlay R280', 'Acrylic full set R420'], cta: ['Book', '/book'] }, { name: 'Feet', price: 'From R260', features: ['Express pedi R260', 'Gel pedi R340', 'Spa pedi R420'], cta: ['Book', '/book'], featured: true }, { name: 'Lashes & brows', price: 'From R180', features: ['Brow tint & shape R180', 'Lash lift & tint R450', 'Classic extensions R650'], cta: ['Book', '/book'] }] }, { bg: 'muted' }),
      newsletter('Join Polished Perks', 'Every 6th visit is half price. Plus birthday treats!', 'Join for free'),
      footer({ variant: 'compact', socials: ['Instagram', 'TikTok'] }),
    ]),
    page('Gallery', '/gallery', [nav({ cta: ['Book now', '/book'] }), header('Nail art gallery', 'Screenshot your favourite and show us!'), gallery({ variant: 'masonry', images: [['art:pattern:a1'], [photo('1633681926022-84c23e8cb2d6', 1000)], ['art:mesh:a3'], ['art:pattern:a4'], [photo('1619607146034-5a05296c8f9a', 1000)], ['art:pattern:a6'], ['art:mesh:a7']] }), footer({ variant: 'compact', socials: ['Instagram'] })]),
    page('Book', '/book', [nav(), booking('Book your appointment', 'appointment'), footer({ variant: 'compact', socials: ['Instagram'] })]),
  ],
  navExclude: ['/book'],
  business: { services: [appt('Gel manicure', 60, 280, 'Gel overlay with cuticle care.'), appt('Acrylic full set', 90, 420, 'Sculpted acrylics, any shape.'), appt('Gel pedicure', 60, 340, 'Soak, scrub and gel polish.'), appt('Lash lift & tint', 60, 450, 'Lifted, tinted lashes for 6–8 weeks.')] },
});

export const serenity = defineTemplate({
  id: 'serenity-spa', name: 'Serenity', tagline: 'Day spa & massage', category: 'Beauty & Salons',
  description: 'A tranquil day-spa site with treatment menus, spa packages, gift vouchers and online booking.',
  industries: ['Day spa', 'Massage', 'Beauty therapy'], styles: ['Organic', 'Luxury', 'Minimal'], keywords: ['spa', 'day spa', 'massage', 'facial', 'beauty therapy', 'wellness', 'treatments', 'relax'],
  features: ['bookings', 'pricing', 'store'], defaultName: 'Serenity Day Spa', popularity: 75, addedAt: '2026-09-30',
  palette: ['#2E3B36', '#7A8C7E', '#D7D2C3', '#F5F2EA', '#B89B72'],
  theme: theme({ primary: '#2E3B36', accent: '#9C8361', background: '#FAF8F3', surface: '#EEEADF', text: '#2A332F', headingFont: 'Cormorant Garamond', bodyFont: 'Jost', radius: 'md' }),
  globalStyles: { buttonStyle: 'solid', headingScale: 1.18, sectionSpacing: 1.2, customCss: '& .ewd-h1,& .ewd-h2{font-weight:400}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'minimal', cta: ['Book a treatment', '/book'] }),
      hero({ layout: 'cover', eyebrow: 'A sanctuary in the city', title: 'Breathe out. You’re here now.', sub: 'Massages, facials and rituals using organic African botanicals.', primary: ['Book a treatment', '/book'], secondary: ['Spa menu', '/treatments'], image: photo('1639162906614-0603b0ae95fd', 1600) }, { full: true }),
      features({ variant: 'minimal', title: 'Treatments', items: [['◌', 'Massage', 'Swedish, deep tissue and hot stone.'], ['◌', 'Facials', 'Results-driven, gentle and glowing.'], ['◌', 'Body rituals', 'Scrubs and wraps with rooibos and marula.'], ['◌', 'Couples', 'Share the calm in our double suite.']] }),
      about({ variant: 'overlap', title: 'Slow beauty', text: 'Every treatment begins with a footbath, a cup of buchu tea and a few minutes of quiet. Nothing is rushed here.', image: photo('1598901986949-f593ff2a31a6', 1600) }, { bg: 'muted' }),
      pricing({ title: 'Spa packages', plans: [{ name: 'Unwind', price: 'R950', features: ['60-min massage', 'Express facial', 'Tea & treats'], cta: ['Book', '/book'] }, { name: 'Escape', price: 'R1,650', features: ['90-min hot stone massage', 'Signature facial', 'Light lunch', 'Pool access'], featured: true, cta: ['Book', '/book'] }, { name: 'Together', price: 'R2,900', features: ['Couples massage', 'Bubbly & chocolates', 'Private suite'], cta: ['Book', '/book'] }] }),
      cta({ variant: 'boxed', title: 'Give the gift of calm', text: 'Gift vouchers delivered instantly by email.', button: ['Buy a voucher', '/vouchers'] }),
      footer({ variant: 'compact', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Treatments', '/treatments', [nav({ variant: 'minimal', cta: ['Book a treatment', '/book'] }), header('Spa menu', 'Arrive 15 minutes early to unwind.', { layout: 'cover', image: photo('1600334129128-685c5582fd35', 1000) }), features({ variant: 'list', items: [['60′', 'Swedish massage — R620', 'Flowing strokes to relax body and mind.'], ['90′', 'Hot stone massage — R890', 'Warm basalt stones melt away tension.'], ['60′', 'Signature facial — R680', 'Cleanse, exfoliate, mask and massage.'], ['45′', 'Rooibos body scrub — R480', 'Polishes and nourishes the skin.']] }), footer({ variant: 'compact', socials: ['Instagram'] })]),
    page('Vouchers', '/vouchers', [nav({ variant: 'minimal', cta: ['Book a treatment', '/book'] }), header('Gift vouchers'), { type: 'products', props: { title: 'Choose a voucher', limit: 6, buttonLabel: 'Buy voucher', category: '', showFilters: false }, style: { paddingY: 'lg' } }, footer({ variant: 'compact', socials: ['Instagram'] })]),
    page('Book', '/book', [nav({ variant: 'minimal' }), booking('Book your treatment', 'appointment'), footer({ variant: 'compact', socials: ['Instagram'] })]),
  ],
  navExclude: ['/book'],
  business: { services: [appt('Swedish massage', 60, 620, 'Full-body relaxation.'), appt('Hot stone massage', 90, 890, 'Warm stones and deep relaxation.', 300), appt('Signature facial', 60, 680, 'Our most-loved facial.')] },
  products: [
    { name: 'R500 gift voucher', price: 500, description: 'Valid for 12 months on any treatment.', image: photo('1540555700478-4be289fbecef', 1000), category: 'Vouchers', type: 'digital' },
    { name: 'Escape package voucher', price: 1650, description: 'Our signature half-day package.', image: photo('1570172619644-dfd03ed5d881', 1000), category: 'Vouchers', type: 'digital' },
    { name: 'Couples voucher', price: 2900, description: 'For two, with bubbly.', image: photo('1600334089648-b0d9d3028eb2', 1000), category: 'Vouchers', type: 'digital' },
  ],
});

// ============ MEDICAL & HEALTHCARE ============
export const carePoint = defineTemplate({
  id: 'carepoint', name: 'CarePoint', tagline: 'Family medical practice', category: 'Medical & Healthcare',
  description: 'A clear, reassuring GP practice site with services, doctor profiles, online appointments and patient FAQs.',
  industries: ['GP practice', 'Clinic', 'Medical centre'], styles: ['Minimal', 'Warm'], keywords: ['doctor', 'gp', 'clinic', 'medical', 'practice', 'healthcare', 'family medicine', 'medical centre'],
  features: ['bookings', 'forms'], defaultName: 'CarePoint Family Practice', featured: true, popularity: 80, addedAt: '2026-09-16',
  palette: ['#0E3A5B', '#2A7FBA', '#BFE0F5', '#F2F8FC', '#2BB3A3'],
  theme: theme({ primary: '#0E3A5B', accent: '#2A7FBA', background: '#FFFFFF', surface: '#F0F7FC', text: '#0E2A3F', headingFont: 'Lexend', bodyFont: 'Lexend', radius: 'lg' }),
  globalStyles: { buttonStyle: 'solid', headingScale: 0.98, customCss: '& .ewd-h1,& .ewd-h2{font-weight:600;letter-spacing:-.025em}' },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Book appointment', '/book'] }),
      hero({ layout: 'split', eyebrow: 'Accepting new patients', title: 'Caring for your whole family, for life.', sub: 'Same-day appointments, unhurried consultations and doctors who listen. Most medical aids accepted.', primary: ['Book an appointment', '/book'], secondary: ['Our services', '/services'], image: photo('1576091160550-2173dba999ef', 1600) }),
      stats([['Same day', 'Appointments'], ['6', 'Doctors'], ['Mon–Sat', 'Open'], ['All', 'Major medical aids']], { variant: 'cards' }),
      features({ variant: 'cards', eyebrow: 'Services', title: 'How we can help', items: [['🩺', 'General practice', 'Check-ups, illness and chronic care.'], ['👶', 'Child health', 'Vaccinations and growth monitoring.'], ['💉', 'Travel clinic', 'Vaccines and advice before you go.'], ['🧪', 'On-site pathology', 'Blood tests without the trip.']] }, { bg: 'muted' }),
      team([['Dr Nandi Mkhize', 'General Practitioner'], ['Dr Pieter Louw', 'General Practitioner'], ['Dr Farah Ismail', 'Paediatrics'], ['Sr Grace Mokoena', 'Practice Nurse']], 'Our team'),
      faq([['Do you accept medical aid?', 'Yes — we accept all major medical aids and cash patients.'], ['Can I get a same-day appointment?', 'We keep slots open every day for urgent visits.'], ['Do you do telehealth?', 'Yes, video consultations are available for follow-ups.']], 'Patient questions', { bg: 'muted' }),
      cta({ variant: 'split', title: 'Feeling unwell?', text: 'For emergencies call 10177. For everything else, book online.', button: ['Book now', '/book'] }, { bg: 'primary' }),
      footer({ tagline: 'Family medical practice.', socials: ['Facebook'] }),
    ]),
    page('Services', '/services', [nav({ cta: ['Book appointment', '/book'] }), header('Services', 'Comprehensive primary care under one roof.'), features({ variant: 'list', items: [['•', 'Chronic disease management', 'Diabetes, hypertension and asthma care plans.'], ['•', 'Women’s health', 'Pap smears, contraception and antenatal care.'], ['•', 'Minor procedures', 'Stitches, mole removal and wound care.'], ['•', 'Medicals', 'Driver, work and sports medicals.']] }), footer({ tagline: 'Family medical practice.', socials: ['Facebook'] })]),
    page('Book', '/book', [nav(), booking('Book an appointment', 'appointment', 'Choose a doctor and time. Please arrive 10 minutes early.'), footer({ tagline: 'Family medical practice.', socials: ['Facebook'] })]),
    page('Contact', '/contact', [nav({ cta: ['Book appointment', '/book'] }), contact({ title: 'Contact the practice', text: 'Mon–Fri 08:00–18:00 · Sat 08:00–12:00. Please do not send urgent medical information by email.', form: 'Patient enquiry' }), footer({ tagline: 'Family medical practice.', socials: ['Facebook'] })]),
  ],
  navExclude: ['/book'],
  business: { services: [appt('GP consultation', 15, 520, 'Standard consultation.'), appt('Extended consultation', 30, 850, 'For complex or multiple concerns.'), appt('Telehealth follow-up', 15, 380, 'Video follow-up consultation.')] },
});

export const brightSmile = defineTemplate({
  id: 'bright-smile', name: 'Bright Smile', tagline: 'Dental practice', category: 'Medical & Healthcare',
  description: 'A friendly modern dental site with treatment pricing, new-patient special, smile gallery and appointment booking.',
  industries: ['Dentist', 'Orthodontist', 'Dental clinic'], styles: ['Playful', 'Minimal'], keywords: ['dentist', 'dental', 'teeth', 'orthodontist', 'whitening', 'braces', 'smile', 'oral health'],
  features: ['bookings', 'pricing', 'forms'], defaultName: 'Bright Smile Dental', popularity: 76, addedAt: '2026-10-04',
  palette: ['#073B4C', '#118AB2', '#9EE6E6', '#F1FBFB', '#FFD166'],
  theme: theme({ primary: '#073B4C', accent: '#0EA5A5', background: '#FFFFFF', surface: '#ECFAFA', text: '#073B4C', headingFont: 'Sora', bodyFont: 'Sora', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 0.98 },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Book a check-up', '/book'] }),
      hero({ layout: 'centered', eyebrow: 'New patient special: R650 check-up, clean & x-rays', title: 'Dentistry that makes you smile.', sub: 'Gentle, modern dental care for the whole family — with a team that’s great with nervous patients.', primary: ['Book a check-up', '/book'], secondary: ['Treatments', '/treatments'], image: photo('1638202993928-7267aad84c31', 1600) }),
      features({ variant: 'cards', title: 'Treatments', items: [['✨', 'Whitening', 'In-chair or take-home kits.'], ['😁', 'Clear aligners', 'Straighten teeth discreetly.'], ['🦷', 'Implants', 'Natural-looking, permanent replacements.'], ['🧒', 'Kids’ dentistry', 'Fun, gentle first visits.']] }),
      about({ title: 'Nervous about the dentist?', text: 'You’re not alone. We take things slowly, explain every step and offer sedation options. Many of our happiest patients once hadn’t visited a dentist in years.', image: 'art:portrait:about', shape: 'blob', side: 'right' }, { bg: 'muted' }),
      quotes([['I used to dread the dentist. Now my kids ask when we’re going back!', 'Refilwe M.', 'Patient'], ['Painless, professional and they finish on time.', 'Gerhard B.', 'Patient']], { variant: 'cards' }),
      cta({ variant: 'boxed', title: 'R650 new-patient special', text: 'Check-up, scale & polish and digital x-rays.', button: ['Book now', '/book'] }),
      footer({ variant: 'compact', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Treatments', '/treatments', [nav({ variant: 'floating', cta: ['Book a check-up', '/book'] }), header('Treatments & fees', 'Medical aid rates apply where covered.'), pricing({ plans: [{ name: 'Check-up & clean', price: 'R850', features: ['Exam', 'Scale & polish', 'Digital x-rays'], cta: ['Book', '/book'] }, { name: 'Whitening', price: 'R3,900', features: ['In-chair whitening', 'Take-home top-up kit'], featured: true, cta: ['Book', '/book'] }, { name: 'Clear aligners', price: 'From R28,000', features: ['3D scan & plan', 'All aligners', 'Retainers'], cta: ['Consult', '/book'] }] }), footer({ variant: 'compact', socials: ['Instagram'] })]),
    page('Book', '/book', [nav({ variant: 'floating' }), booking('Book your appointment', 'appointment'), footer({ variant: 'compact', socials: ['Instagram'] })]),
    page('Contact', '/contact', [nav({ variant: 'floating', cta: ['Book a check-up', '/book'] }), contact({ title: 'Contact us', text: 'Dental emergency? Call us — we keep emergency slots daily.' }), footer({ variant: 'compact', socials: ['Instagram'] })]),
  ],
  navExclude: ['/book'],
  business: { services: [appt('Check-up & clean', 45, 850, 'Exam, scale & polish and x-rays.'), appt('Whitening consultation', 30, 0, 'Free whitening consult.'), appt('Emergency visit', 30, 650, 'Same-day pain relief.')] },
});

export const mindful = defineTemplate({
  id: 'mindful-therapy', name: 'Mindful', tagline: 'Psychologist & therapy practice', category: 'Medical & Healthcare',
  description: 'A gentle, private-feeling therapy practice site with approach, areas of support, fees and confidential session booking.',
  industries: ['Psychologist', 'Counsellor', 'Therapist'], styles: ['Minimal', 'Organic', 'Warm'], keywords: ['psychologist', 'therapist', 'therapy', 'counselling', 'counselor', 'mental health', 'anxiety', 'wellbeing'],
  features: ['bookings', 'forms'], defaultName: 'Dr Leah Abrahams', premium: true, popularity: 68, addedAt: '2026-10-20',
  palette: ['#3E3A4F', '#8A8FB8', '#E2E0EE', '#F8F7FB', '#D8A48F'],
  theme: theme({ primary: '#3E3A4F', accent: '#7B7FAF', background: '#FCFBFD', surface: '#F1F0F7', text: '#34313F', headingFont: 'Fraunces', bodyFont: 'Karla', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.04, sectionSpacing: 1.2, customCss: '& .ewd-h1,& .ewd-h2{font-weight:400}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'minimal', cta: ['Book a session', '/book'] }),
      hero({ layout: 'minimal', eyebrow: 'Clinical psychologist · HPCSA registered', title: 'A safe space to make sense of things.', sub: 'Individual and couples therapy for anxiety, burnout, grief and life transitions — in person{{at}} or online.', primary: ['Book a session', '/book'], secondary: ['How therapy works', '/approach'] }, { pad: 'xl' }),
      features({ variant: 'minimal', title: 'I can help with', items: [['○', 'Anxiety & stress', 'Worry, panic and feeling overwhelmed.'], ['○', 'Burnout', 'Recovering energy and boundaries.'], ['○', 'Grief & loss', 'Making space for what hurts.'], ['○', 'Relationships', 'Communication and connection.']] }, { bg: 'muted' }),
      about({ title: 'About me', text: 'I’m a clinical psychologist with 12 years of experience. My approach is warm, collaborative and evidence-based, drawing on CBT, ACT and psychodynamic therapy.', image: 'art:portrait:about', shape: 'circle', cta: ['My approach', '/approach'] }),
      faq([['How long is a session?', 'Sessions are 50 minutes.'], ['Do you accept medical aid?', 'Yes, I am contracted with most medical aids.'], ['Is everything confidential?', 'Yes. Confidentiality is only limited where there is a risk of harm, as required by law.']], 'Common questions', { bg: 'muted' }),
      cta({ variant: 'center', title: 'Taking the first step is enough.', text: 'If you are in crisis, please contact SADAG on 0800 567 567.', button: ['Book a session', '/book'] }),
      footer({ variant: 'compact', socials: ['LinkedIn'] }),
    ]),
    page('Approach', '/approach', [nav({ variant: 'minimal', cta: ['Book a session', '/book'] }), header('How therapy works'), features({ variant: 'numbered', items: [['01', 'First session', 'We talk about what brings you here and what you hope will change.'], ['02', 'Working together', 'Regular sessions to understand patterns and build new skills.'], ['03', 'Moving forward', 'We review progress together and plan an ending when you’re ready.']] }), text('Fees', 'Individual session: R1,150 · Couples session: R1,450. Medical aid rates apply.', { align: 'center', bg: 'muted' }), footer({ variant: 'compact', socials: ['LinkedIn'] })]),
    page('Book', '/book', [nav({ variant: 'minimal' }), booking('Book a session', 'appointment', 'Your information is kept private and confidential.'), footer({ variant: 'compact', socials: ['LinkedIn'] })]),
    page('Contact', '/contact', [nav({ variant: 'minimal', cta: ['Book a session', '/book'] }), contact({ title: 'Get in touch', text: 'Please don’t include sensitive details here — we can discuss them in session.', fields: [['Name', 'text', true], ['Email', 'email', true], ['Phone', 'tel', false], ['Brief message', 'textarea', false]], form: 'Therapy enquiry' }), footer({ variant: 'compact', socials: ['LinkedIn'] })]),
  ],
  navExclude: ['/book'],
  business: { services: [appt('Individual therapy', 50, 1150, '50-minute session, in person or online.'), appt('Couples therapy', 60, 1450, '60-minute session.')] },
});

export const WELLNESS_TEMPLATES = [ironDistrict, stillPoint, pulsePilates, maisonBelle, polished, serenity, carePoint, brightSmile, mindful];
