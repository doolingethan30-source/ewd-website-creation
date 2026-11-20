import { PREMIUM_CSS, about, bento, blog, booking, collection, contact, cta, defineTemplate, events, faq, features, footer, gallery, header, hero, image, logos, marquee, nav, newsletter, page, photo, pricing, products, quotes, stats, team, text, theme } from '../dsl';

const appt = (name: string, duration: number, price: number, description: string, deposit = 0) => ({ name, description, kind: 'appointment' as const, duration, price, deposit, capacity: 1, staffIds: [], schedule: [], bufferMinutes: 15, active: true });

// ============ AGENCIES & CREATIVE ============
export const pixelFoundry = defineTemplate({
  id: 'pixel-foundry', name: 'Pixel Foundry', tagline: 'Digital product & web agency', category: 'Agencies & Creative',
  description: 'A high-energy agency site with a 3D wave hero, bento case studies, scrolling client marquee and a giant wordmark footer.',
  industries: ['Digital agency', 'Web design', 'Product studio'], styles: ['Bold', 'Dark', 'Tech'], keywords: ['agency', 'digital agency', 'web design', 'development', 'app development', 'ux', 'product design', 'studio'],
  features: ['gallery', 'forms'], defaultName: 'Pixel Foundry', featured: true, popularity: 89, addedAt: '2026-09-03',
  palette: ['#0B0B0F', '#1C1C26', '#7B5CFF', '#F4F2FF', '#C6FF3D'],
  theme: theme({ primary: '#0B0B0F', accent: '#7B5CFF', background: '#0B0B0F', surface: '#15151D', text: '#F4F2FF', headingFont: 'Space Grotesk', bodyFont: 'Inter', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.12, customCss: '& .ewd-h1{letter-spacing:-.05em}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Start a project', '/contact'] }),
      hero({ layout: 'wave', eyebrow: 'Websites · Apps · Brands', title: 'We build digital products people love to use.', sub: 'A senior team of designers and engineers shipping fast, beautiful software for ambitious companies.', primary: ['Start a project', '/contact'], secondary: ['See our work', '/work'] }, { full: true }),
      marquee(['Strategy', 'UX research', 'Interface design', 'Web development', 'Mobile apps', 'Design systems'], { sep: '→', speed: 28 }, { bg: 'accent' }),
      bento({ eyebrow: 'Selected work', title: 'Recent launches', items: [['Fintrack', 'A budgeting app with 200k users in year one.', 'art:phone:w1', 'large'], ['Kasi Eats', 'Food delivery for township kitchens.', 'art:dashboard:w2', 'tall'], ['Atlas Mining', 'Investor portal & design system.', 'art:mesh:w3', 'wide'], ['Lumen', 'E-commerce replatform, +38% conversion.', '', 'small']] }),
      stats([['140+', 'Products shipped'], ['12', 'Design awards'], ['6 wks', 'Average MVP'], ['40', 'Humans']], { variant: 'cards' }, { bg: 'muted' }),
      features({ variant: 'numbered', title: 'How we work', items: [['01', 'Discover', 'Workshops, research and a clear product strategy.'], ['02', 'Design', 'Prototypes tested with real users every sprint.'], ['03', 'Build', 'Production-grade code, CI/CD and analytics from day one.'], ['04', 'Grow', 'Ongoing optimisation once you’re live.']] }),
      quotes([['They felt like an extension of our team — and shipped faster than anyone we’ve worked with.', 'Lebo Mashaba', 'CPO, Fintrack'], ['Exceptional craft, zero drama.', 'James Okoye', 'Founder, Kasi Eats']], { variant: 'spotlight' }),
      cta({ variant: 'boxed', title: 'Got an idea? Let’s make it real.', text: 'Book a free 30-minute product call.', button: ['Start a project', '/contact'] }),
      footer({ variant: 'wordmark', socials: ['LinkedIn', 'Dribbble', 'Instagram'], bg: 'default' }),
    ]),
    page('Work', '/work', [
      nav({ variant: 'floating', cta: ['Start a project', '/contact'] }),
      header('Our work', 'A selection of products we’re proud of.', { layout: 'minimal' }, { bg: 'default' }),
      gallery({ variant: 'grid', images: [['art:phone:g1', 'Fintrack — iOS & Android'], ['art:dashboard:g2', 'Atlas — Investor portal'], ['art:mesh:g3', 'Lumen — Brand & web'], ['art:dashboard:g4', 'Kasi Eats — Ops dashboard'], ['art:phone:g5', 'Pulse — Fitness app'], ['art:pattern:g6', 'Canvas — Design system']] }),
      footer({ variant: 'wordmark', socials: ['LinkedIn', 'Dribbble', 'Instagram'], bg: 'default' }),
    ]),
    page('Services', '/services', [
      nav({ variant: 'floating', cta: ['Start a project', '/contact'] }),
      header('Services', 'End-to-end product teams, or exactly the expertise you need.', {}, { bg: 'default' }),
      features({ variant: 'cards', items: [['◎', 'Product strategy', 'Discovery sprints, roadmaps and business cases.'], ['◐', 'UX & UI design', 'Research, prototyping and design systems.'], ['⌘', 'Engineering', 'React, Next.js, React Native, Node and cloud.'], ['↗', 'Growth', 'CRO, analytics and experimentation.']] }),
      faq([['What does a project cost?', 'MVPs typically start at R350,000; websites from R120,000.'], ['Do you work with startups?', 'Yes — about half our clients are funded startups.']]),
      footer({ variant: 'wordmark', socials: ['LinkedIn', 'Dribbble', 'Instagram'], bg: 'default' }),
    ]),
    page('Contact', '/contact', [nav({ variant: 'floating' }), contact({ title: 'Tell us about your project', fields: [['Name', 'text', true], ['Company', 'text', false], ['Email', 'email', true], ['Budget', 'text', false], ['What are you building?', 'textarea', true]], submit: 'Send brief', form: 'Project brief' }), footer({ variant: 'wordmark', socials: ['LinkedIn'], bg: 'default' })]),
  ],
});

