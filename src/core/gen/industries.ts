/**
 * Industry intelligence for the generation engine: how each kind of business works online —
 * who it serves, what the site must achieve, which pages and tools it needs, which art
 * directions suit it, and honest starter copy (no invented reviews, numbers or contact details).
 */
import type { ArtKind } from '../images';

export type IndustryId =
  | 'restaurant' | 'hotel' | 'church' | 'realestate' | 'store' | 'agency' | 'gym' | 'medical'
  | 'school' | 'construction' | 'beauty' | 'photography' | 'saas' | 'professional' | 'events' | 'travel';

export type Feature = 'booking' | 'shop' | 'events' | 'blog' | 'menu' | 'gallery' | 'pricing' | 'courses' | 'members' | 'listings' | 'newsletter' | 'faq' | 'team' | 'process';

export type PageKey = 'home' | 'about' | 'services' | 'menu' | 'rooms' | 'gallery' | 'work' | 'pricing' | 'shop' | 'book' | 'events' | 'blog' | 'listings' | 'team' | 'courses' | 'faq' | 'contact' | 'visit' | 'destinations' | 'projects' | 'features';

export interface Service { title: string; text: string }
export interface IndustryPack {
  id: IndustryId;
  label: string;
  presetId: string; // closest legacy preset (business setup, fallbacks)
  keywords: string[];
  audience: string;
  goals: string[];
  personality: string[];
  features: Feature[];
  directions: string[]; // best-fitting art directions, in order
  hue: string; // brand base colour suggestion
  art: { hero: ArtKind; about: ArtKind; gallery: ArtKind[] };
  cta: { label: string; page: PageKey };
  pages: { key: PageKey; title: string; purpose: string }[];
  copy: {
    eyebrow: string[];
    headline: ((n: string, l: string) => string)[];
    sub: (n: string, l: string) => string;
    valueTitle: string;
    services: Service[];
    process: Service[];
    aboutTitle: string;
    about: (n: string, l: string) => string;
    faqs: [string, string][];
    ctaTitle: string[];
    ctaText: string;
    statement: (n: string) => string; // editorial intro line
  };
}

const at = (l: string) => (l ? ` in ${l}` : '');

