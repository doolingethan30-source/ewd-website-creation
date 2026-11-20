import { about, bento, blog, booking, collection, contact, cta, defineTemplate, faq, features, footer, gallery, header, hero, logos, marquee, nav, newsletter, page, pricing, quotes, stats, team, text, theme, photo } from '../dsl';

const appt = (name: string, duration: number, price: number, description: string, deposit = 0) => ({ name, description, kind: 'appointment' as const, duration, price, deposit, capacity: 2, staffIds: [], schedule: [], bufferMinutes: 15, active: true });

// ============ CONSTRUCTION & ARCHITECTURE ============
const PROJECT_FIELDS = [
  { key: 'title', label: 'Project', type: 'text' as const }, { key: 'image', label: 'Photo', type: 'image' as const },
  { key: 'type', label: 'Type', type: 'select' as const, options: ['Residential', 'Commercial', 'Cultural', 'Hospitality', 'Industrial'] },
  { key: 'year', label: 'Year', type: 'number' as const }, { key: 'location', label: 'Location', type: 'text' as const }, { key: 'description', label: 'Description', type: 'longtext' as const },
];
const proj = (title: string, type: string, year: number, location: string, image: string, description: string) => ({ title, type, year, location, image, description });

export const bedrock = defineTemplate({
  id: 'bedrock', name: 'Bedrock', tagline: 'Construction company', category: 'Construction & Architecture',
  description: 'A strong, industrial site for builders and contractors: services, project portfolio, safety credentials and a quote form.',
  industries: ['Construction', 'Building contractor', 'Civil works'], styles: ['Bold', 'Classic'], keywords: ['construction', 'builder', 'building', 'contractor', 'civil', 'renovations', 'commercial construction'],
  features: ['listings', 'forms'], defaultName: 'Bedrock Construction', featured: true, popularity: 81, addedAt: '2026-09-13',
  palette: ['#1B1F23', '#3D4852', '#A3ADB8', '#EEF0F2', '#F5A623'],
  theme: theme({ primary: '#1B1F23', accent: '#F5A623', background: '#FFFFFF', surface: '#F0F2F4', text: '#1B1F23', headingFont: 'Oswald', bodyFont: 'Work Sans', radius: 'none' }),
  globalStyles: { buttonStyle: 'sharp', headingScale: 1.15, customCss: '& .ewd-h1,& .ewd-h2,& .ewd-h3{text-transform:uppercase;letter-spacing:.01em} & .ewd-btn-primary{color:#1B1F23!important}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'dark', cta: ['Request a quote', '/quote'] }),
      hero({ layout: 'cover', eyebrow: 'CIDB Grade 7 · Est. 1996', title: 'Built right. Built to last.', sub: 'Commercial, industrial and residential construction delivered on time, on budget and safely.', primary: ['Request a quote', '/quote'], secondary: ['Our projects', '/projects'], image: photo('1541888946425-d81bb19240f5', 1600) }, { full: true }),
      stats([['28', 'Years building'], ['600+', 'Projects completed'], ['2.1M', 'Hours without LTI'], ['CIDB 7', 'Grading']], { variant: 'divided' }, { bg: 'accent' }),
      features({ variant: 'cards', eyebrow: 'Services', title: 'What we build', items: [['🏗', 'Commercial', 'Offices, retail centres and fit-outs.'], ['🏭', 'Industrial', 'Warehouses, factories and steel structures.'], ['🏠', 'Residential', 'Housing developments and custom homes.'], ['🛣', 'Civils', 'Roads, stormwater and bulk services.']] }),
      collection('projects', 'Recent projects', { layout: 'grid', enquiry: false }, { bg: 'muted' }),
      about({ variant: 'overlap', title: 'Safety is not negotiable', text: 'ISO 45001 certified with a dedicated SHE team on every site. Our people go home safely — every day.', image: photo('1587582423116-ec07293f0395', 1000), cta: ['About us', '/about'] }),
      logos(['Cornerstone Property', 'Daily Fresh', 'Coastline Logistics', 'Summit Estates', 'Highveld Energy'], 'Trusted by'),
      cta({ variant: 'split', title: 'Planning a build?', text: 'Send us your drawings for a detailed quote within 5 working days.', button: ['Request a quote', '/quote'] }, { bg: 'dark' }),
      footer({ tagline: 'Commercial, industrial & residential construction.', socials: ['LinkedIn', 'Facebook'] }),
    ]),
    page('Projects', '/projects', [nav({ variant: 'dark', cta: ['Request a quote', '/quote'] }), header('Projects', 'A selection of our work.', { layout: 'cover', image: photo('1535732759880-bbd5c7265e3f', 1000) }), collection('projects', 'All projects', { filter: 'type', filters: true, enquiry: false }), footer({ socials: ['LinkedIn'] })]),
    page('About', '/about', [nav({ variant: 'dark', cta: ['Request a quote', '/quote'] }), header('About Bedrock', 'Family-owned. Engineer-led.'), about({ variant: 'banner', title: 'Three decades of building our country', text: 'Founded by civil engineer Johan Erasmus in 1996, Bedrock has grown into a 350-person contractor known for quality, integrity and safety.', image: photo('1483366774565-c783b9f70e2c', 1000) }), team([['Johan Erasmus', 'Managing Director'], ['Thabiso Molefe', 'Operations Director'], ['Karen Lötter', 'SHE Manager'], ['Vusi Ndlovu', 'Senior Site Agent']], 'Leadership', { bg: 'muted' }), footer({ socials: ['LinkedIn'] })]),
    page('Quote', '/quote', [nav({ variant: 'dark' }), contact({ title: 'Request a quote', text: 'Tell us about your project. Attach drawings by replying to our confirmation email.', fields: [['Name', 'text', true], ['Company', 'text', false], ['Email', 'email', true], ['Phone', 'tel', true], ['Project type & location', 'text', true], ['Scope & timeline', 'textarea', true]], submit: 'Request quote', form: 'Quote request' }), footer({ socials: ['LinkedIn'] })]),
  ],
  navExclude: ['/quote'],
  business: { collections: [{ name: 'Projects', slug: 'projects', fields: PROJECT_FIELDS, items: [
    proj('Riverside Office Park', 'Commercial', 2025, 'Kimberley', photo('1611816055460-618287c870bd', 1000), '12,000 m² A-grade offices with basement parking.'),
    proj('Northern Cape Distribution Centre', 'Industrial', 2024, 'Upington', photo('1589939705384-5185137a7f0f', 1000), '28,000 m² warehouse with cold storage.'),
    proj('Hillview Estate — Phase 2', 'Residential', 2025, 'Bloemfontein', photo('1605276373954-0c4a0dac5b12', 1000), '64 freestanding homes.'),
    proj('Galeshewe Community Library', 'Cultural', 2023, 'Kimberley', photo('1543071293-d91175a68672', 1000), 'A light-filled public library and learning centre.'),
  ] }] },
});