export const fable = defineTemplate({
  id: 'fable-co', name: 'Fable & Co', tagline: 'Branding & design studio', category: 'Agencies & Creative',
  description: 'A type-led studio site with oversized editorial headings, a photographic case-study grid, numbered services, studio team and project enquiry.',
  industries: ['Branding', 'Graphic design', 'Creative studio'], styles: ['Editorial', 'Minimal'], keywords: ['branding', 'brand identity', 'logo design', 'graphic design', 'design studio', 'creative', 'packaging', 'agency'],
  features: ['gallery', 'forms'], defaultName: 'Fable & Co', featured: true, popularity: 92, addedAt: '2026-11-20',
  palette: ['#151412', '#E4572E', '#EDE6DA', '#F7F3EC', '#2D5D7B'],
  theme: theme({ primary: '#151412', accent: '#E4572E', background: '#F7F3EC', surface: '#EDE6DA', text: '#151412', headingFont: 'Instrument Serif', bodyFont: 'Inter Tight', radius: 'none' }),
  globalStyles: { buttonStyle: 'outline', headingScale: 1.3, sectionSpacing: 1.1, customCss: PREMIUM_CSS + '& .ewd-h1{letter-spacing:-.035em;line-height:.95}& .ewd-h2{letter-spacing:-.025em}& .ewd-eyebrow{font-family:ui-monospace,monospace;font-size:11px}& .ewd-bento-cell{border-radius:0}& .ewd-btn-primary{background:var(--c-text);color:var(--c-bg);border-color:var(--c-text)}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'minimal', cta: ['Start a project', '/contact'] }),
      hero({ layout: 'editorial', eyebrow: 'Independent brand studio{{at}}', title: 'We build brands people remember.', sub: 'Strategy, identity and design for companies that refuse to look like everyone else.', primary: ['See the work', '/work'], secondary: ['Start a project', '/contact'], image: photo('1768471125958-78556538fadc', 1800) }, { pad: 'xl' }),
      marquee(['Brand strategy', 'Identity systems', 'Packaging', 'Art direction', 'Websites', 'Campaigns'], { sep: '/' }, { bg: 'default' }),
      bento({ eyebrow: 'Selected work', title: 'Recent projects', items: [['Northside Coffee — identity', 'A warm, modular system for a growing roastery.', photo('1664638413302-d1ca29ac885b', 1600), 'large'], ['Atlas Books — packaging', 'Tactile, typographic, unmistakable.', photo('1636247499734-893da2bcfc1c', 900), 'tall'], ['Kora Studio — colour system', '', photo('1561070791-2526d30994b5', 900), 'small'], ['Field Notes — type study', '', photo('1498075702571-ecb018f3752d', 900), 'small']] }),
      features({ variant: 'numbered', eyebrow: 'Services', title: 'What we do', items: [['', 'Brand strategy', 'Positioning, naming and the story behind it.'], ['', 'Identity design', 'Logos, type, colour and the system that holds it together.'], ['', 'Packaging & print', 'Objects people want to keep.'], ['', 'Digital', 'Websites and product design that feel like the brand.']] }, { bg: 'muted' }),
      about({ variant: 'split', eyebrow: 'The studio', title: 'Small team. Senior people. No hand-offs.', text: 'The people you meet are the people who do the work. We keep the studio small on purpose, so every project gets our full attention — from the first workshop to the final file.', image: photo('1565791380713-1756b9a05343', 1200, 1400), side: 'left', cta: ['Meet the studio', '/studio'] }, { pad: 'xl' }),
      cta({ variant: 'split', title: 'Have something worth building?', text: 'Tell us about it — we reply within two working days.', button: ['Start a project', '/contact'], image: photo('1558655146-d09347e92766', 1400) }, { bg: 'dark' }),
      footer({ variant: 'wordmark', tagline: 'Brand strategy & design.', socials: ['Instagram', 'Behance', 'LinkedIn'] }),
    ]),
    page('Work', '/work', [
      nav({ variant: 'minimal', cta: ['Start a project', '/contact'] }),
      header('Work', 'A selection of identities, packaging and digital projects.', { eyebrow: 'Portfolio' }),
      gallery({ variant: 'masonry', images: [[photo('1664638413302-d1ca29ac885b', 1200), 'Northside Coffee'], [photo('1636247499734-893da2bcfc1c', 1200), 'Atlas Books'], [photo('1658863025658-4a259cc68fc9', 1200), 'Paper & Co'], [photo('1561070791-36c11767b26a', 1200), 'Gradient study'], [photo('1716471330463-f475b00f0506', 1200), 'Colour library'], [photo('1586717791821-3f44a563fa4c', 1200), 'Product sketches'], [photo('1561070791-2526d30994b5', 1200), 'Kora Studio'], [photo('1498075702571-ecb018f3752d', 1200), 'Lettering']] }),
      cta({ variant: 'center', title: 'Like what you see?', button: ['Start a project', '/contact'] }, { bg: 'muted' }),
      footer({ variant: 'wordmark', tagline: 'Brand strategy & design.', socials: ['Instagram', 'Behance', 'LinkedIn'] }),
    ]),
    page('Services', '/services', [
      nav({ variant: 'minimal', cta: ['Start a project', '/contact'] }),
      header('Services', 'Everything a brand needs to launch, grow and stay consistent.', { layout: 'split', image: photo('1716471330463-f475b00f0506', 1400), eyebrow: 'Capabilities' }),
      features({ variant: 'list', items: [['01', 'Discovery workshop', 'Two days to agree on who you are and where you’re going.'], ['02', 'Naming & verbal identity', 'Names, taglines and tone of voice.'], ['03', 'Visual identity', 'Logo suite, typography, colour, imagery and guidelines.'], ['04', 'Packaging', 'Structure, print and production management.'], ['05', 'Website design', 'Built in-house, handed over ready to edit.'], ['06', 'Brand support', 'A monthly retainer for everything that comes next.']] }),
      faq([['How long does a brand identity take?', 'Most identity projects take 8 to 12 weeks.'], ['Do you work with start-ups?', 'Yes — we have a fixed-scope launch package for new businesses.'], ['Where are you based?', 'We work with clients across South Africa and abroad.']], 'Good questions', { bg: 'muted' }),
      footer({ variant: 'wordmark', tagline: 'Brand strategy & design.', socials: ['Instagram', 'Behance', 'LinkedIn'] }),
    ]),
    page('Studio', '/studio', [
      nav({ variant: 'minimal', cta: ['Start a project', '/contact'] }),
      header('The studio', 'Designers, writers and strategists who like hard problems.', { layout: 'cover', image: photo('1613759612065-d5971d32ca49', 2000) }),
      team([['Lerato M.', 'Creative Director', photo('1496203695688-3b8985780d6a', 800, 1000)], ['James K.', 'Design Lead', photo('1587397845856-e6cf49176c70', 800, 1000)], ['Amara N.', 'Strategist', photo('1517462964-21fdcec3f25b', 800, 1000)], ['Pieter V.', 'Designer', photo('1576558656222-ba66febe3dec', 800, 1000)]], 'The people'),
      footer({ variant: 'wordmark', tagline: 'Brand strategy & design.', socials: ['Instagram', 'Behance', 'LinkedIn'] }),
    ]),
    page('Contact', '/contact', [
      nav({ variant: 'minimal' }),
      contact({ title: 'Start a project', text: 'Tell us a little about what you need. We reply within two working days.', fields: [['Name', 'text', true], ['Email', 'email', true], ['Company', 'text', false], ['Budget', 'text', false], ['About the project', 'textarea', true]], submit: 'Send', form: 'Project enquiry' }),
      footer({ variant: 'wordmark', tagline: 'Brand strategy & design.', socials: ['Instagram', 'Behance', 'LinkedIn'] }),
    ]),
  ],
});

