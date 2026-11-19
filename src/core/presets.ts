import type { SiteTheme } from './types';
import type { ArtKind } from './images';

export interface Preset {
  id: string;
  name: string;
  category: string;
  keywords: string[];
  defaultName: string;
  theme: SiteTheme;
  palette: 'warm' | 'ocean' | 'forest' | 'dusk' | 'sand' | 'mono';
  heroArt: ArtKind;
  heroLayout: 'split' | 'centered' | 'cover';
  eyebrow: string;
  heroTitle: (name: string, loc: string) => string;
  heroSub: (name: string, loc: string) => string;
  primaryCta: string;
  servicesTitle: string;
  services: [string, string, string][];
  aboutTitle: string;
  aboutText: (name: string, loc: string) => string;
  stats: [string, string][];
  faqs: [string, string][];
  ctaTitle: string;
  ctaText: string;
  extraPages: ('blog' | 'shop' | 'gallery' | 'pricing')[];
  pricing?: { name: string; price: string; period: string; features: string; featured?: boolean }[];
  products?: { name: string; price: number; description: string }[];
}

const T = (t: Partial<SiteTheme>): SiteTheme => ({
  primary: '#1E3A5F', accent: '#F7882F', background: '#FFFFFF', surface: '#F5F2EC', text: '#16202C',
  headingFont: 'Fraunces', bodyFont: 'Inter Tight', radius: 'md', ...t,
});

const at = (loc: string) => (loc ? ` in ${loc}` : '');