export const linea = defineTemplate({
  id: 'linea', name: 'Línea', tagline: 'Architecture studio', category: 'Construction & Architecture',
  description: 'A precise, minimalist architecture portfolio with editorial project pages, studio philosophy and an awards list.',
  industries: ['Architect', 'Interior architecture', 'Urban design'], styles: ['Minimal', 'Editorial'], keywords: ['architect', 'architecture', 'architects', 'interior design', 'design studio', 'urban design', 'buildings'],
  features: ['listings', 'gallery', 'forms'], defaultName: 'Línea Architects', popularity: 72, addedAt: '2026-10-03',
  palette: ['#111111', '#5E5E5E', '#D4D0C8', '#F4F3F0', '#B0532C'],
  theme: theme({ primary: '#111111', accent: '#B0532C', background: '#F6F5F2', surface: '#EBE9E4', text: '#111111', headingFont: 'IBM Plex Sans', bodyFont: 'IBM Plex Sans', radius: 'none' }),
  globalStyles: { buttonStyle: 'outline', headingScale: 1.05, sectionSpacing: 1.25, customCss: '& .ewd-h1,& .ewd-h2{font-weight:400;letter-spacing:-.03em} & .ewd-eyebrow{font-family:"IBM Plex Mono",monospace;letter-spacing:.06em}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'minimal', cta: ['Contact', '/contact'] }),
      hero({ layout: 'minimal', eyebrow: '— Architecture & interiors', title: 'Buildings shaped by light, landscape and the people who use them.', primary: ['Selected projects', '/projects'] }, { align: 'left', pad: 'xl' }),
      { type: 'image', props: { src: photo('1567943183748-3a7542120c90', 1600), alt: '', caption: 'Karoo Retreat, 2025', width: 'full' }, style: { paddingY: 'none' } },
      collection('projects', 'Selected projects', { layout: 'grid', enquiry: false }),
      text('Studio', 'Línea is a twelve-person practice working across residential, cultural and hospitality projects. We believe good architecture is quiet, durable and specific to its place.', { width: 'narrow', pad: 'xl', bg: 'muted' }),
      features({ variant: 'list', title: 'Recognition', items: [['2025', 'SAIA Award of Merit', 'Karoo Retreat'], ['2024', 'World Architecture Festival — shortlist', 'Galeshewe Library'], ['2023', 'Corobrik Architectural Student of the Year — mentor', '']] }),
      footer({ variant: 'compact', socials: ['Instagram', 'LinkedIn'], bg: 'default' }),
    ]),
    page('Projects', '/projects', [nav({ variant: 'minimal', cta: ['Contact', '/contact'] }), header('Projects', '', { layout: 'minimal' }, { bg: 'default', align: 'left' }), collection('projects', 'All work', { filter: 'type', filters: true, enquiry: false }), footer({ variant: 'compact', socials: ['Instagram'], bg: 'default' })]),
    page('Studio', '/studio', [nav({ variant: 'minimal', cta: ['Contact', '/contact'] }), header('Studio', '', {}, { bg: 'default', align: 'left' }), about({ variant: 'banner', title: 'Process', text: 'Every project begins on site — walking, sketching, measuring the sun. From there we work closely with clients, engineers and craftspeople to build with honesty and care.', image: photo('1560419450-a53fe3b90211', 1000) }), team([['Ana Ferreira', 'Founding Director'], ['Thabo Nkosi', 'Director'], ['Lien Pham', 'Associate']], 'People', { bg: 'muted' }), footer({ variant: 'compact', socials: ['Instagram'], bg: 'default' })]),
    page('Contact', '/contact', [nav({ variant: 'minimal' }), contact({ title: 'New projects', text: 'We take on a limited number of commissions each year.', form: 'Commission enquiry' }), footer({ variant: 'compact', socials: ['Instagram'], bg: 'default' })]),
  ],
  business: { collections: [{ name: 'Projects', slug: 'projects', fields: PROJECT_FIELDS, items: [
    proj('Karoo Retreat', 'Residential', 2025, 'Prince Albert', photo('1523274158540-2aa98c15ec26', 1000), 'A rammed-earth house set low in the landscape.'),
    proj('Galeshewe Library', 'Cultural', 2024, 'Kimberley', photo('1554793000-245d3a3c2a51', 1000), 'A civic building with a shaded reading courtyard.'),
    proj('Fynbos Lodge', 'Hospitality', 2023, 'Overberg', photo('1628744448840-55bdb2497bd4', 1000), 'Twelve timber suites among the fynbos.'),
    proj('Salt River Studios', 'Commercial', 2022, 'Cape Town', photo('1512531123205-560f5974e686', 1000), 'Adaptive reuse of a 1930s warehouse.'),
  ] }] },
});