export const signalGrowth = defineTemplate({
  id: 'signal-growth', name: 'Signal', tagline: 'Performance marketing agency', category: 'Agencies & Creative',
  description: 'A data-driven marketing agency site with results stats, service packages, client logos and a free audit form.',
  industries: ['Marketing agency', 'SEO', 'Social media', 'Paid ads'], styles: ['Tech', 'Bold'], keywords: ['marketing agency', 'digital marketing', 'seo', 'social media', 'ads', 'ppc', 'growth', 'leads'],
  features: ['pricing', 'forms'], defaultName: 'Signal Growth', popularity: 77, addedAt: '2026-10-06',
  palette: ['#0A1F44', '#1D4ED8', '#93C5FD', '#EFF6FF', '#F97316'],
  theme: theme({ primary: '#0A1F44', accent: '#F97316', background: '#FFFFFF', surface: '#EFF4FF', text: '#0A1F44', headingFont: 'Plus Jakarta Sans', bodyFont: 'Plus Jakarta Sans', radius: 'lg' }),
  globalStyles: { buttonStyle: 'solid', headingScale: 1.02, customCss: '& .ewd-h1,& .ewd-h2{font-weight:800;letter-spacing:-.035em}' },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Free audit', '/audit'] }),
      hero({ layout: 'split', eyebrow: 'Google & Meta partner', title: 'More leads. Lower cost per sale.', sub: 'SEO, paid ads and social that pay for themselves — with reporting you can actually understand.', primary: ['Get a free audit', '/audit'], secondary: ['See results', '/results'], image: 'art:dashboard:hero' }),
      logos(['Bloom Florists', 'Swart Engineering', 'Lumen Health', 'Urban Gym', 'Cape Motors'], 'Growing 120+ local brands'),
      stats([['3.4×', 'Average ROAS'], ['-42%', 'Cost per lead'], ['R48m', 'Client revenue tracked'], ['93%', 'Retention']], { variant: 'cards' }),
      features({ variant: 'cards', eyebrow: 'Services', title: 'Channels that compound', items: [['🔎', 'SEO', 'Technical fixes, content and local search that ranks.'], ['🎯', 'Paid search & social', 'Google, Meta, TikTok and LinkedIn campaigns.'], ['📱', 'Social content', 'Short-form video and creatives that stop the scroll.'], ['📊', 'Analytics', 'GA4, call tracking and live dashboards.']] }, { bg: 'muted' }),
      quotes([['Our leads tripled in four months and cost per lead halved.', 'Pieter Swart', 'Swart Engineering'], ['Finally an agency that shows us exactly where the money goes.', 'Naledi Dube', 'Bloom Florists'], ['Fast, transparent, effective.', 'Ravi Moodley', 'Cape Motors']], { variant: 'marquee' }),
      cta({ variant: 'boxed', title: 'Where are you leaking leads?', text: 'Get a free 20-point audit of your website, ads and SEO.', button: ['Get my free audit', '/audit'] }),
      footer({ tagline: 'Performance marketing for growing businesses.', socials: ['LinkedIn', 'Instagram'] }),
    ]),
    page('Pricing', '/pricing', [nav({ cta: ['Free audit', '/audit'] }), header('Packages', 'Month-to-month. Ad spend billed separately.'), pricing({ plans: [{ name: 'Local', price: 'R6,500', period: '/mo', features: ['Google Business Profile', 'Local SEO', 'Google Ads (1 campaign)', 'Monthly report'] }, { name: 'Growth', price: 'R14,900', period: '/mo', features: ['Everything in Local', 'Meta & TikTok ads', '8 social creatives', 'Live dashboard', 'Fortnightly call'], featured: true }, { name: 'Scale', price: 'R29,000', period: '/mo', features: ['Everything in Growth', 'Content & link building', 'CRO testing', 'Dedicated strategist'] }] }), faq([['Is there a minimum term?', 'No lock-in. We earn your business every month.'], ['What ad budget do I need?', 'We recommend at least R5,000/month to start.']], 'FAQs', { bg: 'muted' }), footer({ socials: ['LinkedIn'] })]),
    page('Results', '/results', [nav({ cta: ['Free audit', '/audit'] }), header('Case studies', 'Real numbers from real clients.'), bento({ items: [['Swart Engineering', 'Leads +212% in 4 months via Google Ads and SEO.', 'art:dashboard:c1', 'large'], ['Bloom Florists', 'ROAS 5.1× on Mother’s Day campaigns.', photo('1503149779833-1de50ebe5f8a', 1000), 'tall'], ['Urban Gym', '400 new members from TikTok.', photo('1579454566790-f9e5697ddf36', 1000), 'wide'], ['Cape Motors', 'Cost per test drive -38%.', '', 'small']] }), footer({ socials: ['LinkedIn'] })]),
    page('Free audit', '/audit', [nav(), contact({ title: 'Get your free marketing audit', text: 'We’ll review your website, ads and search presence and send a video walkthrough within 3 days.', fields: [['Name', 'text', true], ['Email', 'email', true], ['Website', 'text', true], ['Monthly marketing budget', 'text', false], ['Biggest challenge', 'textarea', false]], submit: 'Request audit', form: 'Free audit' }), footer({ socials: ['LinkedIn'] })]),
  ],
  navExclude: ['/audit'],
});