export const INDUSTRIES: IndustryPack[] = [
  {
    id: 'restaurant', label: 'Restaurant & café', presetId: 'restaurant',
    keywords: ['restaurant', 'cafe', 'café', 'coffee', 'bistro', 'eatery', 'diner', 'pizzeria', 'pizza', 'bakery', 'brunch', 'grill', 'steakhouse', 'sushi', 'kitchen', 'food truck', 'bar', 'wine bar', 'braai', 'takeaway'],
    audience: 'Locals, families and visitors looking for a good meal nearby', goals: ['Fill tables', 'Show the menu', 'Take reservations and orders'], personality: ['warm', 'generous', 'local'],
    features: ['menu', 'booking', 'gallery', 'faq'], directions: ['warm', 'editorial', 'cinematic', 'luxury'], hue: '#7A3E1D',
    art: { hero: 'plate', about: 'interior', gallery: ['food', 'plate', 'coffee', 'interior'] }, cta: { label: 'Book a table', page: 'book' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Make people hungry and get them to book' }, { key: 'menu', title: 'Menu', purpose: 'Show dishes and prices clearly' }, { key: 'about', title: 'Our story', purpose: 'Build warmth and trust' }, { key: 'gallery', title: 'Gallery', purpose: 'Show the food and the room' }, { key: 'book', title: 'Reserve', purpose: 'Take table reservations' }, { key: 'contact', title: 'Visit', purpose: 'Hours, directions and contact' }],
    copy: {
      eyebrow: ['Seasonal kitchen', 'All-day dining', 'Neighbourhood table'],
      headline: [(n, l) => `Good food, made with care${at(l)}`, (n) => `A table at ${n} is always a good idea`, () => 'Seasonal plates, honest cooking'],
      sub: (n) => `${n} serves seasonal dishes, proper coffee and a warm welcome — come for a quick lunch or stay the whole evening.`,
      valueTitle: 'What we’re about', services: [{ title: 'Seasonal menu', text: 'Dishes built around what’s fresh and local, changing as the seasons do.' }, { title: 'Coffee & breakfast', text: 'Carefully made coffee and generous breakfasts to start the day right.' }, { title: 'Private dining', text: 'A space for birthdays, team dinners and celebrations — ask us about set menus.' }],
      process: [{ title: 'Reserve', text: 'Choose a time online — it takes under a minute.' }, { title: 'Arrive', text: 'Your table is ready when you are.' }, { title: 'Enjoy', text: 'Sit back; we’ll take care of the rest.' }],
      aboutTitle: 'Cooking for our neighbourhood', about: (n, l) => `${n} began with a simple idea: cook honest food and serve it with genuine warmth. Every plate starts with good ingredients${at(l) ? ` from suppliers around ${l}` : ''}, and every guest is welcomed like a regular.`,
      faqs: [['Do I need to book?', 'Booking is recommended for evenings and weekends. Walk-ins are welcome when we have space.'], ['Do you cater for dietary needs?', 'Yes — tell us when you book and the kitchen will look after you.'], ['Can I book for a group?', 'Absolutely. For larger groups, send us a message and we’ll plan a set menu with you.']],
      ctaTitle: ['Hungry yet?', 'Save your seat'], ctaText: 'Reserve a table online — we’ll have it ready for you.', statement: (n) => `At ${n}, the best meals are the ones you share.`,
    },
  },
  {
    id: 'hotel', label: 'Hotel & guest house', presetId: 'guesthouse',
    keywords: ['hotel', 'guesthouse', 'guest house', 'lodge', 'b&b', 'bnb', 'bed and breakfast', 'accommodation', 'resort', 'boutique hotel', 'cottage', 'self-catering', 'game lodge', 'inn', 'stay'],
    audience: 'Business and leisure travellers comparing places to stay', goals: ['Get direct bookings', 'Show rooms and rates', 'Answer guest questions'], personality: ['calm', 'gracious', 'comfortable'],
    features: ['booking', 'gallery', 'pricing', 'faq'], directions: ['luxury', 'elegant', 'cinematic', 'warm'], hue: '#23384A',
    art: { hero: 'interior', about: 'architecture', gallery: ['interior', 'architecture', 'botanical', 'mountain'] }, cta: { label: 'Check availability', page: 'book' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Create desire and drive direct bookings' }, { key: 'rooms', title: 'Rooms', purpose: 'Present each room and its rate' }, { key: 'about', title: 'The house', purpose: 'Tell the story and character of the property' }, { key: 'gallery', title: 'Gallery', purpose: 'Let guests picture their stay' }, { key: 'book', title: 'Book', purpose: 'Live availability and booking' }, { key: 'contact', title: 'Contact', purpose: 'Directions, policies and enquiries' }],
    copy: {
      eyebrow: ['Boutique accommodation', 'Stay with us', 'A quiet retreat'],
      headline: [(n, l) => `A calm, comfortable stay${at(l)}`, (n) => `Rest well at ${n}`, () => 'Thoughtful rooms, unhurried mornings'],
      sub: (n) => `${n} offers comfortable rooms, attentive hosts and the small details that make a stay feel effortless.`,
      valueTitle: 'Your stay', services: [{ title: 'Comfortable rooms', text: 'Quality linen, quiet rooms and everything you need to rest properly.' }, { title: 'Breakfast', text: 'Start the day with a freshly prepared breakfast before you head out.' }, { title: 'Secure parking & Wi-Fi', text: 'Arrive easily and stay connected throughout your visit.' }],
      process: [{ title: 'Choose your dates', text: 'See live availability for every room.' }, { title: 'Book direct', text: 'Secure your room online in a few steps.' }, { title: 'Arrive & unwind', text: 'We’ll be ready to welcome you.' }],
      aboutTitle: 'Hospitality with heart', about: (n, l) => `${n} is a place to slow down. Whether you’re travelling for work or taking a well-earned break${at(l)}, we look after the details so you can simply enjoy your stay.`,
      faqs: [['What are check-in and check-out times?', 'Add your check-in and check-out times here.'], ['Is breakfast included?', 'Explain what breakfast is included with each rate.'], ['What is your cancellation policy?', 'Describe your cancellation and deposit policy here.']],
      ctaTitle: ['Plan your stay', 'Your room is waiting'], ctaText: 'Check live availability and book directly for the best rate.', statement: (n) => `${n} — where every stay begins with a warm welcome.`,
    },
  },
  {
    id: 'church', label: 'Church & ministry', presetId: 'church',
    keywords: ['church', 'ministry', 'parish', 'congregation', 'worship', 'faith', 'gospel', 'chapel', 'mosque', 'synagogue', 'youth ministry', 'fellowship', 'sermon'],
    audience: 'Members, newcomers and families in the community', goals: ['Welcome first-time visitors', 'Share service times and events', 'Make sermons and giving easy to find'], personality: ['welcoming', 'hopeful', 'community'],
    features: ['events', 'blog', 'gallery', 'newsletter', 'faq'], directions: ['warm', 'cinematic', 'minimal', 'bold'], hue: '#2E3A59',
    art: { hero: 'chapel', about: 'stage', gallery: ['stage', 'chapel', 'scene', 'portrait'] }, cta: { label: 'Plan your visit', page: 'visit' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Welcome people and invite them to visit' }, { key: 'about', title: 'About', purpose: 'Share beliefs, story and leadership' }, { key: 'events', title: 'Events', purpose: 'Show what’s coming up and take RSVPs' }, { key: 'blog', title: 'Messages', purpose: 'Share sermons and news' }, { key: 'visit', title: 'Visit', purpose: 'Service times, location and what to expect' }, { key: 'contact', title: 'Contact', purpose: 'Prayer requests and enquiries' }],
    copy: {
      eyebrow: ['Welcome home', 'Everyone belongs', 'Join us this Sunday'],
      headline: [(n, l) => `A place to belong${at(l)}`, (n) => `You’re welcome at ${n}`, () => 'Faith, family and a place for you'],
      sub: (n) => `${n} is a community of people learning to live out our faith together. Whoever you are, there’s a seat for you.`,
      valueTitle: 'Gather with us', services: [{ title: 'Sunday services', text: 'Worship, teaching and time together — add your service times here.' }, { title: 'Kids & youth', text: 'Safe, fun environments where young people can grow in faith.' }, { title: 'Small groups', text: 'Meet during the week to share life, study and pray together.' }],
      process: [{ title: 'Plan your visit', text: 'Let us know you’re coming and we’ll look out for you.' }, { title: 'Find your way', text: 'Parking, kids check-in and a friendly welcome team.' }, { title: 'Get connected', text: 'Join a group or serve team when you’re ready.' }],
      aboutTitle: 'Who we are', about: (n, l) => `${n} is a church family${at(l)} built on worship, the Word and caring for one another. We’d love to get to know you — come as you are.`,
      faqs: [['What should I expect on my first visit?', 'A warm welcome, uplifting worship and a message from the Bible. Services last about 90 minutes.'], ['Is there something for my kids?', 'Yes — describe your children’s ministry and check-in process here.'], ['What should I wear?', 'Come as you are. You’ll see everything from jeans to Sunday best.']],
      ctaTitle: ['We saved you a seat', 'Join us this Sunday'], ctaText: 'Plan your visit and we’ll be ready to welcome you.', statement: (n) => `${n} exists to help people know God and find family.`,
    },
  },
  {
    id: 'realestate', label: 'Real estate agency', presetId: 'realestate',
    keywords: ['real estate', 'estate agent', 'property', 'properties', 'realtor', 'homes for sale', 'rentals', 'letting', 'property management', 'realty', 'houses'],
    audience: 'Buyers, sellers and tenants looking for a trusted agent', goals: ['Showcase listings', 'Capture seller and buyer leads', 'Build trust in the agents'], personality: ['trustworthy', 'polished', 'local expert'],
    features: ['listings', 'team', 'faq', 'newsletter'], directions: ['luxury', 'corporate', 'minimal', 'elegant'], hue: '#1F3A3A',
    art: { hero: 'house', about: 'architecture', gallery: ['house', 'architecture', 'interior', 'skyline'] }, cta: { label: 'Book a valuation', page: 'contact' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Feature listings and capture leads' }, { key: 'listings', title: 'Properties', purpose: 'Searchable property listings' }, { key: 'services', title: 'Sell with us', purpose: 'Explain the selling process and win mandates' }, { key: 'about', title: 'About', purpose: 'Agency story and team' }, { key: 'contact', title: 'Contact', purpose: 'Valuation requests and enquiries' }],
    copy: {
      eyebrow: ['Local property experts', 'Homes & investments', 'Buy · Sell · Rent'],
      headline: [(n, l) => `Find your next home${at(l)}`, () => 'Property, handled with care', (n) => `Move forward with ${n}`],
      sub: (n) => `${n} helps buyers, sellers and tenants make confident property decisions with honest advice and local knowledge.`,
      valueTitle: 'How we help', services: [{ title: 'Selling', text: 'An accurate valuation, professional marketing and skilled negotiation.' }, { title: 'Buying', text: 'Shortlists that match your brief and guidance from offer to transfer.' }, { title: 'Rentals', text: 'Tenant screening, leases and management for landlords.' }],
      process: [{ title: 'Valuation', text: 'We assess your property and the market.' }, { title: 'Marketing', text: 'Photography, listings and viewings that attract the right buyers.' }, { title: 'Sale', text: 'We negotiate and guide you through to transfer.' }],
      aboutTitle: 'Local knowledge, honest advice', about: (n, l) => `${n} is a property agency${at(l)} that puts clear communication first. We know the neighbourhoods, the market and what it takes to get a fair deal.`,
      faqs: [['How is my property valued?', 'We compare recent sales, current listings and your home’s features to recommend a realistic price.'], ['What does it cost to sell?', 'Explain your commission structure and any marketing costs here.'], ['How long does a sale take?', 'Describe your typical timeline from listing to transfer.']],
      ctaTitle: ['Thinking of selling?', 'What is your home worth?'], ctaText: 'Book a free, no-obligation valuation with our team.', statement: () => 'Every property has a story. We help you write the next chapter.',
    },
  },
  {
    id: 'store', label: 'Online store', presetId: 'store',
    keywords: ['online store', 'shop', 'store', 'e-commerce', 'ecommerce', 'boutique', 'sell products', 'clothing', 'apparel', 'jewellery', 'jewelry', 'candles', 'skincare', 'merch', 'homeware', 'handmade', 'brand'],
    audience: 'Shoppers looking for quality products with easy delivery', goals: ['Sell products online', 'Showcase bestsellers', 'Build repeat customers'], personality: ['crafted', 'modern', 'trustworthy'],
    features: ['shop', 'newsletter', 'faq'], directions: ['ecommerce', 'minimal', 'editorial', 'bold'], hue: '#1C1C1C',
    art: { hero: 'product', about: 'botanical', gallery: ['product', 'bottle', 'fashion', 'botanical'] }, cta: { label: 'Shop now', page: 'shop' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Feature products and drive purchases' }, { key: 'shop', title: 'Shop', purpose: 'Browse and buy the full range' }, { key: 'about', title: 'About', purpose: 'Brand story and values' }, { key: 'faq', title: 'Help', purpose: 'Shipping, returns and payment questions' }, { key: 'contact', title: 'Contact', purpose: 'Customer service' }],
    copy: {
      eyebrow: ['New collection', 'Made to last', 'Free delivery over R800'],
      headline: [(n) => `Everyday essentials, made better`, (n) => `Discover ${n}`, () => 'Thoughtfully made, delivered to your door'],
      sub: (n) => `${n} makes considered products you’ll reach for every day — designed with care and delivered nationwide.`,
      valueTitle: 'Why shop with us', services: [{ title: 'Quality first', text: 'Carefully chosen materials and makers we trust.' }, { title: 'Fast delivery', text: 'Orders are packed with care and shipped nationwide.' }, { title: 'Easy returns', text: 'Changed your mind? Returns are simple — add your policy here.' }],
      process: [{ title: 'Choose', text: 'Browse the collection and pick your favourites.' }, { title: 'Checkout securely', text: 'Pay safely by card or instant EFT.' }, { title: 'Delivered', text: 'Track your order all the way to your door.' }],
      aboutTitle: 'Made with intention', about: (n) => `${n} started with a simple belief: the things you use every day should be beautiful and built to last. Every product is chosen with that in mind.`,
      faqs: [['How long does delivery take?', 'Add your delivery times and courier details here.'], ['What is your returns policy?', 'Describe how customers can return or exchange items.'], ['Which payment methods do you accept?', 'Card and instant EFT through our secure checkout.']],
      ctaTitle: ['Find something you’ll love', 'Shop the collection'], ctaText: 'New pieces added regularly — join the list to hear first.', statement: (n) => `${n}: fewer, better things.`,
    },
  },
  {
    id: 'agency', label: 'Creative agency', presetId: 'agency',
    keywords: ['agency', 'creative agency', 'design studio', 'studio', 'branding', 'marketing agency', 'digital agency', 'web design', 'advertising', 'production company', 'freelancer', 'portfolio', 'designer'],
    audience: 'Brands and businesses looking for a creative partner', goals: ['Show the work', 'Win new clients', 'Communicate a point of view'], personality: ['confident', 'inventive', 'precise'],
    features: ['gallery', 'process', 'team', 'faq'], directions: ['artistic', 'editorial', 'bold', 'minimal'], hue: '#111111',
    art: { hero: 'mesh', about: 'pattern', gallery: ['mesh', 'pattern', 'abstract', 'phone'] }, cta: { label: 'Start a project', page: 'contact' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Make a strong first impression and show selected work' }, { key: 'work', title: 'Work', purpose: 'Case studies and portfolio' }, { key: 'services', title: 'Services', purpose: 'Capabilities and process' }, { key: 'about', title: 'Studio', purpose: 'Team, values and approach' }, { key: 'contact', title: 'Contact', purpose: 'Project enquiries' }],
    copy: {
      eyebrow: ['Brand · Digital · Motion', 'Independent studio', 'Strategy & design'],
      headline: [() => 'We make brands people remember', (n) => `${n} designs what comes next`, () => 'Ideas with edges, executed with care'],
      sub: (n) => `${n} is a creative studio helping ambitious businesses find their voice through strategy, identity and digital experiences.`,
      valueTitle: 'What we do', services: [{ title: 'Brand identity', text: 'Positioning, naming, logos and visual systems that stand apart.' }, { title: 'Websites & digital', text: 'Fast, beautiful websites and products designed around your customers.' }, { title: 'Content & campaigns', text: 'Photography, motion and campaigns that tell your story.' }],
      process: [{ title: 'Discover', text: 'We learn your business, audience and ambitions.' }, { title: 'Design', text: 'Concepts, iterations and a clear creative direction.' }, { title: 'Deliver', text: 'Launch-ready work and the tools to keep it consistent.' }],
      aboutTitle: 'A small studio with big ambitions', about: (n, l) => `${n} is an independent creative studio${at(l)}. We work closely with a few clients at a time, so every project gets our full attention.`,
      faqs: [['What does a project cost?', 'Every project is different — share your brief and we’ll send a clear proposal.'], ['How long does a project take?', 'Most brand and website projects take between 4 and 12 weeks.'], ['Do you work with startups?', 'Yes — we love helping new businesses launch with confidence.']],
      ctaTitle: ['Have a project in mind?', 'Let’s make something good'], ctaText: 'Tell us about it — we reply to every enquiry.', statement: () => 'Good design is good business. Great design is unforgettable.',
    },
  },
  {
    id: 'gym', label: 'Gym & fitness', presetId: 'fitness',
    keywords: ['gym', 'fitness', 'crossfit', 'personal trainer', 'personal training', 'pilates', 'yoga', 'boxing', 'martial arts', 'bootcamp', 'studio classes', 'spin', 'health club'],
    audience: 'People ready to get fitter, stronger and more consistent', goals: ['Sell memberships and trials', 'Show the class timetable', 'Book classes online'], personality: ['energetic', 'motivating', 'supportive'],
    features: ['booking', 'pricing', 'team', 'faq'], directions: ['bold', 'cinematic', 'tech', 'minimal'], hue: '#111827',
    art: { hero: 'fitness', about: 'fitness', gallery: ['fitness', 'portrait', 'pattern', 'scene'] }, cta: { label: 'Book a free class', page: 'book' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Motivate and convert to a trial' }, { key: 'services', title: 'Classes', purpose: 'Programmes and timetable' }, { key: 'pricing', title: 'Membership', purpose: 'Compare memberships' }, { key: 'team', title: 'Coaches', purpose: 'Introduce the coaches' }, { key: 'book', title: 'Book', purpose: 'Book classes online' }, { key: 'contact', title: 'Contact', purpose: 'Location and enquiries' }],
    copy: {
      eyebrow: ['Train with purpose', 'Strength · Conditioning · Community', 'First class free'],
      headline: [() => 'Stronger every week', (n) => `Train better at ${n}`, () => 'Show up. Get stronger. Repeat.'],
      sub: (n) => `${n} offers coached classes and programmes for every level — so you can train with confidence and actually enjoy it.`,
      valueTitle: 'Ways to train', services: [{ title: 'Group classes', text: 'High-energy coached sessions that keep you moving and motivated.' }, { title: 'Personal training', text: 'One-on-one coaching built around your goals and schedule.' }, { title: 'Open gym', text: 'Quality equipment and space to train on your own terms.' }],
      process: [{ title: 'Book a trial', text: 'Pick a class and try us out.' }, { title: 'Meet your coach', text: 'We’ll learn your goals and starting point.' }, { title: 'Build the habit', text: 'Choose a membership and keep showing up.' }],
      aboutTitle: 'More than a gym', about: (n, l) => `${n} is a training community${at(l)} where every member is coached, encouraged and known by name. Whatever your level, you’ll fit in here.`,
      faqs: [['I’m a beginner — is that okay?', 'Completely. Every session can be scaled to your level.'], ['Can I try before joining?', 'Yes — book a free trial class online.'], ['Do I need to sign a contract?', 'Describe your membership terms here.']],
      ctaTitle: ['Your first class is on us', 'Ready to start?'], ctaText: 'Book a trial session and see how good training can feel.', statement: () => 'Progress, not perfection.',
    },
  },
  {
    id: 'medical', label: 'Medical practice', presetId: 'professional',
    keywords: ['doctor', 'medical', 'clinic', 'practice', 'dentist', 'dental', 'physiotherapy', 'physio', 'optometrist', 'pharmacy', 'gp', 'paediatric', 'pediatric', 'psychologist', 'therapist', 'chiropractor', 'veterinary', 'vet', 'healthcare'],
    audience: 'Patients and families looking for trusted, accessible care', goals: ['Make booking appointments easy', 'Explain services clearly', 'Reassure new patients'], personality: ['reassuring', 'professional', 'caring'],
    features: ['booking', 'team', 'faq'], directions: ['minimal', 'corporate', 'warm', 'elegant'], hue: '#0F4C5C',
    art: { hero: 'medical', about: 'interior', gallery: ['medical', 'interior', 'botanical', 'portrait'] }, cta: { label: 'Book an appointment', page: 'book' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Reassure and help patients book' }, { key: 'services', title: 'Services', purpose: 'Explain treatments and services' }, { key: 'team', title: 'Our team', purpose: 'Introduce practitioners' }, { key: 'book', title: 'Appointments', purpose: 'Online booking' }, { key: 'faq', title: 'Patient info', purpose: 'Medical aid, preparation and policies' }, { key: 'contact', title: 'Contact', purpose: 'Hours, location and emergencies' }],
    copy: {
      eyebrow: ['Patient-centred care', 'Now welcoming new patients', 'Care you can trust'],
      headline: [(n, l) => `Caring for you and your family${at(l)}`, () => 'Healthcare that puts you first', (n) => `Expert, compassionate care at ${n}`],
      sub: (n) => `${n} provides attentive, professional care in a calm environment — with appointments that fit your life.`,
      valueTitle: 'How we care for you', services: [{ title: 'Consultations', text: 'Unhurried appointments where you’re listened to and properly examined.' }, { title: 'Preventive care', text: 'Check-ups and screening that help you stay well.' }, { title: 'Ongoing treatment', text: 'Clear treatment plans and follow-up you can rely on.' }],
      process: [{ title: 'Book online', text: 'Choose a time that suits you.' }, { title: 'Your visit', text: 'Arrive a few minutes early to complete your details.' }, { title: 'Follow-up', text: 'We’ll guide you through any next steps.' }],
      aboutTitle: 'Our approach', about: (n, l) => `At ${n}, we believe good care starts with listening. Our practice${at(l)} is designed to make every visit calm, clear and comfortable.`,
      faqs: [['Do you accept medical aid?', 'List the medical aid schemes you accept here.'], ['How do I prepare for my appointment?', 'Bring your ID, medical aid card and a list of current medication.'], ['What if I have an emergency?', 'For emergencies, call your nearest emergency service immediately. Add your after-hours details here.']],
      ctaTitle: ['Book your appointment', 'We’re here to help'], ctaText: 'Choose a time online — new patients welcome.', statement: () => 'Good health starts with being heard.',
    },
  },
  {
    id: 'school', label: 'School & education', presetId: 'education',
    keywords: ['school', 'preschool', 'pre-school', 'creche', 'crèche', 'academy', 'college', 'tutoring', 'tutor', 'education', 'courses', 'online course', 'training centre', 'learning', 'university', 'montessori', 'aftercare'],
    audience: 'Parents and learners choosing where to study', goals: ['Attract enrolments', 'Share the school’s ethos', 'Keep families informed'], personality: ['nurturing', 'aspirational', 'organised'],
    features: ['events', 'courses', 'faq', 'newsletter'], directions: ['warm', 'minimal', 'corporate', 'bold'], hue: '#1D4E89',
    art: { hero: 'books', about: 'scene', gallery: ['books', 'scene', 'portrait', 'botanical'] }, cta: { label: 'Apply now', page: 'contact' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Inspire families and drive applications' }, { key: 'about', title: 'About', purpose: 'Ethos, history and leadership' }, { key: 'courses', title: 'Learning', purpose: 'Curriculum and programmes' }, { key: 'events', title: 'Calendar', purpose: 'Open days and events' }, { key: 'faq', title: 'Admissions', purpose: 'How to apply, fees and FAQs' }, { key: 'contact', title: 'Contact', purpose: 'Enquiries and visits' }],
    copy: {
      eyebrow: ['Admissions open', 'Learning for life', 'Curious minds welcome'],
      headline: [() => 'Where curious minds grow', (n) => `Learning that lasts at ${n}`, (n, l) => `An education to be proud of${at(l)}`],
      sub: (n) => `${n} nurtures confident, capable learners through excellent teaching, caring staff and a community that celebrates every child.`,
      valueTitle: 'Learning at our school', services: [{ title: 'Engaging teaching', text: 'Small classes and teachers who know every learner.' }, { title: 'Beyond the classroom', text: 'Sport, arts and activities that build character.' }, { title: 'Partnership with parents', text: 'Clear communication and a real sense of community.' }],
      process: [{ title: 'Enquire', text: 'Tell us about your child and the grade you need.' }, { title: 'Visit', text: 'Book a tour or attend an open day.' }, { title: 'Apply', text: 'Complete the application — we’ll guide you.' }],
      aboutTitle: 'Our ethos', about: (n, l) => `${n} is a learning community${at(l)} where children are known, challenged and supported to become the best version of themselves.`,
      faqs: [['How do I apply?', 'Describe your application steps and deadlines here.'], ['What are the fees?', 'Add your fee structure or invite parents to request it.'], ['Can we visit the school?', 'Yes — book a tour through the contact form.']],
      ctaTitle: ['Come and see for yourself', 'Applications are open'], ctaText: 'Book a tour or start your application today.', statement: () => 'Every child has a spark. Our job is to help it grow.',
    },
  },
  {
    id: 'construction', label: 'Construction & trades', presetId: 'professional',
    keywords: ['construction', 'builder', 'building', 'contractor', 'renovation', 'roofing', 'plumber', 'plumbing', 'electrician', 'electrical', 'painting', 'paving', 'carpentry', 'joinery', 'engineering', 'architect', 'solar installer', 'handyman', 'tiling'],
    audience: 'Homeowners and businesses planning building work', goals: ['Generate quote requests', 'Show completed projects', 'Prove reliability and safety'], personality: ['dependable', 'skilled', 'straightforward'],
    features: ['gallery', 'process', 'faq'], directions: ['corporate', 'bold', 'minimal', 'cinematic'], hue: '#1F2937',
    art: { hero: 'crane', about: 'architecture', gallery: ['architecture', 'house', 'crane', 'skyline'] }, cta: { label: 'Request a quote', page: 'contact' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Build trust and generate quote requests' }, { key: 'services', title: 'Services', purpose: 'Explain what you build and fix' }, { key: 'projects', title: 'Projects', purpose: 'Show completed work' }, { key: 'about', title: 'About', purpose: 'Experience, safety and team' }, { key: 'contact', title: 'Get a quote', purpose: 'Quote requests' }],
    copy: {
      eyebrow: ['Built properly', 'Residential & commercial', 'Quality workmanship'],
      headline: [(n, l) => `Building work done right${at(l)}`, () => 'Solid work. Clear quotes. On time.', (n) => `Build with ${n}`],
      sub: (n) => `${n} delivers quality building and renovation work with clear communication from first quote to final handover.`,
      valueTitle: 'What we do', services: [{ title: 'New builds', text: 'From foundations to finishes, managed end to end.' }, { title: 'Renovations', text: 'Kitchens, bathrooms, extensions and complete makeovers.' }, { title: 'Maintenance & repairs', text: 'Reliable repairs that protect your property.' }],
      process: [{ title: 'Site visit', text: 'We assess the job and listen to what you need.' }, { title: 'Clear quote', text: 'A detailed, written quote with no surprises.' }, { title: 'Build & handover', text: 'Quality work, a tidy site and a proper handover.' }],
      aboutTitle: 'Reliable from start to finish', about: (n, l) => `${n} is a building team${at(l)} that takes pride in quality workmanship, safe sites and keeping clients informed at every stage.`,
      faqs: [['Do you give free quotes?', 'Explain how your quotes and site visits work here.'], ['Are you registered and insured?', 'List your registrations, certifications and insurance here.'], ['How long will my project take?', 'Timelines depend on scope — your quote includes a schedule.']],
      ctaTitle: ['Planning a project?', 'Let’s build it'], ctaText: 'Request a quote and we’ll arrange a site visit.', statement: () => 'Good buildings start with honest work.',
    },
  },
  {
    id: 'beauty', label: 'Beauty & salon', presetId: 'salon',
    keywords: ['salon', 'hair', 'hairdresser', 'barber', 'barbershop', 'beauty', 'nails', 'nail bar', 'spa', 'massage', 'lashes', 'brows', 'makeup', 'aesthetics', 'skin clinic', 'wellness spa'],
    audience: 'Clients who want to look and feel their best', goals: ['Fill the appointment book', 'Show treatments and prices', 'Showcase results'], personality: ['indulgent', 'polished', 'personal'],
    features: ['booking', 'pricing', 'gallery', 'team'], directions: ['elegant', 'luxury', 'minimal', 'warm'], hue: '#5B3A4A',
    art: { hero: 'spa', about: 'portrait', gallery: ['spa', 'portrait', 'botanical', 'bottle'] }, cta: { label: 'Book now', page: 'book' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Inspire and get bookings' }, { key: 'services', title: 'Treatments', purpose: 'Treatments and prices' }, { key: 'gallery', title: 'Gallery', purpose: 'Show results and the space' }, { key: 'team', title: 'Team', purpose: 'Introduce stylists and therapists' }, { key: 'book', title: 'Book', purpose: 'Online booking' }, { key: 'contact', title: 'Contact', purpose: 'Location and enquiries' }],
    copy: {
      eyebrow: ['Hair · Skin · Nails', 'Your time to unwind', 'Book online'],
      headline: [() => 'Look good. Feel even better.', (n) => `Beauty, done beautifully at ${n}`, (n, l) => `Your moment of calm${at(l)}`],
      sub: (n) => `${n} offers expert treatments in a relaxed, welcoming space — so you leave looking great and feeling refreshed.`,
      valueTitle: 'Treatments', services: [{ title: 'Hair', text: 'Cuts, colour and styling tailored to you.' }, { title: 'Skin', text: 'Facials and treatments for healthy, glowing skin.' }, { title: 'Nails & beauty', text: 'Manicures, pedicures, lashes and brows.' }],
      process: [{ title: 'Choose a treatment', text: 'Browse services and prices.' }, { title: 'Pick your time', text: 'Book online with your favourite therapist.' }, { title: 'Relax', text: 'Sit back — we’ll take care of you.' }],
      aboutTitle: 'A space made for you', about: (n, l) => `${n} is a salon${at(l)} built around personal attention. Every treatment begins with a conversation about what you want.`,
      faqs: [['How do I book?', 'Book online any time, or send us a message.'], ['What is your cancellation policy?', 'Describe your cancellation and late-arrival policy here.'], ['Do you sell gift vouchers?', 'Yes — ask us about vouchers for any treatment.']],
      ctaTitle: ['Treat yourself', 'Your next appointment'], ctaText: 'Book online in under a minute.', statement: () => 'Self-care isn’t a luxury. It’s a ritual.',
    },
  },
  {
    id: 'photography', label: 'Photography', presetId: 'photography',
    keywords: ['photographer', 'photography', 'photo studio', 'wedding photographer', 'videographer', 'videography', 'filmmaker', 'portraits', 'shoot'],
    audience: 'Couples, families and brands looking for a photographer', goals: ['Show the portfolio', 'Book shoots', 'Explain packages'], personality: ['artful', 'personal', 'observant'],
    features: ['gallery', 'pricing', 'booking', 'faq'], directions: ['cinematic', 'editorial', 'artistic', 'minimal'], hue: '#1A1A1A',
    art: { hero: 'photo', about: 'portrait', gallery: ['photo', 'portrait', 'mountain', 'beach', 'scene'] }, cta: { label: 'Check my availability', page: 'contact' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Lead with the best images' }, { key: 'gallery', title: 'Portfolio', purpose: 'Curated galleries' }, { key: 'pricing', title: 'Packages', purpose: 'Packages and pricing' }, { key: 'about', title: 'About', purpose: 'The person behind the camera' }, { key: 'contact', title: 'Enquire', purpose: 'Booking enquiries' }],
    copy: {
      eyebrow: ['Weddings · Portraits · Brands', 'Photography', 'Now booking'],
      headline: [() => 'Real moments, beautifully kept', (n) => `Photographs by ${n}`, () => 'Images that feel like you'],
      sub: (n) => `${n} creates honest, timeless photographs of the people and moments that matter most.`,
      valueTitle: 'What I photograph', services: [{ title: 'Weddings', text: 'Relaxed, story-led coverage of your day.' }, { title: 'Portraits & families', text: 'Natural sessions you’ll actually enjoy.' }, { title: 'Brands & businesses', text: 'Imagery that gives your brand character.' }],
      process: [{ title: 'Enquire', text: 'Share your date and ideas.' }, { title: 'Plan', text: 'We shape the shoot together.' }, { title: 'Receive', text: 'A beautifully edited online gallery.' }],
      aboutTitle: 'Behind the camera', about: (n, l) => `I’m ${n}, a photographer${at(l)} who loves quiet, in-between moments. My aim is simple: images you’ll treasure for decades.`,
      faqs: [['How far in advance should I book?', 'Popular dates go quickly — enquire as early as you can.'], ['When will I receive my photos?', 'Add your typical delivery time here.'], ['Do you travel?', 'Yes — describe your travel areas and costs here.']],
      ctaTitle: ['Let’s create something lasting', 'Is your date available?'], ctaText: 'Send me your date and I’ll reply personally.', statement: () => 'The best photographs feel like memories, not poses.',
    },
  },
  {
    id: 'saas', label: 'SaaS & software', presetId: 'saas',
    keywords: ['saas', 'software', 'app', 'platform', 'startup', 'tool', 'api', 'dashboard', 'ai tool', 'fintech', 'crm', 'automation', 'b2b', 'subscription software'],
    audience: 'Teams and decision-makers evaluating software', goals: ['Explain the product clearly', 'Drive sign-ups and demos', 'Answer objections'], personality: ['clear', 'capable', 'modern'],
    features: ['pricing', 'faq', 'process', 'newsletter'], directions: ['tech', 'minimal', 'bold', 'corporate'], hue: '#3B5BDB',
    art: { hero: 'dashboard', about: 'phone', gallery: ['dashboard', 'phone', 'mesh', 'pattern'] }, cta: { label: 'Start free', page: 'pricing' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Explain the value and drive sign-ups' }, { key: 'features', title: 'Product', purpose: 'Show features in depth' }, { key: 'pricing', title: 'Pricing', purpose: 'Plans and comparison' }, { key: 'blog', title: 'Resources', purpose: 'Guides and updates' }, { key: 'contact', title: 'Contact', purpose: 'Sales and support' }],
    copy: {
      eyebrow: ['New', 'Built for modern teams', 'Try it free'],
      headline: [(n) => `Do more of your best work with ${n}`, () => 'The simpler way to run your workflow', () => 'Less busywork. More progress.'],
      sub: (n) => `${n} brings your work into one clear place — so your team spends less time chasing updates and more time getting things done.`,
      valueTitle: 'Why teams choose us', services: [{ title: 'Everything in one place', text: 'Bring tasks, files and updates together so nothing gets lost.' }, { title: 'Automate the repetitive', text: 'Let routine work run itself with simple automations.' }, { title: 'See what matters', text: 'Clear dashboards show progress at a glance.' }],
      process: [{ title: 'Sign up', text: 'Create your workspace in minutes.' }, { title: 'Connect', text: 'Bring in your team and tools.' }, { title: 'Grow', text: 'Scale with plans that grow with you.' }],
      aboutTitle: 'Built by people who felt the problem', about: (n) => `${n} was created to remove the friction from everyday work. We focus on fast, reliable software that’s genuinely pleasant to use.`,
      faqs: [['Is there a free trial?', 'Describe your trial or free plan here.'], ['Can I cancel anytime?', 'Explain your billing and cancellation terms.'], ['Is my data secure?', 'Describe your security, hosting and privacy practices.']],
      ctaTitle: ['Ready when you are', 'Start building today'], ctaText: 'Create your account in minutes — no credit card required.', statement: () => 'Software should get out of the way.',
    },
  },
  {
    id: 'professional', label: 'Professional services', presetId: 'professional',
    keywords: ['accountant', 'accounting', 'lawyer', 'attorney', 'law firm', 'consultant', 'consulting', 'financial advisor', 'financial planning', 'insurance', 'bookkeeping', 'tax', 'coach', 'business coach', 'hr', 'recruitment', 'advisory'],
    audience: 'Business owners and individuals who need expert advice', goals: ['Establish credibility', 'Generate consultations', 'Explain services simply'], personality: ['authoritative', 'clear', 'approachable'],
    features: ['team', 'process', 'faq', 'booking'], directions: ['corporate', 'minimal', 'editorial', 'elegant'], hue: '#1E3A5F',
    art: { hero: 'skyline', about: 'portrait', gallery: ['skyline', 'architecture', 'portrait', 'pattern'] }, cta: { label: 'Book a consultation', page: 'contact' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Establish credibility and invite a consultation' }, { key: 'services', title: 'Services', purpose: 'Explain each service clearly' }, { key: 'about', title: 'About', purpose: 'Experience, values and team' }, { key: 'blog', title: 'Insights', purpose: 'Articles that show expertise' }, { key: 'contact', title: 'Contact', purpose: 'Consultation requests' }],
    copy: {
      eyebrow: ['Trusted advice', 'Clarity for your next decision', 'Expert guidance'],
      headline: [() => 'Clear advice for confident decisions', (n) => `Expert guidance from ${n}`, (n, l) => `Advice you can rely on${at(l)}`],
      sub: (n) => `${n} helps individuals and businesses navigate complex decisions with practical, honest advice.`,
      valueTitle: 'How we help', services: [{ title: 'Advisory', text: 'Practical guidance tailored to your situation.' }, { title: 'Compliance', text: 'Stay on the right side of the rules without the stress.' }, { title: 'Planning', text: 'Clear plans that support your long-term goals.' }],
      process: [{ title: 'Consultation', text: 'We listen and understand your needs.' }, { title: 'Recommendation', text: 'A clear plan with transparent fees.' }, { title: 'Ongoing support', text: 'We’re here as your situation changes.' }],
      aboutTitle: 'Our approach', about: (n, l) => `${n} is a practice${at(l)} built on straight talking and genuine care. We take time to understand your situation before we advise.`,
      faqs: [['How much does a consultation cost?', 'Explain your consultation fees here.'], ['Do you work with small businesses?', 'Yes — describe the clients you work with.'], ['How quickly can we start?', 'Most clients start within a week of their first consultation.']],
      ctaTitle: ['Let’s talk', 'Get clarity today'], ctaText: 'Book a consultation and get practical next steps.', statement: () => 'Good advice is clear, honest and on your side.',
    },
  },
  {
    id: 'events', label: 'Events & entertainment', presetId: 'events',
    keywords: ['event', 'events', 'festival', 'conference', 'concert', 'wedding venue', 'venue', 'party', 'entertainment', 'dj', 'band', 'theatre', 'expo', 'summit', 'gala', 'event planner'],
    audience: 'Attendees and organisers looking for the next great experience', goals: ['Sell tickets', 'Build excitement', 'Share line-up and schedule'], personality: ['exciting', 'immersive', 'social'],
    features: ['events', 'gallery', 'faq', 'newsletter'], directions: ['cinematic', 'bold', 'artistic', 'editorial'], hue: '#1B1035',
    art: { hero: 'stage', about: 'stage', gallery: ['stage', 'scene', 'portrait', 'mesh'] }, cta: { label: 'Get tickets', page: 'events' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Build hype and sell tickets' }, { key: 'events', title: 'Tickets', purpose: 'Ticket types and checkout' }, { key: 'about', title: 'About', purpose: 'What the event is about' }, { key: 'gallery', title: 'Gallery', purpose: 'Atmosphere from previous events' }, { key: 'faq', title: 'Info', purpose: 'Venue, access and FAQs' }, { key: 'contact', title: 'Contact', purpose: 'Partnerships and enquiries' }],
    copy: {
      eyebrow: ['Tickets on sale', 'Save the date', 'Live'],
      headline: [(n) => `${n} is coming`, () => 'An experience you’ll talk about for years', () => 'Be there when it happens'],
      sub: (n) => `${n} brings people together for unforgettable moments — great music, great company and memories to keep.`,
      valueTitle: 'What to expect', services: [{ title: 'Live performances', text: 'Add your line-up and highlights here.' }, { title: 'Food & drink', text: 'Local vendors, bars and places to relax.' }, { title: 'Good company', text: 'A crowd that came to celebrate.' }],
      process: [{ title: 'Choose your ticket', text: 'Pick the experience that suits you.' }, { title: 'Pay securely', text: 'Instant confirmation by email.' }, { title: 'Show up', text: 'Scan in at the gate and enjoy.' }],
      aboutTitle: 'Why we do this', about: (n) => `${n} started with a simple idea: create the kind of event we’d want to attend. Every detail is planned so you can just enjoy the moment.`,
      faqs: [['Where is the event?', 'Add your venue, address and parking details here.'], ['Is there an age restriction?', 'Describe any age restrictions here.'], ['Can I get a refund?', 'Explain your ticket refund and transfer policy.']],
      ctaTitle: ['Don’t miss out', 'See you there'], ctaText: 'Tickets are limited — secure yours today.', statement: (n) => `${n}: one night, all in.`,
    },
  },
  {
    id: 'travel', label: 'Travel & tourism', presetId: 'guesthouse',
    keywords: ['travel', 'tour', 'tours', 'safari', 'travel agency', 'tour operator', 'adventure', 'excursions', 'holiday', 'trips', 'tourism', 'shuttle', 'car hire', 'game drive'],
    audience: 'Travellers planning trips and experiences', goals: ['Showcase destinations and tours', 'Take bookings and enquiries', 'Inspire wanderlust'], personality: ['adventurous', 'knowledgeable', 'inspiring'],
    features: ['booking', 'gallery', 'listings', 'faq'], directions: ['cinematic', 'editorial', 'warm', 'luxury'], hue: '#0F5257',
    art: { hero: 'mountain', about: 'plane', gallery: ['mountain', 'beach', 'plane', 'scene'] }, cta: { label: 'Plan your trip', page: 'contact' },
    pages: [{ key: 'home', title: 'Home', purpose: 'Inspire and capture trip enquiries' }, { key: 'destinations', title: 'Tours', purpose: 'Featured tours and destinations' }, { key: 'about', title: 'About', purpose: 'Why travel with us' }, { key: 'gallery', title: 'Gallery', purpose: 'Inspiring imagery' }, { key: 'book', title: 'Book', purpose: 'Book tours online' }, { key: 'contact', title: 'Enquire', purpose: 'Custom trip requests' }],
    copy: {
      eyebrow: ['Tours & experiences', 'Explore further', 'Tailor-made travel'],
      headline: [(n, l) => `Discover the best of ${l || 'Southern Africa'}`, () => 'Journeys worth remembering', (n) => `Travel further with ${n}`],
      sub: (n) => `${n} plans memorable trips and guided experiences — taking care of the details so you can enjoy every moment.`,
      valueTitle: 'Ways to travel', services: [{ title: 'Guided tours', text: 'Small-group experiences led by knowledgeable local guides.' }, { title: 'Tailor-made trips', text: 'Itineraries designed around your interests and budget.' }, { title: 'Transfers & logistics', text: 'Reliable transport and arrangements from start to finish.' }],
      process: [{ title: 'Tell us your dream', text: 'Where, when and what you love.' }, { title: 'Get your itinerary', text: 'A clear plan and quote.' }, { title: 'Go', text: 'Travel with support every step of the way.' }],
      aboutTitle: 'Travel, thoughtfully planned', about: (n, l) => `${n} is a travel company${at(l)} that believes the best trips are personal. We plan carefully so you can travel freely.`,
      faqs: [['Can you customise a tour?', 'Yes — every trip can be adapted to your group and interests.'], ['What is included in the price?', 'Describe what each tour includes here.'], ['What is your cancellation policy?', 'Explain your deposit and cancellation terms.']],
      ctaTitle: ['Where to next?', 'Start planning'], ctaText: 'Tell us where you’d like to go — we’ll plan the rest.', statement: () => 'The world is big. Let’s go see it.',
    },
  },
];

export const industryById = (id: string) => INDUSTRIES.find((i) => i.id === id) ?? INDUSTRIES.find((i) => i.id === 'professional')!;