export const solidGround = defineTemplate({
  id: 'solid-ground', name: 'Solid Ground', tagline: 'Renovations & home services', category: 'Construction & Architecture',
  description: 'A friendly, trust-building site for renovators, plumbers and handymen: services, process, reviews, before/after gallery and quotes.',
  industries: ['Renovations', 'Handyman', 'Plumbing', 'Electrical'], styles: ['Warm', 'Bold'], keywords: ['renovation', 'renovations', 'handyman', 'plumber', 'electrician', 'home improvement', 'painting', 'kitchens', 'bathrooms'],
  features: ['gallery', 'forms'], defaultName: 'Solid Ground Renovations', popularity: 69, addedAt: '2026-10-19',
  palette: ['#22303C', '#2F6690', '#CFE3F2', '#F7F9FB', '#F26B38'],
  theme: theme({ primary: '#22303C', accent: '#F26B38', background: '#FFFFFF', surface: '#F2F6F9', text: '#22303C', headingFont: 'Rubik', bodyFont: 'Rubik', radius: 'md' }),
  globalStyles: { buttonStyle: 'solid', customCss: '& .ewd-h1,& .ewd-h2{font-weight:700}' },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Free quote', '/contact'] }),
      hero({ layout: 'split', eyebrow: 'Kitchens · Bathrooms · Extensions', title: 'Renovations done properly, the first time.', sub: 'Qualified, insured tradespeople with fixed quotes and a 5-year workmanship guarantee.', primary: ['Get a free quote', '/contact'], secondary: ['See our work', '/work'], image: photo('1628744448839-a475cc0e90c3', 1600), shape: 'framed' }),
      features({ variant: 'cards', title: 'Services', items: [['🛁', 'Bathrooms', 'Complete bathroom remodels in 10 days.'], ['🍳', 'Kitchens', 'Design, cabinetry and installation.'], ['🧱', 'Extensions', 'Plans, approvals and building.'], ['🔧', 'Plumbing & electrical', 'COC-certified repairs and upgrades.']] }),
      features({ variant: 'numbered', title: 'How it works', items: [['1', 'Free site visit', 'We measure, listen and advise.'], ['2', 'Fixed quote', 'Clear pricing, no surprises.'], ['3', 'Build', 'A dedicated project lead and daily updates.'], ['4', 'Handover', 'Clean site and a 5-year guarantee.']] }, { bg: 'muted' }),
      quotes([['Our bathroom was finished a day early and the site was spotless every evening.', 'Yolanda P.', 'Homeowner'], ['Fair price, great communication, beautiful kitchen.', 'Craig M.', 'Homeowner'], ['They found and fixed a leak three other companies missed.', 'Thembi K.', 'Homeowner']], { variant: 'cards' }),
      cta({ variant: 'boxed', title: 'Get your free, no-obligation quote', button: ['Book a site visit', '/contact'] }),
      footer({ variant: 'columns', tagline: 'Renovations & home services.', socials: ['Facebook', 'Instagram'] }),
    ]),
    page('Our work', '/work', [nav({ cta: ['Free quote', '/contact'] }), header('Our work', 'Before & after.'), gallery({ variant: 'grid', images: [[photo('1618221195710-dd6b41faaea6', 1000), 'Kitchen — after'], [photo('1627141234469-24711efb373c', 1000), 'Extension'], [photo('1618220179428-22790b461013', 1000), 'Bathroom — after'], [photo('1488972685288-c3fd157d7c7a', 1000), 'Patio'], [photo('1586023492125-27b2c045efd7', 1000), 'Open-plan living'], [photo('1628624747271-4df6ca1e1ba3', 1000), 'Facade refresh']] }), footer({ socials: ['Facebook'] })]),
    page('Contact', '/contact', [nav(), contact({ title: 'Book a free site visit', fields: [['Name', 'text', true], ['Phone', 'tel', true], ['Email', 'email', true], ['Suburb', 'text', true], ['What do you need done?', 'textarea', true]], submit: 'Request visit', form: 'Quote request' }), faq([['Are you insured?', 'Yes — full public liability and contract works insurance.'], ['Do you offer a guarantee?', '5 years on workmanship.']], 'FAQs', { bg: 'muted' }), footer({ socials: ['Facebook'] })]),
  ],
});