// ============ PHOTOGRAPHY & PORTFOLIOS ============
export const lumen = defineTemplate({
  id: 'lumen', name: 'Lumen', tagline: 'Photographer portfolio (dark)', category: 'Photography & Portfolios',
  description: 'A cinematic dark portfolio that lets the images speak — full-bleed portraits, masonry galleries, session packages and online booking with deposits.',
  industries: ['Photographer', 'Portrait', 'Commercial photography'], styles: ['Dark', 'Minimal', 'Editorial'], keywords: ['photographer', 'photography', 'portfolio', 'portraits', 'shoots', 'photo studio', 'commercial'],
  features: ['gallery', 'bookings', 'pricing'], defaultName: 'Lumen Studio', featured: true, popularity: 93, addedAt: '2026-11-20',
  palette: ['#0A0A0A', '#262626', '#B0A89A', '#161616', '#E7D7B8'],
  theme: theme({ primary: '#0A0A0A', accent: '#E7D7B8', background: '#0B0B0B', surface: '#151515', text: '#ECE8E1', headingFont: 'Syne', bodyFont: 'Inter', radius: 'none' }),
  globalStyles: { buttonStyle: 'outline', headingScale: 1.15, sectionSpacing: 1.15, customCss: PREMIUM_CSS + '& .ewd-h1{font-weight:700;letter-spacing:-.04em;text-transform:uppercase}& .ewd-h2{font-weight:600;letter-spacing:-.03em}& .ewd-gallery .ewd-ratio img{filter:grayscale(.15)}& .ewd-gallery figure:hover .ewd-ratio img{filter:none}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'minimal', cta: ['Book a session', '/book'] }),
      hero({ layout: 'cover', eyebrow: 'Portrait & editorial photographer{{at}}', title: 'Light, honestly.', sub: 'Quiet, cinematic portraits for people, brands and publications.', primary: ['View portfolio', '/portfolio'], secondary: ['Book a session', '/book'], image: photo('1506863530036-1efeddceb993', 2200) }, { full: true }),
      gallery({ variant: 'masonry', title: 'Recent work', images: [[photo('1496203695688-3b8985780d6a', 1200)], [photo('1489493512598-d08130f49bea', 1200)], [photo('1508186225823-0963cf9ab0de', 1200)], [photo('1770764368979-fe80e163bbf4', 1200)], [photo('1587397845856-e6cf49176c70', 1200)], [photo('1520529277867-dbf8c5e0b340', 1200)]] }, { pad: 'xl' }),
      about({ variant: 'split', eyebrow: 'About', title: 'Patient, unhurried, unposed.', text: 'I photograph people as they are — with natural light, plenty of time and a calm set. Replace this with your own approach, background and the kind of work you love.', image: photo('1517462964-21fdcec3f25b', 1200, 1500), side: 'right', shape: 'portrait', cta: ['Sessions & pricing', '/sessions'] }, { bg: 'muted', pad: 'xl' }),
      image(photo('1784131164413-849ec9f15608', 2400), 'Personal work — the coast', 'full', { pad: 'none' }),
      cta({ variant: 'center', title: 'Let’s make something honest.', text: 'Portrait, brand and editorial sessions — booked online with a 30% deposit.', button: ['Book a session', '/book'] }, { pad: 'xl' }),
      footer({ variant: 'wordmark', tagline: 'Portrait & editorial photography.', socials: ['Instagram', 'Behance'] }),
    ]),
    page('Portfolio', '/portfolio', [
      nav({ variant: 'minimal', cta: ['Book a session', '/book'] }),
      header('Portfolio', 'Portraits, people and places.', { eyebrow: 'Selected work' }),
      gallery({ variant: 'masonry', images: [[photo('1506863530036-1efeddceb993', 1200), 'Portrait'], [photo('1555655139-6098ba690004', 1200), 'Portrait'], [photo('1470164971321-eb5ac2c35f2e', 1200), 'Landscape'], [photo('1581841064838-a470c740e8ee', 1200), 'Editorial'], [photo('1773777477744-d0647ec966e3', 1200), 'Landscape'], [photo('1667053508464-eb11b394df83', 1200), 'Portrait'], [photo('1534400984015-ec242122bc65', 1200), 'Landscape'], [photo('1576558656222-ba66febe3dec', 1200), 'Portrait']] }),
      footer({ variant: 'wordmark', tagline: 'Portrait & editorial photography.', socials: ['Instagram', 'Behance'] }),
    ]),
    page('Sessions', '/sessions', [
      nav({ variant: 'minimal', cta: ['Book a session', '/book'] }),
      header('Sessions', 'Clear packages. Beautiful files. No surprises.', { layout: 'split', image: photo('1496203695688-3b8985780d6a', 1400) }),
      pricing({ plans: [{ name: 'Portrait', price: 'R2 800', features: ['1 hour', 'Studio or location', '15 edited images'], cta: ['Book', '/book'] }, { name: 'Personal brand', price: 'R5 500', features: ['3 hours', '2 locations', '40 edited images', 'Outfit changes'], featured: true, cta: ['Book', '/book'] }, { name: 'Commercial', price: 'From R12 000', features: ['Half or full day', 'Usage licence', 'Retouching included'], cta: ['Enquire', '/book'] }] }),
      faq([['When do I get my photos?', 'Edited galleries are delivered within 10 working days.'], ['Can we shoot on location?', 'Yes — travel within 30 km is included.'], ['How do deposits work?', 'A 30% deposit secures your date and is deducted from the total.']], 'Good to know', { bg: 'muted' }),
      footer({ variant: 'wordmark', tagline: 'Portrait & editorial photography.', socials: ['Instagram', 'Behance'] }),
    ]),
    page('Book', '/book', [
      nav({ variant: 'minimal' }),
      booking('Book a session', 'appointment', 'Choose a session and time — a 30% deposit secures your date.'),
      footer({ variant: 'wordmark', tagline: 'Portrait & editorial photography.', socials: ['Instagram', 'Behance'] }),
    ]),
  ],
  navExclude: ['/book'],
  business: { services: [appt('Portrait session', 60, 2800, 'One hour, 15 edited images.', 840), appt('Personal brand session', 180, 5500, 'Three hours, 40 edited images.', 1650)] },
});