export const PRESETS: Preset[] = [
  {
    id: 'restaurant', name: 'Bistro', category: 'Restaurant & Café', keywords: ['restaurant', 'cafe', 'café', 'coffee', 'bistro', 'food', 'bakery', 'eatery', 'diner', 'kitchen', 'pizza', 'bar'],
    defaultName: 'Ember & Oak', theme: T({ primary: '#3B2A20', accent: '#D9822B', surface: '#F6EFE6', headingFont: 'Fraunces', radius: 'sm' }), palette: 'warm', heroArt: 'food', heroLayout: 'split',
    eyebrow: 'Seasonal kitchen', heroTitle: (n, l) => `Honest food, made slowly${at(l)}`, heroSub: (n) => `${n} serves seasonal plates, wood-fired favourites and coffee worth crossing town for.`,
    primaryCta: 'Book a table', servicesTitle: 'On the menu', services: [['☕', 'Breakfast & coffee', 'Freshly roasted beans and all-day breakfasts from 7am.'], ['🔥', 'Wood-fired mains', 'Slow-cooked meats, seasonal vegetables and house breads.'], ['🍰', 'Desserts', 'Baked in-house every morning by our pastry team.']],
    aboutTitle: 'A neighbourhood table', aboutText: (n, l) => `${n} started as a small kitchen with a big idea: cook with what is local and serve it with warmth. Today we are proud to be a gathering place${at(l)} for families, friends and first dates.`,
    stats: [['2015', 'Opened our doors'], ['40+', 'Local suppliers'], ['4.8★', 'Guest rating'], ['7 days', 'Open weekly']],
    faqs: [['Do you take bookings?', 'Yes — book online or call us. Walk-ins are always welcome.'], ['Do you cater for dietary needs?', 'We have vegetarian, vegan and gluten-free options every day.'], ['Do you host events?', 'Our private room seats up to 30 guests. Get in touch for menus.']],
    ctaTitle: 'Hungry yet?', ctaText: 'Reserve your table today — we’ll keep the coffee warm.', extraPages: ['gallery'],
  },
  {
    id: 'guesthouse', name: 'Haven Stay', category: 'Guesthouse & Hotel', keywords: ['guesthouse', 'guest house', 'hotel', 'lodge', 'b&b', 'bnb', 'accommodation', 'stay', 'resort', 'airbnb', 'cottage'],
    defaultName: 'The Carrington', theme: T({ primary: '#23384A', accent: '#C8935A', surface: '#F4EFE8', headingFont: 'Fraunces', radius: 'sm' }), palette: 'sand', heroArt: 'interior', heroLayout: 'cover',
    eyebrow: 'Boutique accommodation', heroTitle: (n, l) => `Your quiet place to stay${at(l)}`, heroSub: (n) => `${n} offers comfortable rooms, generous breakfasts and the kind of welcome that makes you want to come back.`,
    primaryCta: 'Check availability', servicesTitle: 'Rooms & amenities', services: [['🛏', 'Luxury rooms', 'Crisp linen, air-conditioning and en-suite bathrooms.'], ['🍳', 'Breakfast included', 'Full farm-style breakfast served daily.'], ['🅿', 'Secure parking', 'Off-street parking with 24-hour security.'], ['📶', 'Fast Wi-Fi', 'Uncapped fibre throughout the property.']],
    aboutTitle: 'Hospitality, the old-fashioned way', aboutText: (n, l) => `Family-run since day one, ${n} combines classic character with modern comfort. Whether you are travelling for business or leisure${at(l)}, we take care of the details.`,
    stats: [['12', 'Rooms'], ['9.4', 'Guest score'], ['5 min', 'From the city centre'], ['24/7', 'Reception']],
    faqs: [['What time is check-in?', 'Check-in is from 14:00 and check-out by 10:00.'], ['Is breakfast included?', 'Yes, breakfast is included in all room rates.'], ['Do you allow pets?', 'Selected rooms are pet-friendly — please ask when booking.']],
    ctaTitle: 'Plan your stay', ctaText: 'Send us your dates and we’ll confirm availability within the hour.', extraPages: ['gallery', 'pricing'],
    pricing: [{ name: 'Standard Room', price: 'R950', period: '/night', features: 'Queen bed\nBreakfast included\nEn-suite shower' }, { name: 'Deluxe Room', price: 'R1,350', period: '/night', features: 'King bed\nBreakfast included\nGarden view\nBath & shower', featured: true }, { name: 'Family Suite', price: 'R1,900', period: '/night', features: 'Sleeps 4\nBreakfast included\nKitchenette' }],
  },
  {
    id: 'church', name: 'Gather', category: 'Church & Ministry', keywords: ['church', 'ministry', 'worship', 'faith', 'christian', 'youth', 'congregation', 'gospel', 'pastor'],
    defaultName: 'Grace Community Church', theme: T({ primary: '#1E3A5F', accent: '#F7882F', surface: '#F5F2EC', headingFont: 'Fraunces', radius: 'md' }), palette: 'ocean', heroArt: 'scene', heroLayout: 'centered',
    eyebrow: 'Sundays at 09:00', heroTitle: (n, l) => `A place to belong${at(l)}`, heroSub: (n) => `${n} is a family of people learning to follow Jesus together. Come as you are — there’s a seat saved for you.`,
    primaryCta: 'Plan your visit', servicesTitle: 'Get connected', services: [['⛪', 'Sunday services', 'Worship, teaching and community every Sunday morning.'], ['🔥', 'Youth', 'A Friday night home for high-schoolers and young adults.'], ['🤝', 'Small groups', 'Midweek groups meeting in homes across the city.'], ['🎧', 'Podcast & livestream', 'Catch up on messages anytime, anywhere.']],
    aboutTitle: 'Our story', aboutText: (n, l) => `${n} began with a handful of families praying for their city${at(l)}. Today we gather to worship, serve our neighbours and grow in faith together.`,
    stats: [['3', 'Services weekly'], ['20+', 'Small groups'], ['400', 'Families'], ['1', 'Big family']],
    faqs: [['What should I wear?', 'Whatever you’re comfortable in. You’ll see everything from jeans to suits.'], ['Is there something for my kids?', 'Yes! Our kids ministry runs during every Sunday service.'], ['Can I watch online?', 'We livestream every Sunday on our YouTube channel.']],
    ctaTitle: 'We’d love to meet you', ctaText: 'Let us know you’re coming and we’ll save you a seat and coffee.', extraPages: ['blog'],
  },
  {
    id: 'agency', name: 'Studio', category: 'Agency & Portfolio', keywords: ['agency', 'studio', 'design', 'portfolio', 'creative', 'marketing', 'branding', 'freelance', 'developer', 'web design', 'digital'],
    defaultName: 'Northbound Studio', theme: T({ primary: '#111827', accent: '#F7882F', surface: '#F3F1EE', headingFont: 'Fraunces', bodyFont: 'Inter Tight', radius: 'lg' }), palette: 'mono', heroArt: 'abstract', heroLayout: 'split',
    eyebrow: 'Design & digital studio', heroTitle: () => 'We build brands people remember', heroSub: (n, l) => `${n} is an independent studio${at(l)} crafting identities, websites and campaigns for ambitious businesses.`,
    primaryCta: 'Start a project', servicesTitle: 'Services', services: [['◐', 'Brand identity', 'Strategy, naming, logos and visual systems.'], ['⌘', 'Websites', 'Fast, beautiful sites built to convert.'], ['✺', 'Content & social', 'Photo, video and social content that performs.']],
    aboutTitle: 'Small team, big work', aboutText: (n) => `${n} partners closely with a handful of clients at a time. That means senior attention on every project and work we are proud to sign.`,
    stats: [['120+', 'Projects shipped'], ['9', 'Years'], ['14', 'Awards'], ['98%', 'Client retention']],
    faqs: [['How much does a website cost?', 'Most projects range from R15,000 to R80,000 depending on scope.'], ['How long does it take?', 'Typical timelines are 4–8 weeks from kickoff to launch.'], ['Do you work remotely?', 'Yes, we work with clients all over the world.']],
    ctaTitle: 'Have a project in mind?', ctaText: 'Tell us about it — we reply to every enquiry within a day.', extraPages: ['gallery', 'blog'],
  },
  {
    id: 'fitness', name: 'Pulse', category: 'Fitness & Wellness', keywords: ['gym', 'fitness', 'trainer', 'yoga', 'pilates', 'crossfit', 'wellness', 'coach', 'health', 'sport'],
    defaultName: 'Pulse Fitness', theme: T({ primary: '#0F172A', accent: '#F7882F', surface: '#F1F5F9', headingFont: 'Inter Tight', radius: 'lg' }), palette: 'dusk', heroArt: 'abstract', heroLayout: 'cover',
    eyebrow: 'Train with purpose', heroTitle: (n, l) => `Stronger every week${at(l)}`, heroSub: (n) => `Coaching, classes and community at ${n}. Your first session is on us.`,
    primaryCta: 'Claim free session', servicesTitle: 'Programs', services: [['🏋', 'Strength', 'Coached small-group strength training.'], ['⚡', 'HIIT', 'High-energy conditioning in 45 minutes.'], ['🧘', 'Mobility', 'Recover better and move without pain.']],
    aboutTitle: 'Coaching that sticks', aboutText: (n) => `At ${n} every member gets a plan, a coach and a crew. No mirrors-and-ego culture — just progress.`,
    stats: [['600+', 'Members'], ['35', 'Classes weekly'], ['12', 'Coaches'], ['5am', 'First class']],
    faqs: [['I’m a beginner — is that okay?', 'Absolutely. Every program scales to your level.'], ['Do I need a contract?', 'No lock-ins. Month-to-month memberships.'], ['What should I bring?', 'Water, a towel and comfortable shoes.']],
    ctaTitle: 'Your first session is free', ctaText: 'Book a time that suits you and meet your coach.', extraPages: ['pricing'],
    pricing: [{ name: 'Starter', price: 'R399', period: '/mo', features: '8 classes a month\nApp access' }, { name: 'Unlimited', price: 'R699', period: '/mo', features: 'Unlimited classes\nPersonal program\nApp access', featured: true }, { name: 'Coaching', price: 'R1,499', period: '/mo', features: 'Unlimited classes\n1:1 coaching\nNutrition plan' }],
  },
  {
    id: 'salon', name: 'Bloom', category: 'Beauty & Salon', keywords: ['salon', 'beauty', 'spa', 'nails', 'hair', 'barber', 'makeup', 'skincare', 'lashes'],
    defaultName: 'Bloom Beauty Bar', theme: T({ primary: '#4A2C3A', accent: '#E08E79', surface: '#FBF3EF', headingFont: 'Fraunces', radius: 'full' }), palette: 'dusk', heroArt: 'abstract', heroLayout: 'split',
    eyebrow: 'Hair · Nails · Skin', heroTitle: () => 'Feel like yourself, only more so', heroSub: (n, l) => `${n} is a calm, welcoming beauty space${at(l)} with expert stylists and therapists.`,
    primaryCta: 'Book appointment', servicesTitle: 'Treatments', services: [['✂', 'Hair', 'Cuts, colour and styling for every hair type.'], ['💅', 'Nails', 'Gel, acrylic and luxury manicures.'], ['🌿', 'Skin', 'Facials and treatments using clean products.']],
    aboutTitle: 'Beauty with care', aboutText: (n) => `${n} was created to be the salon we always wanted: unhurried appointments, honest advice and results you’ll love.`,
    stats: [['8', 'Specialists'], ['3k+', 'Happy clients'], ['4.9★', 'Rating'], ['6 days', 'Open']],
    faqs: [['How do I book?', 'Book online any time or WhatsApp us.'], ['What is your cancellation policy?', 'Please give us 24 hours’ notice.'], ['Do you sell gift vouchers?', 'Yes, available in-store and online.']],
    ctaTitle: 'Treat yourself', ctaText: 'Book online in under a minute.', extraPages: ['pricing', 'shop'],
    pricing: [{ name: 'Wash & blow', price: 'R250', period: '', features: 'Wash\nBlow-dry\nStyle' }, { name: 'Gel manicure', price: 'R320', period: '', features: 'Shape & cuticle care\nGel colour\nHand massage', featured: true }, { name: 'Signature facial', price: 'R650', period: '', features: '60 minutes\nDeep cleanse\nMask & massage' }],
    products: [{ name: 'Hydrating Serum', price: 420, description: 'Lightweight hyaluronic serum.' }, { name: 'Repair Hair Oil', price: 310, description: 'Argan-rich shine and repair.' }, { name: 'Cuticle Balm', price: 120, description: 'Nourishing shea balm.' }],
  },
  {
    id: 'saas', name: 'Launch', category: 'Startup & SaaS', keywords: ['saas', 'startup', 'app', 'software', 'platform', 'tech', 'ai', 'tool', 'product'],
    defaultName: 'Flowbase', theme: T({ primary: '#1E3A5F', accent: '#F7882F', surface: '#F5F2EC', headingFont: 'Inter Tight', radius: 'lg' }), palette: 'ocean', heroArt: 'abstract', heroLayout: 'centered',
    eyebrow: 'New · Version 2.0', heroTitle: () => 'The calm way to run your work', heroSub: (n) => `${n} brings your tasks, docs and team into one fast, focused workspace.`,
    primaryCta: 'Start free trial', servicesTitle: 'Why teams switch', services: [['⚡', 'Fast by default', 'Every action under 100ms. No spinners.'], ['🔒', 'Secure', 'SOC 2-ready with SSO and audit logs.'], ['🔗', 'Integrates', 'Connects to the tools you already use.']],
    aboutTitle: 'Built by people who hated busywork', aboutText: (n) => `${n} started as an internal tool. Now thousands of teams use it to cut meetings and ship faster.`,
    stats: [['10k+', 'Teams'], ['99.99%', 'Uptime'], ['4.8★', 'Reviews'], ['2 min', 'Setup']],
    faqs: [['Is there a free plan?', 'Yes — free forever for small teams.'], ['Can I cancel any time?', 'Yes, no contracts.'], ['Do you offer discounts for nonprofits?', 'We offer 50% off for registered nonprofits.']],
    ctaTitle: 'Try it free for 14 days', ctaText: 'No credit card required.', extraPages: ['pricing', 'blog'],
    pricing: [{ name: 'Free', price: '$0', period: '/mo', features: 'Up to 3 users\nCore features' }, { name: 'Team', price: '$12', period: '/user/mo', features: 'Unlimited users\nIntegrations\nPriority support', featured: true }, { name: 'Enterprise', price: 'Custom', period: '', features: 'SSO & audit logs\nDedicated success\nSLA' }],
  },
  {
    id: 'store', name: 'Market', category: 'Online Store', keywords: ['shop', 'store', 'ecommerce', 'e-commerce', 'sell', 'products', 'boutique', 'clothing', 'fashion', 'accessories', 'retail'],
    defaultName: 'Kopje Goods', theme: T({ primary: '#1F2937', accent: '#F7882F', surface: '#F5F2EC', headingFont: 'Fraunces', radius: 'md' }), palette: 'warm', heroArt: 'product', heroLayout: 'split',
    eyebrow: 'Free delivery over R500', heroTitle: () => 'Everyday goods, thoughtfully made', heroSub: (n, l) => `${n} curates quality products from independent makers${at(l)}, delivered to your door.`,
    primaryCta: 'Shop now', servicesTitle: 'Why shop with us', services: [['🚚', 'Fast delivery', '2–4 working days nationwide.'], ['↺', 'Easy returns', '30-day no-fuss returns.'], ['🔒', 'Secure checkout', 'Card, EFT and instant payments.']],
    aboutTitle: 'Made by real people', aboutText: (n) => `Every product at ${n} is chosen for quality and made by small makers we know by name.`,
    stats: [['200+', 'Products'], ['5k', 'Orders shipped'], ['4.9★', 'Reviews'], ['30 day', 'Returns']],
    faqs: [['How long does delivery take?', '2–4 working days for main centres.'], ['Can I return an item?', 'Yes, within 30 days in original condition.'], ['Which payment methods do you accept?', 'Card, instant EFT and PayFast.']],
    ctaTitle: 'Join the list', ctaText: 'Get 10% off your first order and early access to new drops.', extraPages: ['shop', 'blog'],
    products: [{ name: 'Canvas Weekender', price: 899, description: 'Waxed canvas, leather trims.' }, { name: 'Stoneware Mug', price: 189, description: 'Hand-thrown, dishwasher safe.' }, { name: 'Linen Throw', price: 649, description: 'Stonewashed pure linen.' }, { name: 'Cedar Candle', price: 249, description: 'Soy wax, 50-hour burn.' }, { name: 'Leather Card Holder', price: 299, description: 'Full-grain, hand-stitched.' }, { name: 'Field Notebook', price: 129, description: 'Recycled paper, lay-flat.' }],
  },
  {
    id: 'professional', name: 'Counsel', category: 'Professional Services', keywords: ['law', 'lawyer', 'attorney', 'accounting', 'accountant', 'consult', 'consulting', 'finance', 'insurance', 'firm', 'advisor', 'plumber', 'electrician', 'construction', 'builder', 'cleaning', 'services'],
    defaultName: 'Meridian Advisory', theme: T({ primary: '#1E3A5F', accent: '#F7882F', surface: '#F5F2EC', headingFont: 'Fraunces', radius: 'sm' }), palette: 'ocean', heroArt: 'interior', heroLayout: 'split',
    eyebrow: 'Trusted advisors', heroTitle: (n, l) => `Clear advice. Real results${l ? `. ${l}.` : '.'}`, heroSub: (n) => `${n} helps individuals and businesses make confident decisions with expert, practical guidance.`,
    primaryCta: 'Book a consultation', servicesTitle: 'How we help', services: [['§', 'Advisory', 'Practical, plain-language advice for complex decisions.'], ['◇', 'Compliance', 'Stay on the right side of regulation, stress-free.'], ['↗', 'Growth', 'Strategy that turns goals into measurable progress.']],
    aboutTitle: 'Experience you can rely on', aboutText: (n, l) => `For over a decade, ${n} has served clients${at(l)} with integrity, discretion and genuine care.`,
    stats: [['15+', 'Years'], ['1,200', 'Clients'], ['R2bn', 'Managed'], ['100%', 'Confidential']],
    faqs: [['Is the first consultation free?', 'Yes, the first 30-minute consultation is free.'], ['Do you work with small businesses?', 'Absolutely — most of our clients are SMEs.'], ['Can we meet online?', 'We offer both in-person and video consultations.']],
    ctaTitle: 'Let’s talk', ctaText: 'Book a free 30-minute consultation.', extraPages: ['blog'],
  },
  {
    id: 'photography', name: 'Frame', category: 'Photography', keywords: ['photo', 'photographer', 'photography', 'wedding', 'videographer', 'film', 'videography'],
    defaultName: 'Golden Hour Photography', theme: T({ primary: '#1C1917', accent: '#D6A15C', surface: '#F5F2EC', headingFont: 'Fraunces', radius: 'none' }), palette: 'sand', heroArt: 'scene', heroLayout: 'cover',
    eyebrow: 'Weddings · Portraits · Brands', heroTitle: () => 'Moments, honestly captured', heroSub: (n, l) => `${n} is a documentary-style photographer${at(l)} telling real stories in natural light.`,
    primaryCta: 'Check my dates', servicesTitle: 'Sessions', services: [['💍', 'Weddings', 'Full-day coverage with a relaxed, candid approach.'], ['👪', 'Families', 'Outdoor sessions at golden hour.'], ['🏷', 'Brands', 'Imagery for websites, socials and campaigns.']],
    aboutTitle: 'Hi, I’m glad you’re here', aboutText: (n) => `Behind ${n} is a love for light, people and the small in-between moments that become the photos you treasure.`,
    stats: [['250+', 'Weddings'], ['10', 'Years'], ['48h', 'Sneak peeks'], ['∞', 'Memories']],
    faqs: [['How far in advance should I book?', 'Most couples book 9–12 months ahead.'], ['Do you travel?', 'Yes — anywhere in South Africa and beyond.'], ['When will we get our photos?', 'Full galleries are delivered within 6 weeks.']],
    ctaTitle: 'Let’s make something beautiful', ctaText: 'Tell me about your day.', extraPages: ['gallery', 'pricing'],
    pricing: [{ name: 'Mini', price: 'R2,500', period: '', features: '1 hour\n50 edited images\nOnline gallery' }, { name: 'Wedding', price: 'R18,000', period: '', features: '8 hours\n600+ images\nSecond shooter', featured: true }, { name: 'Brand', price: 'R6,500', period: '', features: 'Half-day\n120 images\nCommercial licence' }],
  },
  {
    id: 'realestate', name: 'Estate', category: 'Real Estate', keywords: ['real estate', 'estate agent', 'property', 'properties', 'realtor', 'homes for sale', 'rentals', 'letting', 'listings'],
    defaultName: 'Haven Realty', theme: T({ primary: '#1B2A3A', accent: '#C9A227', surface: '#F3F0EA', headingFont: 'Cormorant Garamond', bodyFont: 'Manrope', radius: 'sm' }), palette: 'sand', heroArt: 'interior', heroLayout: 'cover',
    eyebrow: 'Homes · Rentals · Investments', heroTitle: (n, l) => `Find the home that fits your life${at(l)}`, heroSub: (n) => `${n} matches buyers, sellers and tenants with exceptional properties — and handles every detail in between.`,
    primaryCta: 'View properties', servicesTitle: 'How we help', services: [['⌂', 'Buy', 'Curated listings and honest advice on value.'], ['↗', 'Sell', 'Professional marketing that achieves the best price.'], ['🔑', 'Rent & manage', 'Tenant vetting and hands-off property management.']],
    aboutTitle: 'Local knowledge, trusted advice', aboutText: (n, l) => `${n} has helped hundreds of families${at(l)} buy, sell and rent with confidence.`,
    stats: [['R1.2bn', 'Property sold'], ['340+', 'Homes sold'], ['14', 'Years'], ['4.9★', 'Client rating']],
    faqs: [['How do I book a viewing?', 'Open any property and send an enquiry — an agent will confirm a time.'], ['What does a valuation cost?', 'Valuations are free and obligation-free.'], ['Do you manage rentals?', 'Yes — full and partial property management packages.']],
    ctaTitle: 'Thinking of selling?', ctaText: 'Get a free, no-pressure valuation within 48 hours.', extraPages: ['gallery'],
  },
  {
    id: 'events', name: 'Summit', category: 'Events & Conferences', keywords: ['event', 'events', 'conference', 'festival', 'summit', 'concert', 'tickets', 'expo', 'workshop', 'gala', 'wedding venue'],
    defaultName: 'Northern Lights Festival', theme: T({ primary: '#140F2D', accent: '#FF6B35', surface: '#F4F1FA', headingFont: 'Space Grotesk', bodyFont: 'Inter', radius: 'lg' }), palette: 'dusk', heroArt: 'abstract', heroLayout: 'cover',
    eyebrow: 'Live · In person · Unforgettable', heroTitle: (n, l) => `${n}${l ? ` · ${l}` : ''}`, heroSub: () => 'Two days of music, ideas and community. Limited tickets — secure yours now.',
    primaryCta: 'Get tickets', servicesTitle: 'What to expect', services: [['🎤', 'Main stage', 'Headline acts and keynote talks.'], ['🍽', 'Food market', 'Thirty local vendors and craft drinks.'], ['🤝', 'Community', 'Workshops, meetups and late-night sessions.']],
    aboutTitle: 'Built by and for the community', aboutText: (n) => `${n} started as a small gathering of friends and has grown into one of the region’s favourite weekends.`,
    stats: [['40+', 'Artists & speakers'], ['3,000', 'Attendees'], ['2', 'Days'], ['1', 'Unforgettable weekend']],
    faqs: [['Are tickets refundable?', 'Tickets can be transferred to a friend up to 48 hours before.'], ['Is there parking?', 'Yes, with free shuttles from the park-and-ride.'], ['Can I bring kids?', 'Children under 12 enter free with a ticket holder.']],
    ctaTitle: 'Don’t miss it', ctaText: 'Early-bird tickets sell out fast.', extraPages: ['gallery'],
  },
  {
    id: 'education', name: 'Academy', category: 'Education & Courses', keywords: ['course', 'courses', 'academy', 'school', 'tutor', 'tutoring', 'learn', 'learning', 'training', 'coaching program', 'online classes', 'education'],
    defaultName: 'Bright Path Academy', theme: T({ primary: '#1E3A5F', accent: '#F7882F', surface: '#F5F2EC', headingFont: 'DM Serif Display', bodyFont: 'DM Sans', radius: 'lg' }), palette: 'ocean', heroArt: 'abstract', heroLayout: 'split',
    eyebrow: 'Learn at your own pace', heroTitle: () => 'Skills that open doors', heroSub: (n) => `${n} offers practical online courses with expert tutors, progress tracking and a supportive community.`,
    primaryCta: 'Browse courses', servicesTitle: 'Why learners choose us', services: [['🎓', 'Expert tutors', 'Learn from practitioners, not just theorists.'], ['📈', 'Track progress', 'See your progress lesson by lesson.'], ['💬', 'Community', 'Ask questions and learn with peers.']],
    aboutTitle: 'Education that fits real life', aboutText: (n) => `${n} was founded to make high-quality learning accessible, flexible and genuinely useful.`,
    stats: [['5,000+', 'Students'], ['40', 'Courses'], ['92%', 'Completion rate'], ['4.8★', 'Rating']],
    faqs: [['How do I access lessons?', 'Create a free member account, then open any course.'], ['Can I learn on my phone?', 'Yes — every lesson works on mobile.'], ['Do I get a certificate?', 'Certificates are issued when you complete a course.']],
    ctaTitle: 'Start learning today', ctaText: 'Create a free account and begin your first lesson in minutes.', extraPages: ['blog'],
  },
];


export const presetById = (id: string) => PRESETS.find((p) => p.id === id) ?? PRESETS[3];