// ============ TECHNOLOGY & SAAS ============
export const orbit = defineTemplate({
  id: 'orbit', name: 'Orbit', tagline: 'SaaS product (dark)', category: 'Technology & SaaS',
  description: 'A polished dark SaaS site: product dashboard hero, logo wall, bento features, integrations, pricing and FAQ.',
  industries: ['SaaS', 'Software', 'Analytics', 'B2B'], styles: ['Tech', 'Dark', 'Bold'], keywords: ['saas', 'software', 'platform', 'analytics', 'dashboard', 'b2b', 'startup', 'app', 'ai'],
  features: ['pricing', 'blog', 'newsletter'], defaultName: 'Orbit', featured: true, popularity: 93, addedAt: '2026-09-01',
  palette: ['#05060A', '#141826', '#6E56CF', '#E9EAF2', '#3DD9C1'],
  theme: theme({ primary: '#05060A', accent: '#6E56CF', background: '#07080D', surface: '#10121B', text: '#EDEDF5', headingFont: 'Inter Tight', bodyFont: 'Inter', radius: 'lg' }),
  globalStyles: { buttonStyle: 'solid', customCss: '& .ewd-h1,& .ewd-h2{font-weight:600;letter-spacing:-.045em} & .ewd-h1{background:linear-gradient(180deg,#fff,#9b9bb5);-webkit-background-clip:text;color:transparent}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Start free', '/pricing'] }),
      hero({ layout: 'centered', eyebrow: 'New · AI insights are here', title: 'Know what’s working. Instantly.', sub: 'Orbit unifies your product, revenue and marketing data into one real-time dashboard — with AI that tells you what to do next.', primary: ['Start free trial', '/pricing'], secondary: ['Book a demo', '/contact'], image: 'art:dashboard:hero:1600x800' }),
      logos(['Tillr', 'Coinvale', 'Kova Retail', 'Zipline Rides', 'Peachtree Pay', 'Mailguard'], 'Powering 4,000+ teams', { bg: 'default' }),
      bento({ eyebrow: 'Platform', title: 'Everything in one view', items: [['Real-time dashboards', 'Live metrics from 120+ sources, no SQL needed.', 'art:dashboard:b1', 'large'], ['AI insights', 'Plain-English alerts when something changes.', 'art:mesh:b2', 'tall'], ['Goals & forecasts', 'Track targets and predict the quarter.', '', 'small'], ['Mobile app', 'Your KPIs in your pocket.', 'art:phone:b4', 'wide']] }),
      stats([['120+', 'Integrations'], ['99.99%', 'Uptime'], ['SOC 2', 'Type II'], ['3 min', 'Setup']], { variant: 'divided' }, { bg: 'muted' }),
      quotes([['We replaced four tools with Orbit and our weekly reporting went from a day to ten minutes.', 'Sarah Chen', 'VP Growth, Coinvale'], ['The AI insights caught a checkout bug before our engineers did.', 'Musa Khumalo', 'CTO, Zipline Rides'], ['Ridiculously easy to set up.', 'Lia van Wyk', 'Founder, Mailguard']], { variant: 'marquee' }),
      faq([['Is there a free trial?', 'Yes, 14 days on any plan. No card required.'], ['Is my data secure?', 'Orbit is SOC 2 Type II certified and data is encrypted at rest and in transit.'], ['Can I cancel anytime?', 'Yes, plans are monthly or annual and you can cancel any time.']]),
      cta({ variant: 'boxed', title: 'Start seeing clearly.', text: 'Free for 14 days. Set up in 3 minutes.', button: ['Start free trial', '/pricing'] }),
      footer({ variant: 'columns', tagline: 'Real-time analytics with AI insights.', socials: ['X', 'LinkedIn', 'GitHub'], bg: 'default' }),
    ]),
    page('Pricing', '/pricing', [nav({ variant: 'floating', cta: ['Start free', '/pricing'] }), header('Simple pricing', 'Start free. Scale when you’re ready.', {}, { bg: 'default' }), pricing({ plans: [{ name: 'Starter', price: 'R0', period: '/month', features: ['3 dashboards', '5 integrations', '7-day history'], cta: ['Start free', '/contact'] }, { name: 'Growth', price: 'R1,490', period: '/month', features: ['Unlimited dashboards', 'All integrations', 'AI insights', '2-year history'], featured: true, cta: ['Start trial', '/contact'] }, { name: 'Enterprise', price: 'Custom', features: ['SSO & SCIM', 'Dedicated CSM', 'Custom SLAs', 'On-prem connectors'], cta: ['Talk to sales', '/contact'] }] }), footer({ socials: ['X', 'LinkedIn'], bg: 'default' })]),
    page('Blog', '/blog', [nav({ variant: 'floating', cta: ['Start free', '/pricing'] }), header('Blog', 'Product updates and data stories.', {}, { bg: 'default' }), blog('Latest', 9), newsletter('Product updates', 'Monthly changelog and data tips.', 'Subscribe', { bg: 'muted' }), footer({ socials: ['X'], bg: 'default' })]),
    page('Contact', '/contact', [nav({ variant: 'floating' }), contact({ title: 'Book a demo', fields: [['Name', 'text', true], ['Work email', 'email', true], ['Company', 'text', true], ['Team size', 'text', false], ['What would you like to see?', 'textarea', false]], submit: 'Book demo', form: 'Demo request' }), footer({ socials: ['X'], bg: 'default' })]),
  ],
  posts: [
    { title: 'Introducing AI insights', excerpt: 'Your dashboards can now talk back.', content: 'Today we’re launching AI insights for all Growth plans.', cover: 'art:mesh:p1', author: 'Orbit team', category: 'Product' },
    { title: 'The 5 metrics every SaaS should track', excerpt: 'Beyond MRR.', content: 'Net revenue retention, payback, activation, expansion and churn.', cover: 'art:dashboard:p2', author: 'Orbit team', category: 'Guides' },
    { title: 'How Coinvale cut reporting time by 90%', excerpt: 'Customer story.', content: 'A look at how the Coinvale growth team uses Orbit.', cover: 'art:phone:p3', author: 'Orbit team', category: 'Customers' },
  ],
});