export const frameStudio = defineTemplate({
  id: 'frame-studio', name: 'Frame', tagline: 'Wedding photographer', category: 'Photography & Portfolios',
  description: 'A romantic, light-filled wedding photography site with photo collage hero, love-story testimonials and collections.',
  industries: ['Wedding photographer', 'Videographer'], styles: ['Luxury', 'Warm', 'Classic'], keywords: ['wedding photographer', 'wedding', 'engagement', 'bride', 'elopement', 'videographer'],
  features: ['gallery', 'pricing', 'forms'], defaultName: 'Frame & Fable Weddings', popularity: 79, addedAt: '2026-09-29',
  palette: ['#4B3B35', '#B98B73', '#EBD9CC', '#FBF6F2', '#9E7C5E'],
  theme: theme({ primary: '#4B3B35', accent: '#B98B73', background: '#FFFCF9', surface: '#F6EDE6', text: '#3E322D', headingFont: 'Cormorant Garamond', bodyFont: 'Raleway', radius: 'none' }),
  globalStyles: { buttonStyle: 'sharp', headingScale: 1.2, sectionSpacing: 1.15, customCss: '& .ewd-h1,& .ewd-h2{font-style:italic;font-weight:500}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'centered', cta: ['Check my date', '/contact'] }),
      hero({ layout: 'collage', eyebrow: 'Wedding photography', title: 'For the moments you’ll want to live again.', sub: 'Natural, timeless wedding photography for couples who care more about feeling than posing.', primary: ['Check my date', '/contact'], secondary: ['View weddings', '/weddings'], image: 'art:portrait:h1', image2: photo('1598764557991-b9f211b73b81', 1000), image3: photo('1617724975854-70b5d0cedb0a', 1000) }),
      quotes([['We cried looking at our gallery. You captured every feeling of the day.', 'Ayesha & Daniel', 'Franschhoek'], ['Calm, kind and so talented. Our families still talk about her.', 'Kim & Sipho', 'Magaliesberg']], { variant: 'spotlight' }, { bg: 'muted' }),
      gallery({ variant: 'carousel', title: 'Recent weddings', images: [[photo('1622277430358-f4d134452e2e', 1000), 'Ayesha & Daniel'], ['art:portrait:g2', 'Kim & Sipho'], [photo('1470058869958-2a77ade41c02', 1000), 'Lerato & James'], [photo('1708203793477-fdc9532830ac', 1000), 'Elopement in the Berg']] }),
      about({ title: 'Hello, I’m Claire', text: 'I’ve photographed more than 180 weddings across South Africa. I believe the best photographs happen when you forget I’m there.', image: 'art:portrait:me', shape: 'arch', side: 'right', cta: ['Get to know me', '/about'] }),
      cta({ variant: 'image', title: 'Now booking 2027 weddings', button: ['Check my date', '/contact'], image: photo('1563808599481-34a342e44508', 1600) }),
      footer({ variant: 'compact', socials: ['Instagram', 'Pinterest'] }),
    ]),
    page('Weddings', '/weddings', [nav({ variant: 'centered', cta: ['Check my date', '/contact'] }), header('Real weddings', 'Stories from the last few seasons.'), gallery({ variant: 'masonry', images: [['art:portrait:w1'], [photo('1612883833766-7930d960e16f', 1000)], [photo('1518531933037-91b2f5f229cc', 1000)], ['art:portrait:w4'], [photo('1532454781337-fc3edff34f91', 1000)], [photo('1673285226383-08a92159b5d3', 1000)]] }), footer({ variant: 'compact', socials: ['Instagram', 'Pinterest'] })]),
    page('Collections', '/collections', [nav({ variant: 'centered', cta: ['Check my date', '/contact'] }), header('Collections', 'Every collection includes an online gallery and print rights.'), pricing({ plans: [{ name: 'Elopement', price: 'R9,500', features: ['Up to 3 hours', '200+ images', 'Online gallery'], cta: ['Enquire', '/contact'] }, { name: 'Classic', price: 'R18,500', features: ['8 hours', '600+ images', 'Second shooter', 'Engagement shoot'], featured: true, cta: ['Enquire', '/contact'] }, { name: 'Heirloom', price: 'R27,000', features: ['Full day', 'Second shooter', 'Engagement shoot', 'Fine-art album'], cta: ['Enquire', '/contact'] }] }), faq([['Do you travel?', 'Yes — travel within 100 km is included.'], ['When will we receive our photos?', 'A sneak peek in 48 hours, the full gallery in 6 weeks.']], 'Questions', { bg: 'muted' }), footer({ variant: 'compact', socials: ['Instagram', 'Pinterest'] })]),
    page('About', '/about', [nav({ variant: 'centered', cta: ['Check my date', '/contact'] }), header('About Claire'), about({ variant: 'overlap', title: 'A storyteller first', text: 'Before photography I was a journalist. I still approach weddings the same way — looking for the real story, the in-between moments, the glances nobody else sees.', image: 'art:portrait:ab' }), footer({ variant: 'compact', socials: ['Instagram'] })]),
    page('Contact', '/contact', [nav({ variant: 'centered' }), contact({ title: 'Check my date', fields: [['Your names', 'text', true], ['Email', 'email', true], ['Wedding date', 'text', true], ['Venue', 'text', false], ['Tell me about your day', 'textarea', false]], submit: 'Send enquiry', form: 'Wedding enquiry' }), footer({ variant: 'compact', socials: ['Instagram'] })]),
  ],
});

export const canvasFolio = defineTemplate({
  id: 'canvas-folio', name: 'Canvas', tagline: 'Illustrator & designer portfolio', category: 'Photography & Portfolios',
  description: 'A playful, colourful portfolio for illustrators and designers — pattern artwork, bento projects and a shop for prints.',
  industries: ['Illustrator', 'Designer', 'Artist'], styles: ['Playful', 'Bold'], keywords: ['illustrator', 'illustration', 'artist', 'designer portfolio', 'art prints', 'freelance designer', 'portfolio'],
  features: ['store', 'gallery', 'forms'], defaultName: 'Nomsa Draws', popularity: 63, addedAt: '2026-10-30',
  palette: ['#1F1A3D', '#FF6B6B', '#FFD166', '#FFF6E5', '#06D6A0'],
  theme: theme({ primary: '#1F1A3D', accent: '#FF6B6B', background: '#FFF6E5', surface: '#FFE9C2', text: '#1F1A3D', headingFont: 'Rubik', bodyFont: 'Rubik', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.08, customCss: '& .ewd-h1{font-weight:700}' },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Hire me', '/contact'] }),
      hero({ layout: 'split', eyebrow: 'Illustrator & visual designer', title: 'Drawing joyful worlds for brands, books and walls.', sub: 'Hi, I’m {{name}}. I make bright, characterful illustrations for clients around the world.', primary: ['See my work', '/work'], secondary: ['Shop prints', '/shop'], image: 'art:pattern:hero', shape: 'blob' }),
      logos(['Inkwell Press', 'Soundwave', 'Flame & Co', 'Staywell', 'Thread & Co'], 'Clients include', { bg: 'default' }),
      bento({ title: 'Recent projects', items: [['Penguin picture book', '32 illustrated pages for a children’s book.', 'art:pattern:b1', 'large'], ['Soundwave Year in Review', 'Animated stickers for the SA campaign.', 'art:mesh:b2', 'tall'], ['Mural for Flame & Co', 'Six-metre wall in Maboneng.', 'art:pattern:b3', 'wide'], ['Packaging', 'Limited-edition tea tins.', '', 'small']] }),
      products('Prints & goodies', 4),
      cta({ variant: 'boxed', title: 'Got a project in mind?', text: 'Commissions open for 2027.', button: ['Let’s chat', '/contact'] }),
      footer({ variant: 'compact', socials: ['Instagram', 'Dribbble', 'TikTok'] }),
    ]),
    page('Work', '/work', [nav({ cta: ['Hire me', '/contact'] }), header('Work', 'Editorial, publishing, packaging and murals.'), gallery({ variant: 'grid', images: [['art:pattern:w1', 'Book cover'], ['art:mesh:w2', 'Album art'], ['art:pattern:w3', 'Mural'], [photo('1536882240095-0379873feb4e', 1000), 'Packaging'], ['art:pattern:w5', 'Editorial'], ['art:mesh:w6', 'Character design']] }), footer({ variant: 'compact', socials: ['Instagram'] })]),
    page('Shop', '/shop', [nav({ cta: ['Hire me', '/contact'] }), header('Shop', 'Giclée prints, stickers and tote bags.'), products('All items', 12, { filters: true }), footer({ variant: 'compact', socials: ['Instagram'] })]),
    page('Contact', '/contact', [nav(), contact({ title: 'Let’s make something', fields: [['Name', 'text', true], ['Email', 'email', true], ['Project type', 'text', false], ['Budget & timeline', 'text', false], ['Tell me more', 'textarea', true]], form: 'Commission' }), footer({ variant: 'compact', socials: ['Instagram'] })]),
  ],
  products: [
    { name: 'Jacaranda Season — A3 print', price: 450, description: 'Giclée print on 300gsm cotton rag.', image: 'art:pattern:s1:800x1000', category: 'Prints' },
    { name: 'City Birds — A4 print', price: 320, description: 'Giclée print, signed.', image: 'art:pattern:s2:800x1000', category: 'Prints' },
    { name: 'Sticker pack', price: 85, description: '8 waterproof vinyl stickers.', image: 'art:mesh:s3:800x800', category: 'Goodies' },
    { name: 'Tote bag', price: 220, description: 'Organic cotton, screen-printed.', image: 'art:fashion:s4:800x800', category: 'Goodies' },
  ],
});

// ============ PERSONAL BRANDS ============
export const elevate = defineTemplate({
  id: 'elevate-coach', name: 'Elevate', tagline: 'Life & business coach', category: 'Personal Brands',
  description: 'A warm personal-brand site for coaches: portrait hero, programmes with pricing, discovery-call booking and a podcast/blog.',
  industries: ['Coach', 'Consultant', 'Mentor'], styles: ['Warm', 'Minimal'], keywords: ['coach', 'life coach', 'business coach', 'coaching', 'mentor', 'mindset', 'leadership coach'],
  features: ['bookings', 'pricing', 'blog', 'newsletter'], defaultName: 'Thandi Mokoena', featured: true, popularity: 82, addedAt: '2026-09-14',
  palette: ['#2E2A4F', '#8C6BB1', '#E9DDF5', '#FBF8FF', '#F2A65A'],
  theme: theme({ primary: '#2E2A4F', accent: '#8C6BB1', background: '#FDFBFF', surface: '#F2EAFB', text: '#2E2A4F', headingFont: 'DM Serif Display', bodyFont: 'DM Sans', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.06 },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Book a free call', '/book'] }),
      hero({ layout: 'split', eyebrow: 'Certified leadership coach', title: 'Lead with clarity. Live with intention.', sub: 'I help ambitious women step into leadership without burning out — through 1:1 coaching, group programmes and talks.', primary: ['Book a free discovery call', '/book'], secondary: ['Programmes', '/programmes'], image: 'art:portrait:hero', shape: 'circle' }),
      logos(['Kestrel Bank', 'Meridian Health', 'Greenfield Market', 'Ideas Summit Soweto'], 'As featured with', { bg: 'default' }),
      features({ variant: 'minimal', title: 'Sound familiar?', items: [['✓', 'You’re great at your job — but feel stuck', 'You know you’re capable of more, but don’t know the next step.'], ['✓', 'You’re always “on”', 'Work bleeds into evenings and weekends.'], ['✓', 'You doubt your voice', 'Imposter syndrome holds you back in big rooms.']] }, { bg: 'muted' }),
      about({ title: 'Hi, I’m {{name}}', text: 'After 15 years in corporate leadership I burned out — and rebuilt my life around what really matters. Since 2019 I’ve coached 400+ women to lead with confidence and calm.', image: 'art:portrait:about', shape: 'arch', cta: ['My story', '/about'] }),
      quotes([['Working with Thandi was the turning point in my career. I got the promotion — and my weekends back.', 'Ayanda N.', 'Head of Marketing'], ['Practical, warm and challenging in the best way.', 'Michelle R.', 'Founder']], { variant: 'cards' }),
      newsletter('Sunday Notes', 'A short, honest letter on leadership and life, every Sunday.', 'Join 6,000 readers', { bg: 'primary' }),
      footer({ variant: 'compact', socials: ['Instagram', 'LinkedIn', 'YouTube'] }),
    ]),
    page('Programmes', '/programmes', [nav({ cta: ['Book a free call', '/book'] }), header('Ways to work with me', 'Choose the support that fits.'), pricing({ plans: [{ name: 'Clarity Session', price: 'R1,800', period: 'once-off', features: ['90-minute deep dive', 'Personal action plan', 'Follow-up email'], cta: ['Book', '/book'] }, { name: 'Rise 1:1 Coaching', price: 'R4,500', period: '/month', features: ['2 sessions per month', 'WhatsApp support', 'Leadership assessments', '3-month minimum'], featured: true, cta: ['Apply', '/book'] }, { name: 'Lead Circle', price: 'R1,200', period: '/month', features: ['Monthly group coaching', 'Community of peers', 'Masterclass library'], cta: ['Join', '/book'] }] }), faq([['Is coaching the same as therapy?', 'No — coaching focuses on goals and action, not healing past trauma.'], ['Do you coach online?', 'Yes, all sessions are on Zoom.']], 'Questions', { bg: 'muted' }), footer({ variant: 'compact', socials: ['Instagram', 'LinkedIn'] })]),
    page('About', '/about', [nav({ cta: ['Book a free call', '/book'] }), header('My story'), about({ variant: 'overlap', title: 'From burnout to balance', text: 'In 2018 I was a regional director working 70-hour weeks. One morning I couldn’t get out of bed. What followed was a year of rebuilding — and the discovery of what I was really meant to do.', image: 'art:portrait:story' }), stats([['400+', 'Women coached'], ['ICF', 'Certified'], ['15 yrs', 'Corporate leadership']], { variant: 'divided' }), footer({ variant: 'compact', socials: ['Instagram', 'LinkedIn'] })]),
    page('Blog', '/blog', [nav({ cta: ['Book a free call', '/book'] }), header('Articles & podcast'), blog('Latest', 9), footer({ variant: 'compact', socials: ['Instagram'] })]),
    page('Book', '/book', [nav(), booking('Book a free 20-minute discovery call', 'appointment', 'Let’s see if we’re a good fit — no pressure.'), footer({ variant: 'compact', socials: ['Instagram'] })]),
  ],
  navExclude: ['/book'],
  business: { services: [appt('Discovery call', 20, 0, 'A free chat to see if we’re a fit.'), appt('Clarity Session', 90, 1800, 'A 90-minute deep dive.', 900)] },
  posts: [
    { title: 'How to say no without guilt', excerpt: 'Boundaries are a leadership skill.', content: 'Saying no is how you protect your yes. Here are three scripts I use with clients.', cover: photo('1592150621744-aca64f48394a', 1000), author: '{{name}}' },
    { title: 'Episode 12: Leading through uncertainty', excerpt: 'A conversation with three CEOs.', content: 'Listen to this week’s episode.', cover: 'art:mesh:p2', author: '{{name}}' },
  ],
});