export const taskly = defineTemplate({
  id: 'taskly', name: 'Taskly', tagline: 'Mobile app landing page', category: 'Technology & SaaS',
  description: 'A bright, friendly app site with phone mockup hero, feature highlights, reviews marquee, pricing and download CTAs.',
  industries: ['Mobile app', 'Consumer app', 'Productivity'], styles: ['Playful', 'Minimal'], keywords: ['app', 'mobile app', 'ios', 'android', 'download', 'productivity', 'to-do', 'startup'],
  features: ['pricing', 'newsletter'], defaultName: 'Taskly', popularity: 78, addedAt: '2026-10-09',
  palette: ['#1E1B4B', '#6366F1', '#C7D2FE', '#F5F7FF', '#FB923C'],
  theme: theme({ primary: '#1E1B4B', accent: '#6366F1', background: '#FFFFFF', surface: '#F4F5FF', text: '#1E1B4B', headingFont: 'Plus Jakarta Sans', bodyFont: 'Plus Jakarta Sans', radius: 'full' }),
  globalStyles: { buttonStyle: 'pill', customCss: '& .ewd-h1,& .ewd-h2{font-weight:800;letter-spacing:-.04em}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Download', '/pricing'] }),
      hero({ layout: 'split', eyebrow: '★★★★★ 4.9 on the App Store', title: 'Your day, beautifully organised.', sub: 'Tasks, habits and calendar in one calm app. Plan in seconds, focus for hours.', primary: ['Download free', '/pricing'], secondary: ['See features', '#features'], image: 'art:phone:hero', shape: 'blob' }),
      features({ variant: 'cards', title: 'Less juggling, more doing', items: [['✅', 'Smart lists', 'Taskly sorts by what matters today.'], ['📅', 'Calendar sync', 'Google, Outlook and Apple calendars.'], ['🔁', 'Habits', 'Build streaks that stick.'], ['🤝', 'Shared spaces', 'Plan with family or your team.']] }),
      about({ variant: 'overlap', title: 'Focus mode', text: 'Block distractions, start a timer and watch your tasks melt away. Taskly learns when you work best and suggests your perfect schedule.', image: 'art:phone:focus' }, { bg: 'muted' }),
      quotes([['The only productivity app I’ve stuck with for more than a week.', 'Jess', 'App Store review'], ['Clean, fast and actually fun to use.', 'Sizwe', 'Brightline Play review'], ['My whole family uses it for chores now.', 'Amina', 'App Store review']], { variant: 'marquee' }),
      cta({ variant: 'boxed', title: 'Get Taskly free', text: 'Available on iOS, Android and web.', button: ['Download now', '/pricing'] }),
      footer({ variant: 'compact', socials: ['X', 'Instagram', 'TikTok'] }),
    ]),
    page('Pricing', '/pricing', [nav({ variant: 'floating' }), header('Free forever. Pro when you need it.'), pricing({ plans: [{ name: 'Free', price: 'R0', features: ['Unlimited tasks', 'Calendar sync', '3 habits'], cta: ['Download', '/contact'] }, { name: 'Pro', price: 'R59', period: '/month', features: ['Unlimited habits', 'Focus mode', 'AI scheduling', 'Themes'], featured: true, cta: ['Try Pro free', '/contact'] }, { name: 'Family', price: 'R99', period: '/month', features: ['Up to 6 people', 'Shared lists', 'Chore rewards'], cta: ['Try Family', '/contact'] }] }), faq([['Is my data private?', 'Yes. We never sell your data.'], ['Can I use it offline?', 'Yes, Taskly works fully offline and syncs later.']], 'FAQ', { bg: 'muted' }), footer({ variant: 'compact', socials: ['X'] })]),
    page('Support', '/contact', [nav({ variant: 'floating' }), contact({ title: 'Support', form: 'Support' }), footer({ variant: 'compact', socials: ['X'] })]),
  ],
});

export const cipher = defineTemplate({
  id: 'cipher', name: 'Cipher', tagline: 'Cybersecurity & IT services', category: 'Technology & SaaS',
  description: 'A sharp, dark security company site with threat stats, managed services, compliance badges and an incident hotline.',
  industries: ['Cybersecurity', 'IT services', 'Managed services'], styles: ['Dark', 'Tech'], keywords: ['cybersecurity', 'security', 'it services', 'managed it', 'msp', 'it support', 'cloud', 'popia', 'compliance'],
  features: ['forms', 'blog'], defaultName: 'Cipher Security', premium: true, popularity: 64, addedAt: '2026-11-01',
  palette: ['#020806', '#0C1F17', '#1AFF8C', '#0A1410', '#29B6F6'],
  theme: theme({ primary: '#020806', accent: '#16E07D', background: '#030A07', surface: '#0B1712', text: '#E3F5EC', headingFont: 'Space Grotesk', bodyFont: 'IBM Plex Sans', radius: 'sm' }),
  globalStyles: { buttonStyle: 'solid', customCss: '& .ewd-btn-primary{color:#030A07!important} & .ewd-eyebrow{font-family:"JetBrains Mono",monospace}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'dark', cta: ['Incident? Call now', '/contact'] }),
      hero({ layout: 'wave', eyebrow: '> 24/7 security operations centre', title: 'Stop threats before they become headlines.', sub: 'Managed detection & response, penetration testing and POPIA compliance for South African businesses.', primary: ['Get a security assessment', '/contact'], secondary: ['Services', '/services'] }, { full: true }),
      stats([['< 15 min', 'Mean time to respond'], ['2.3M', 'Threats blocked monthly'], ['ISO 27001', 'Certified'], ['24/7/365', 'SOC']], { variant: 'divided' }, { bg: 'muted' }),
      features({ variant: 'cards', title: 'Services', items: [['🛡', 'Managed detection & response', 'Round-the-clock monitoring and containment.'], ['🔍', 'Penetration testing', 'Find vulnerabilities before attackers do.'], ['☁', 'Cloud security', 'Azure, AWS and M365 hardening.'], ['📜', 'POPIA & compliance', 'Gap assessments and policies.']] }),
      quotes([['Cipher contained a ransomware attempt within minutes. They saved our business.', 'IT Director', 'Logistics group'], ['Professional, thorough and always available.', 'CFO', 'Financial services firm']], { variant: 'cards', avatars: false }, { bg: 'muted' }),
      blog('Threat intelligence', 3),
      cta({ variant: 'split', title: 'Under attack right now?', text: 'Our incident response team is on call 24/7.', button: ['Contact the SOC', '/contact'] }, { bg: 'accent' }),
      footer({ tagline: 'Cybersecurity & managed IT.', socials: ['LinkedIn'], bg: 'default' }),
    ]),
    page('Services', '/services', [nav({ variant: 'dark', cta: ['Incident? Call now', '/contact'] }), header('Services', '', { layout: 'minimal' }, { bg: 'default' }), features({ variant: 'list', items: [['01', 'Security assessment', 'A two-week review of your people, processes and technology.'], ['02', 'MDR', 'EDR deployment and 24/7 monitoring.'], ['03', 'Awareness training', 'Phishing simulations and staff training.'], ['04', 'vCISO', 'Fractional security leadership.']] }), footer({ socials: ['LinkedIn'], bg: 'default' })]),
    page('Insights', '/blog', [nav({ variant: 'dark', cta: ['Incident? Call now', '/contact'] }), header('Threat intelligence', '', {}, { bg: 'default' }), blog('Latest', 9), footer({ socials: ['LinkedIn'], bg: 'default' })]),
    page('Contact', '/contact', [nav({ variant: 'dark' }), contact({ title: 'Talk to a security specialist', text: 'Incident hotline: {{phone}} (24/7)', fields: [['Name', 'text', true], ['Company', 'text', true], ['Email', 'email', true], ['Phone', 'tel', true], ['How can we help?', 'textarea', true]], form: 'Security enquiry' }), footer({ socials: ['LinkedIn'], bg: 'default' })]),
  ],
  posts: [
    { title: 'Phishing trends targeting SA businesses', excerpt: 'What our SOC saw this quarter.', content: 'Invoice fraud and fake SARS notices dominate.', cover: 'art:mesh:t1', author: 'Cipher SOC' },
    { title: 'POPIA: the 5 controls auditors check first', excerpt: 'A practical checklist.', content: 'Access control, encryption, incident response, retention and training.', cover: 'art:dashboard:t2', author: 'Cipher GRC' },
    { title: 'Securing Microsoft 365 in an afternoon', excerpt: 'Quick wins.', content: 'MFA, conditional access and mailbox auditing.', cover: 'art:phone:t3', author: 'Cipher Cloud' },
  ],
});