export const keynote = defineTemplate({
  id: 'keynote-speaker', name: 'Keynote', tagline: 'Speaker & author', category: 'Personal Brands',
  description: 'A bold, dark personal-brand site for speakers and authors: cinematic portrait hero, talk topics, upcoming events and a book shop.',
  industries: ['Speaker', 'Author', 'Thought leader'], styles: ['Bold', 'Dark', 'Editorial'], keywords: ['speaker', 'keynote', 'author', 'motivational speaker', 'book', 'thought leader', 'public speaking'],
  features: ['events', 'store', 'forms'], defaultName: 'David Mensah', premium: true, popularity: 67, addedAt: '2026-10-14',
  palette: ['#0C0C0C', '#2A2A2A', '#BDBDBD', '#151515', '#FF3B1F'],
  theme: theme({ primary: '#0C0C0C', accent: '#FF3B1F', background: '#0C0C0C', surface: '#161616', text: '#F5F5F5', headingFont: 'Anton', bodyFont: 'Inter', radius: 'none' }),
  globalStyles: { buttonStyle: 'sharp', headingScale: 1.1, customCss: '& .ewd-h1,& .ewd-h2{text-transform:uppercase;font-weight:400;letter-spacing:.01em;line-height:.95}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'minimal', cta: ['Book David', '/booking'] }),
      hero({ layout: 'cover', eyebrow: 'Keynote speaker · Bestselling author', title: 'Ideas that move rooms.', sub: 'Talks on resilience, innovation and leading through change — delivered to 300,000+ people on four continents.', primary: ['Book David to speak', '/booking'], secondary: ['Watch the showreel', '/talks'], image: photo('1459749411175-04bf5292ceea', 1600) }, { full: true }),
      logos(['Brightline', 'Halden Advisory', 'Signal Mobile', 'Ideas Summit', 'Oakridge Life', 'Northwind'], 'Has spoken for', { bg: 'default' }),
      features({ variant: 'numbered', eyebrow: 'Keynotes', title: 'Signature talks', items: [['01', 'The Comeback Code', 'What elite athletes and founders know about bouncing back.'], ['02', 'Unstuck', 'Practical innovation for teams that feel stuck.'], ['03', 'Lead Loud', 'Leadership, courage and culture in a noisy world.']] }),
      about({ variant: 'banner', eyebrow: 'The book', title: '“The Comeback Code” — out now', text: 'A national bestseller on resilience, now in its fourth printing. Signed copies available in the shop.', image: 'art:books:book', cta: ['Order a signed copy', '/shop'] }, { bg: 'muted' }),
      events('Upcoming appearances', 'Public talks and festivals.', 3),
      cta({ variant: 'center', title: 'Make your next event unforgettable.', button: ['Check availability', '/booking'] }, { bg: 'accent' }),
      footer({ variant: 'wordmark', socials: ['LinkedIn', 'YouTube', 'Instagram'], bg: 'default' }),
    ]),
    page('Talks', '/talks', [nav({ variant: 'minimal', cta: ['Book David', '/booking'] }), header('Talks', 'Keynotes, workshops and fireside chats.', {}, { bg: 'default' }), { type: 'video', props: { title: 'Showreel', url: '', poster: photo('1563841930606-67e2bce48b78', 1000) }, style: { paddingY: 'lg' } }, quotes([['The highest-rated session in our conference’s history.', 'Events Director', 'Halden Advisory Africa'], ['Electric. Our team is still quoting him.', 'Head of People', 'Signal Mobile']], { variant: 'cards', avatars: false }), footer({ variant: 'wordmark', socials: ['LinkedIn', 'YouTube'], bg: 'default' })]),
    page('Shop', '/shop', [nav({ variant: 'minimal', cta: ['Book David', '/booking'] }), header('Shop', 'Books and courses.', {}, { bg: 'default' }), products('Books & more', 6), footer({ variant: 'wordmark', socials: ['LinkedIn'], bg: 'default' })]),
    page('Booking', '/booking', [nav({ variant: 'minimal' }), contact({ title: 'Booking enquiry', text: 'Fees from R45,000 for keynotes in South Africa. International enquiries welcome.', fields: [['Name', 'text', true], ['Organisation', 'text', true], ['Email', 'email', true], ['Event date & city', 'text', true], ['Audience size & theme', 'textarea', false]], submit: 'Check availability', form: 'Speaking enquiry' }), footer({ variant: 'wordmark', socials: ['LinkedIn'], bg: 'default' })]),
  ],
  navExclude: ['/booking'],
  products: [
    { name: 'The Comeback Code — signed hardcover', price: 380, description: 'Signed and dedicated on request.', image: 'art:books:b1:800x1000', category: 'Books' },
    { name: 'Unstuck — paperback', price: 260, description: 'The practical guide to team innovation.', image: 'art:books:b2:800x1000', category: 'Books' },
    { name: 'Comeback Code online course', price: 1450, description: '6 video modules and workbook.', image: 'art:dashboard:b3:800x800', category: 'Courses', type: 'digital' },
  ],
  business: { events: [
    { title: 'Leadership Summit — Johannesburg', description: 'Opening keynote: Lead Loud.', start: '{{date:+18:09:00}}', end: '{{date:+18:10:00}}', venue: 'Sandton Convention Centre', image: photo('1470229722913-7c0e2dbbafd3', 1000), tickets: [{ name: 'General', price: 950, quantity: 400 }], rsvpOnly: false, status: 'published' },
    { title: 'Book signing — Cape Town', description: 'Meet David and get your book signed.', start: '{{date:+32:17:30}}', end: '{{date:+32:19:00}}', venue: 'The Book Lounge', image: 'art:books:e2', tickets: [{ name: 'Free RSVP', price: 0, quantity: 80 }], rsvpOnly: true, status: 'published' },
  ] },
});