// ============ AUTOMOTIVE ============
const VEHICLE_FIELDS = [
  { key: 'title', label: 'Vehicle', type: 'text' as const }, { key: 'image', label: 'Photo', type: 'image' as const }, { key: 'price', label: 'Price', type: 'number' as const },
  { key: 'type', label: 'Body type', type: 'select' as const, options: ['SUV', 'Sedan', 'Hatchback', 'Bakkie', 'Coupé'] }, { key: 'year', label: 'Year', type: 'number' as const },
  { key: 'mileage', label: 'Mileage (km)', type: 'number' as const }, { key: 'fuel', label: 'Fuel', type: 'select' as const, options: ['Petrol', 'Diesel', 'Hybrid', 'Electric'] }, { key: 'description', label: 'Description', type: 'longtext' as const },
];
const car = (title: string, type: string, price: number, year: number, mileage: number, fuel: string, image: string, description: string) => ({ title, type, price, year, mileage, fuel, image, description });

export const apex = defineTemplate({
  id: 'apex-motors', name: 'Apex Motors', tagline: 'Car dealership with stock list', category: 'Automotive',
  description: 'A sleek dealership site with searchable vehicle stock, finance info, trade-in form and service booking.',
  industries: ['Car dealership', 'Pre-owned vehicles'], styles: ['Bold', 'Dark', 'Luxury'], keywords: ['car dealership', 'dealer', 'cars for sale', 'pre-owned', 'used cars', 'vehicles', 'motors', 'auto'],
  features: ['listings', 'bookings', 'forms'], defaultName: 'Apex Motors', featured: true, popularity: 82, addedAt: '2026-09-21',
  palette: ['#0B0C0F', '#1E2128', '#8B95A5', '#E9EBEF', '#E10600'],
  theme: theme({ primary: '#0B0C0F', accent: '#E10600', background: '#FFFFFF', surface: '#F1F2F4', text: '#0B0C0F', headingFont: 'Archivo', bodyFont: 'Archivo', radius: 'sm' }),
  globalStyles: { buttonStyle: 'sharp', customCss: '& .ewd-h1,& .ewd-h2{font-weight:800;text-transform:uppercase;letter-spacing:-.02em;font-style:italic}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'dark', cta: ['View stock', '/stock'] }),
      hero({ layout: 'cover', eyebrow: 'Quality pre-owned · Finance available', title: 'Drive away happy.', sub: 'Over 200 inspected vehicles, finance approval in 30 minutes and a 12-month warranty on every car.', primary: ['Browse stock', '/stock'], secondary: ['Value my trade-in', '/trade-in'], image: photo('1656685299734-52a0bb4425aa', 1600) }, { full: true }),
      collection('vehicles', 'Featured vehicles', { layout: 'grid', enquiry: true }),
      features({ variant: 'cards', title: 'The Apex promise', items: [['✔', '150-point inspection', 'Every vehicle checked by qualified technicians.'], ['🛡', '12-month warranty', 'Peace of mind included.'], ['💳', 'Finance in 30 minutes', 'We work with all major banks.'], ['🔁', '7-day exchange', 'Not happy? Swap it.']] }, { bg: 'muted' }),
      stats([['200+', 'Cars in stock'], ['4.8★', 'Google rating'], ['15,000', 'Happy customers'], ['30 min', 'Finance approval']], { variant: 'divided' }, { bg: 'dark' }),
      cta({ variant: 'image', title: 'Book your vehicle service', text: 'All makes. Same-day collection.', button: ['Book a service', '/service'], image: photo('1643142314913-0cf633d9bbb5', 1600) }),
      footer({ tagline: 'Quality pre-owned vehicles.', socials: ['Facebook', 'Instagram', 'YouTube'] }),
    ]),
    page('Stock', '/stock', [nav({ variant: 'dark', cta: ['View stock', '/stock'] }), header('Vehicles in stock', 'Filter by body type. Prices include VAT.'), collection('vehicles', 'All vehicles', { filter: 'type', filters: true, enquiry: true }), footer({ socials: ['Facebook'] })]),
    page('Trade-in', '/trade-in', [nav({ variant: 'dark', cta: ['View stock', '/stock'] }), contact({ title: 'Value my trade-in', text: 'Get an offer on your current vehicle within 2 hours.', fields: [['Name', 'text', true], ['Phone', 'tel', true], ['Email', 'email', true], ['Make, model & year', 'text', true], ['Mileage & condition', 'textarea', true]], submit: 'Get my offer', form: 'Trade-in' }), footer({ socials: ['Facebook'] })]),
    page('Service', '/service', [nav({ variant: 'dark', cta: ['View stock', '/stock'] }), header('Book a service'), booking('Service booking', 'appointment', 'Choose a service and drop-off time.'), footer({ socials: ['Facebook'] })]),
    page('Contact', '/contact', [nav({ variant: 'dark' }), contact({ title: 'Visit the showroom', text: 'Mon–Fri 08:00–17:30 · Sat 08:30–13:00' }), footer({ socials: ['Facebook'] })]),
  ],
  business: {
    services: [appt('Minor service', 120, 1950, 'Oil, filters and safety check.'), appt('Major service', 240, 4200, 'Full manufacturer service.', 500), appt('Diagnostics', 60, 650, 'Computer diagnostics and report.')],
    collections: [{ name: 'Vehicles', slug: 'vehicles', fields: VEHICLE_FIELDS, items: [
      car('2023 Toyota Fortuner 2.8 GD-6', 'SUV', 689900, 2023, 28000, 'Diesel', photo('1653565217811-85b41bcd1edb', 1000), 'One owner, full service history.'),
      car('2022 VW Polo 1.0 TSI Life', 'Hatchback', 289900, 2022, 41000, 'Petrol', photo('1652453456448-d2bba6580587', 1000), 'Low mileage, balance of warranty.'),
      car('2021 BMW 320i M Sport', 'Sedan', 529900, 2021, 52000, 'Petrol', photo('1632081831947-24ffdea2cd04', 1000), 'Sunroof, M Sport package.'),
      car('2023 Ford Ranger 2.0 Wildtrak', 'Bakkie', 749900, 2023, 19000, 'Diesel', photo('1600191763437-4262cefe23ab', 1000), 'Tow bar, canopy.'),
      car('2024 BYD Atto 3', 'SUV', 719900, 2024, 6000, 'Electric', photo('1620591310117-2a7946e5dc29', 1000), '420 km range, as new.'),
      car('2020 Mercedes-AMG C43 Coupé', 'Coupé', 849900, 2020, 48000, 'Petrol', photo('1620591310080-8814036ba471', 1000), 'Burmester sound, panoramic roof.'),
    ] }],
  },
});