export const creatorHub = defineTemplate({
  id: 'creator-hub', name: 'Creator', tagline: 'Content creator & influencer', category: 'Personal Brands',
  description: 'A vibrant link-in-bio-plus site for creators: gradient hero, latest content, brand partnerships, merch shop and newsletter.',
  industries: ['Creator', 'Influencer', 'YouTuber', 'Podcaster'], styles: ['Playful', 'Bold'], keywords: ['creator', 'influencer', 'youtuber', 'content creator', 'tiktok', 'podcast', 'link in bio', 'merch'],
  features: ['store', 'newsletter', 'blog'], defaultName: 'Kea Creates', popularity: 61, addedAt: '2026-11-06',
  palette: ['#1B1036', '#7C3AED', '#F472B6', '#FDF4FF', '#FACC15'],
  theme: theme({ primary: '#1B1036', accent: '#D946EF', background: '#FFFFFF', surface: '#FAF0FF', text: '#1B1036', headingFont: 'Unbounded', bodyFont: 'Lexend', radius: 'full' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 0.95 },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Work with me', '/brands'] }),
      hero({ layout: 'centered', eyebrow: '1.2M across TikTok, YouTube & IG', title: 'Food, travel & chaotic good vibes.', sub: 'New videos every Tuesday and Friday. Grab the merch, join the newsletter, or let’s create something together.', primary: ['Latest videos', '/blog'], secondary: ['Shop merch', '/shop'], image: 'art:mesh:hero:1600x700' }),
      stats([['820K', 'TikTok'], ['260K', 'YouTube'], ['140K', 'Instagram'], ['12%', 'Avg. engagement']], { variant: 'cards' }),
      blog('Latest drops', 3, { bg: 'muted' }),
      products('Merch', 4),
      newsletter('Join the Kea Krew', 'Behind-the-scenes, early videos and giveaways. Once a week, never boring.', 'I’m in', { bg: 'primary' }),
      footer({ variant: 'compact', socials: ['TikTok', 'YouTube', 'Instagram'] }),
    ]),
    page('Brands', '/brands', [nav({ variant: 'floating' }), header('Brand partnerships', 'Authentic content that converts.'), logos(['Flame & Co', 'Soundwave', 'Nova Electronics', 'Greenfield Market', 'Ridewise Eats'], 'I’ve worked with', { bg: 'default' }), features({ variant: 'cards', items: [['🎬', 'Sponsored videos', 'Integrated YouTube and TikTok content.'], ['📸', 'Instagram campaigns', 'Reels, stories and carousels.'], ['🎤', 'Events & hosting', 'MC, launches and live streams.']] }), contact({ title: 'Let’s collaborate', fields: [['Name', 'text', true], ['Brand', 'text', true], ['Email', 'email', true], ['Campaign idea & budget', 'textarea', true]], form: 'Brand enquiry' }, { bg: 'muted' }), footer({ variant: 'compact', socials: ['TikTok', 'Instagram'] })]),
    page('Shop', '/shop', [nav({ variant: 'floating', cta: ['Work with me', '/brands'] }), header('Merch', 'Limited drops — when they’re gone, they’re gone.'), products('Shop', 12), footer({ variant: 'compact', socials: ['TikTok'] })]),
    page('Videos', '/blog', [nav({ variant: 'floating', cta: ['Work with me', '/brands'] }), header('Videos & posts'), blog('Everything', 12), footer({ variant: 'compact', socials: ['YouTube'] })]),
  ],
  products: [
    { name: 'Chaotic Good hoodie', price: 690, description: 'Heavyweight, embroidered.', image: 'art:fashion:m1:800x800', category: 'Apparel', variantLabel: 'Size', variants: ['S', 'M', 'L', 'XL'].map((n) => ({ id: n, name: n, price: 690, stock: 20 })) },
    { name: 'Spice blend trio', price: 180, description: 'My go-to seasonings from the channel.', image: photo('1633171036157-78d53387fdc0', 1000), category: 'Kitchen' },
    { name: 'Cap', price: 320, description: 'Dad cap, one size.', image: photo('1484704849700-f032a568e944', 1000), category: 'Apparel' },
    { name: 'Travel guide e-book', price: 120, description: '50 hidden gems across South Africa.', image: photo('1500835556837-99ac94a94552', 1000), category: 'Digital', type: 'digital' },
  ],
  posts: [
    { title: 'I ate only R50 meals for a week', excerpt: 'Budget food challenge — Johannesburg edition.', content: 'Watch the full video on YouTube.', cover: photo('1564759296729-771e78c26df7', 1000), author: '{{name}}' },
    { title: 'Zanzibar in 72 hours', excerpt: 'Spice tours, sunsets and the best street food.', content: 'Watch the travel vlog.', cover: photo('1507525428034-b723cf961d3e', 1000), author: '{{name}}' },
    { title: 'Trying every bunny chow in Durban', excerpt: 'The definitive ranking.', content: 'Who wins? Watch to find out.', cover: photo('1565895405140-6b9830a88c19', 1000), author: '{{name}}' },
  ],
});

export const CREATIVE_TEMPLATES = [pixelFoundry, fable, signalGrowth, lumen, frameStudio, canvasFolio, elevate, keynote, creatorHub];