export const torque = defineTemplate({
  id: 'torque-auto', name: 'Torque', tagline: 'Mechanic & auto repair workshop', category: 'Automotive',
  description: 'A no-nonsense workshop site with services and prices, online service booking, reviews and a breakdown hotline.',
  industries: ['Mechanic', 'Auto repair', 'Workshop', 'Tyres'], styles: ['Bold', 'Warm'], keywords: ['mechanic', 'auto repair', 'workshop', 'car service', 'tyres', 'panel beater', 'garage', 'brakes'],
  features: ['bookings', 'pricing'], defaultName: 'Torque Auto Service', popularity: 68, addedAt: '2026-10-15',
  palette: ['#1A1A1A', '#2D3E50', '#C9D6DF', '#F4F6F8', '#FF6B00'],
  theme: theme({ primary: '#1A1A1A', accent: '#FF6B00', background: '#FFFFFF', surface: '#F3F4F6', text: '#1A1A1A', headingFont: 'Barlow Condensed', bodyFont: 'Barlow Condensed', radius: 'sm' }),
  globalStyles: { buttonStyle: 'solid', headingScale: 1.2, customCss: '& .ewd-h1,& .ewd-h2,& .ewd-h3{text-transform:uppercase;font-weight:700} & .ewd-site{font-size:18px}' },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Book a service', '/book'] }),
      hero({ layout: 'split', eyebrow: 'All makes & models · RMI approved', title: 'Honest repairs. Fair prices. No surprises.', sub: 'Services, brakes, clutches, diagnostics and tyres — with a written quote before we touch your car.', primary: ['Book online', '/book'], secondary: ['Prices', '/prices'], image: photo('1643142314017-126b776f066a', 1600) }),
      marquee(['Free safety check', 'Courtesy shuttle', '12-month parts warranty', 'Open Saturdays'], { sep: '⚙', speed: 26 }, { bg: 'accent' }),
      features({ variant: 'cards', title: 'What we fix', items: [['🛠', 'Services', 'Minor and major services that keep your warranty.'], ['🛑', 'Brakes & clutches', 'Pads, discs, clutch kits.'], ['💻', 'Diagnostics', 'Dealer-level computer diagnostics.'], ['🛞', 'Tyres & alignment', 'All brands, best prices.']] }),
      quotes([['Quoted R2,000 less than the dealer and done the same day.', 'Ruan P.', 'Customer'], ['Finally, a mechanic I trust.', 'Nomvula K.', 'Customer']], { variant: 'cards' }, { bg: 'muted' }),
      cta({ variant: 'split', title: 'Broken down?', text: 'Call our 24-hour towing line: {{phone}}', button: ['Contact us', '/contact'] }, { bg: 'dark' }),
      footer({ variant: 'columns', tagline: 'Independent auto repairs.', socials: ['Facebook'] }),
    ]),
    page('Prices', '/prices', [nav({ cta: ['Book a service', '/book'] }), header('Service prices', 'Small cars. Prices include VAT, parts and labour.'), pricing({ plans: [{ name: 'Minor service', price: 'R1,650', features: ['Oil & filter', '30-point check', 'Fluids top-up'], cta: ['Book', '/book'] }, { name: 'Major service', price: 'R3,450', features: ['Everything in minor', 'Plugs & air filter', 'Brake check', 'Diagnostics'], featured: true, cta: ['Book', '/book'] }, { name: 'Brake pads (front)', price: 'R1,250', features: ['Quality pads', 'Disc inspection', 'Road test'], cta: ['Book', '/book'] }] }), footer({ socials: ['Facebook'] })]),
    page('Book', '/book', [nav(), booking('Book your car in', 'appointment', 'Drop off from 07:30 — we’ll call with a quote before starting.'), footer({ socials: ['Facebook'] })]),
    page('Contact', '/contact', [nav({ cta: ['Book a service', '/book'] }), contact({ title: 'Contact the workshop', text: 'Mon–Fri 07:30–17:00 · Sat 08:00–12:00', form: 'Workshop enquiry' }), footer({ socials: ['Facebook'] })]),
  ],
  navExclude: ['/book'],
  business: { services: [appt('Minor service', 120, 1650, 'Oil, filter and checks.'), appt('Major service', 240, 3450, 'Comprehensive service.'), appt('Diagnostics', 60, 550, 'Computer diagnostics.'), appt('Brake check', 30, 0, 'Free brake inspection.')] },
});

export const shine = defineTemplate({
  id: 'shine-detailing', name: 'Shine', tagline: 'Car detailing & valet', category: 'Automotive',
  description: 'A glossy, premium detailing site with packages, ceramic coating info, before/after gallery and online booking.',
  industries: ['Car detailing', 'Car wash', 'Ceramic coating', 'Wrapping'], styles: ['Luxury', 'Dark'], keywords: ['car detailing', 'detailing', 'car wash', 'valet', 'ceramic coating', 'ppf', 'paint correction', 'wrap'],
  features: ['bookings', 'pricing', 'gallery'], defaultName: 'Shine Detailing Co.', premium: true, popularity: 65, addedAt: '2026-11-05',
  palette: ['#08090B', '#1A1D22', '#4A6FA5', '#121418', '#7FE7FF'],
  theme: theme({ primary: '#08090B', accent: '#4FD1FF', background: '#0A0B0E', surface: '#14161B', text: '#EEF2F6', headingFont: 'Sora', bodyFont: 'Inter', radius: 'md' }),
  globalStyles: { buttonStyle: 'pill', customCss: '& .ewd-btn-primary{color:#08090B!important} & .ewd-h1{font-weight:700;letter-spacing:-.04em}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Book now', '/book'] }),
      hero({ layout: 'framed', eyebrow: 'Paint correction · Ceramic · PPF', title: 'Showroom shine. Every time.', sub: 'Obsessive detailing for people who love their cars. Mobile service or at our studio.', primary: ['Book a detail', '/book'], secondary: ['Packages', '/packages'], image: photo('1620591309146-f5b0dc646b28', 1600) }, { full: true, pad: 'md' }),
      bento({ items: [['Ceramic coating', '5-year hydrophobic protection.', photo('1707002752319-2eca7b2f3551', 1000), 'large'], ['Paint correction', 'Swirls and scratches, gone.', 'art:mesh:b2', 'tall'], ['Interior deep clean', 'Leather, fabric and odour.', '', 'small'], ['PPF', 'Invisible stone-chip armour.', '', 'small']] }),
      gallery({ variant: 'carousel', title: 'Recent work', images: [[photo('1656685299543-251a83a0411d', 1000), 'Porsche 911 — ceramic'], [photo('1591415969410-e9443b9a28c2', 1000), 'Golf R — correction'], [photo('1622481179813-ed558d70bc2a', 1000), 'Range Rover — PPF'], [photo('1656685299734-52a0bb4425aa', 1000), 'BMW M3 — full detail']] }, { bg: 'muted' }),
      quotes([['My 8-year-old car looks newer than when I bought it.', 'Dylan F.', 'Client'], ['Meticulous. Worth every cent.', 'Priya N.', 'Client']], { variant: 'spotlight' }),
      footer({ variant: 'compact', socials: ['Instagram', 'TikTok'], bg: 'default' }),
    ]),
    page('Packages', '/packages', [nav({ variant: 'floating', cta: ['Book now', '/book'] }), header('Packages', 'Prices for sedans. SUVs +20%.', {}, { bg: 'default' }), pricing({ plans: [{ name: 'Maintenance wash', price: 'R450', features: ['Snow foam & hand wash', 'Wheels & tyres', 'Interior vacuum'], cta: ['Book', '/book'] }, { name: 'Full detail', price: 'R1,650', features: ['Clay & decontamination', 'Machine polish', 'Interior deep clean', 'Sealant'], featured: true, cta: ['Book', '/book'] }, { name: 'Ceramic coating', price: 'From R6,500', features: ['Paint correction', '5-year ceramic', 'Wheels & glass coated'], cta: ['Book', '/book'] }] }), footer({ variant: 'compact', socials: ['Instagram'], bg: 'default' })]),
    page('Book', '/book', [nav({ variant: 'floating' }), booking('Book your detail', 'appointment'), footer({ variant: 'compact', socials: ['Instagram'], bg: 'default' })]),
  ],
  navExclude: ['/book'],
  business: { services: [appt('Maintenance wash', 90, 450, 'Hand wash and interior vacuum.'), appt('Full detail', 300, 1650, 'Polish, deep clean and sealant.', 400), appt('Ceramic coating', 480, 6500, 'Correction + 5-year ceramic.', 2000)] },
});

export const INDUSTRY_TEMPLATES = [bedrock, linea, solidGround, orbit, taskly, cipher, apex, torque, shine];
