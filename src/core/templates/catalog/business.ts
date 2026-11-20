import { PREMIUM_CSS, about, bento, blog, booking, collection, contact, countdown, cta, defineTemplate, faq, features, footer, gallery, header, hero, image, logos, marquee, nav, newsletter, page, photo, pricing, products, quotes, stats, team, text, theme } from '../dsl';

// ============ BUSINESS & CORPORATE ============
export const meridian = defineTemplate({
  id: 'meridian', name: 'Meridian', tagline: 'Strategy & management consulting', category: 'Business & Corporate',
  description: 'A confident, editorial site for consulting and advisory firms — numbered services, insight articles and a clear path to a first conversation.',
  industries: ['Consulting', 'Advisory', 'Corporate'], styles: ['Editorial', 'Classic'], keywords: ['consulting', 'consultant', 'advisory', 'strategy', 'management', 'corporate', 'business'],
  features: ['blog', 'forms', 'newsletter'], defaultName: 'Meridian Advisory', featured: true, popularity: 92, addedAt: '2026-09-02',
  palette: ['#0F1B2D', '#1F3A5F', '#C8B48A', '#F3EFE7', '#B8913A'],
  theme: theme({ primary: '#0F1B2D', accent: '#B8913A', background: '#FBFAF7', surface: '#F1ECE2', text: '#0F1B2D', headingFont: 'Fraunces', bodyFont: 'Inter Tight', radius: 'sm' }),
  globalStyles: { buttonStyle: 'sharp', headingScale: 1.08, sectionSpacing: 1.1 },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Book a consultation', '/contact'] }),
      hero({ layout: 'editorial', eyebrow: 'Strategy · Operations · Growth', title: 'Clarity for the decisions that shape your business.', sub: '{{name}} helps leadership teams{{at}} turn complex problems into confident, measurable plans — and stays to see them delivered.', primary: ['Book a consultation', '/contact'], secondary: ['Our approach', '/services'], image: photo('1477959858617-67f85cf4f1df', 1600) }),
      logos(['Northwind', 'Atlas Mining', 'Kestrel Bank', 'Lumen Health', 'Cape Freight'], 'Advising leaders at'),
      features({ variant: 'numbered', eyebrow: 'What we do', title: 'Four ways we create value', sub: 'Senior advisers, practical frameworks and an obsession with execution.', items: [['01', 'Corporate strategy', 'Where to play and how to win — portfolio choices, market entry and long-range planning.'], ['02', 'Operational excellence', 'Leaner processes, smarter cost structures and teams that deliver on time.'], ['03', 'Transformation', 'Change programmes that people actually adopt, with clear milestones and governance.'], ['04', 'Mergers & acquisitions', 'Due diligence, valuation support and post-merger integration.']] }),
      stats([['18', 'Years advising'], ['240+', 'Engagements'], ['R4.2bn', 'Value unlocked'], ['94%', 'Repeat clients']], { variant: 'divided' }, { bg: 'dark' }),
      about({ variant: 'overlap', eyebrow: 'Why {{name}}', title: 'Senior attention, every engagement', text: 'Every project is led by a partner from the first workshop to the final board report. No hand-offs to junior teams, no generic decks — just thinking built around your business.', image: photo('1488972685288-c3fd157d7c7a', 1600), cta: ['Meet the partners', '/about'] }),
      quotes([['They challenged our assumptions in the best possible way. Six months on, margins are up four points.', 'Sipho Ndlovu', 'CEO, Cape Freight'], ['Practical, rigorous and refreshingly honest. The best advisory relationship we have had.', 'Anne-Marie Botha', 'CFO, Lumen Health']], { variant: 'spotlight' }, { bg: 'muted' }),
      blog('Latest insights', 3),
      cta({ variant: 'split', title: 'Let’s talk about what’s next.', text: 'A 30-minute call, no obligation — just clear thinking on your situation.', button: ['Book a consultation', '/contact'] }, { bg: 'primary' }),
      footer({ tagline: 'Independent strategy and management consulting.', socials: ['LinkedIn', 'X'] }),
    ]),
    page('Services', '/services', [
      nav({ cta: ['Book a consultation', '/contact'] }),
      header('How we help', 'From boardroom strategy to the operational detail that makes it real.', { layout: 'editorial', eyebrow: 'Services' }, { bg: 'default' }),
      features({ variant: 'list', title: 'Advisory services', items: [['◆', 'Strategy reviews', 'A rapid, evidence-led review of where you stand and the options ahead.'], ['◆', 'Operating model design', 'Structures, roles and decision rights that fit your strategy.'], ['◆', 'Cost & performance', 'Targeted savings without hurting growth or culture.'], ['◆', 'Board & investor support', 'Independent analysis for boards, funders and shareholders.']] }),
      features({ variant: 'numbered', eyebrow: 'Our approach', title: 'How an engagement works', items: [['01', 'Diagnose', 'Interviews, data and site visits to understand the real problem.'], ['02', 'Design', 'Options, trade-offs and a recommended path, built with your team.'], ['03', 'Deliver', 'Hands-on support to implement, measure and adjust.']] }, { bg: 'muted' }),
      faq([['How are engagements priced?', 'Fixed-fee proposals agreed upfront, with clear deliverables and milestones.'], ['Do you work with smaller companies?', 'Yes — around a third of our clients are owner-managed businesses.'], ['How quickly can you start?', 'Most engagements begin within two to three weeks of agreement.']]),
      footer({ tagline: 'Independent strategy and management consulting.', socials: ['LinkedIn', 'X'] }),
    ]),
    page('About', '/about', [
      nav({ cta: ['Book a consultation', '/contact'] }),
      header('Built on judgement', 'A partnership of former executives and strategists.', { layout: 'editorial', eyebrow: 'About' }, { bg: 'default' }),
      about({ variant: 'banner', eyebrow: 'Our story', title: 'Founded to do consulting differently', text: '{{name}} was founded by three partners who had spent years on both sides of the table. We believed advice should be practical, honest and accountable to results — and we built a firm around that idea.', image: photo('1514565131-fce0801e5785', 1600) }),
      team([['Thabo Mokoena', 'Managing Partner'], ['Claire van der Merwe', 'Partner, Operations'], ['Rajesh Pillay', 'Partner, M&A'], ['Lerato Khumalo', 'Principal']], 'Partners & principals', { bg: 'muted' }),
      footer({ tagline: 'Independent strategy and management consulting.', socials: ['LinkedIn', 'X'] }),
    ]),
    page('Insights', '/blog', [
      nav({ cta: ['Book a consultation', '/contact'] }),
      header('Insights', 'Perspectives on strategy, operations and leadership.', { eyebrow: 'Journal' }),
      blog('All articles', 9),
      newsletter('The Meridian Brief', 'One thoughtful email a month for leaders. No spam, ever.', 'Subscribe', { bg: 'muted' }),
      footer({ tagline: 'Independent strategy and management consulting.', socials: ['LinkedIn', 'X'] }),
    ]),
    page('Contact', '/contact', [
      nav(),
      contact({ title: 'Start a conversation', text: 'Tell us a little about your organisation and what you are working on. A partner will respond within one business day.', fields: [['Name', 'text', true], ['Company', 'text', true], ['Email', 'email', true], ['How can we help?', 'textarea', true]], submit: 'Request a call', form: 'Consultation request' }),
      footer({ tagline: 'Independent strategy and management consulting.', socials: ['LinkedIn', 'X'] }),
    ]),
  ],
  posts: [
    { title: 'Five questions every board should ask about strategy', excerpt: 'A simple checklist to pressure-test your plan before the next board meeting.', content: 'Strategy is a set of choices. In this article we share the five questions we ask every board we work with.\n\n1. What are we choosing not to do?\n2. Where will growth really come from?\n3. What has to be true for this to work?\n4. How will we know early if it isn’t?\n5. Who owns each outcome?', cover: photo('1541336032412-2048a678540d', 1000), author: 'Thabo Mokoena', category: 'Strategy' },
    { title: 'Cost cutting without cutting growth', excerpt: 'How to find savings that make the business stronger, not weaker.', content: 'Across-the-board cuts rarely work. The best cost programmes are targeted, transparent and tied to strategy.', cover: photo('1527576539890-dfa815648363', 1000), author: 'Claire van der Merwe', category: 'Operations' },
    { title: 'What makes integrations succeed', excerpt: 'Lessons from twenty post-merger integrations.', content: 'The deal is the easy part. Integration is where value is won or lost — and culture matters as much as systems.', cover: 'art:mesh:post3', author: 'Rajesh Pillay', category: 'M&A' },
  ],
});

export const ledger = defineTemplate({
  id: 'ledger', name: 'Ledger', tagline: 'Accounting, tax & bookkeeping', category: 'Business & Corporate',
  description: 'A clean, trustworthy site for accountants and bookkeepers with transparent monthly packages, a free-consultation booking and plain-language FAQs.',
  industries: ['Accounting', 'Tax', 'Bookkeeping', 'Finance'], styles: ['Minimal', 'Tech'], keywords: ['accountant', 'accounting', 'tax', 'bookkeeping', 'payroll', 'finance', 'sars', 'audit'],
  features: ['pricing', 'bookings', 'forms'], defaultName: 'Ledger & Co', popularity: 78, addedAt: '2026-09-10',
  palette: ['#0B3B2E', '#127A5B', '#BFE6D6', '#EEF8F3', '#F2B33D'],
  theme: theme({ primary: '#0B3B2E', accent: '#127A5B', background: '#FFFFFF', surface: '#EFF7F3', text: '#10221C', headingFont: 'Manrope', bodyFont: 'Manrope', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1, sectionSpacing: 1 },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Free consultation', '/book'] }),
      hero({ layout: 'centered', eyebrow: 'Registered tax practitioners', title: 'Accounting that gives you your evenings back.', sub: 'Bookkeeping, tax returns, payroll and advice for small businesses{{at}} — one fixed monthly fee, no surprises.', primary: ['Book a free consultation', '/book'], secondary: ['See pricing', '/pricing'], image: 'art:dashboard:hero' }),
      stats([['600+', 'Businesses supported'], ['15 yrs', 'In practice'], ['48 h', 'Average turnaround'], ['0', 'Missed SARS deadlines']], { variant: 'cards' }),
      features({ variant: 'cards', eyebrow: 'Services', title: 'Everything your finances need', items: [['📒', 'Monthly bookkeeping', 'Reconciled accounts and clear monthly reports in Xero or Sage.'], ['🧾', 'Tax & VAT', 'Income tax, provisional tax and VAT returns submitted on time, every time.'], ['👥', 'Payroll', 'Payslips, EMP201s, UIF and IRP5s handled for teams of any size.'], ['📈', 'Advisory', 'Cash-flow forecasts, budgets and a sounding board when it matters.']] }, { bg: 'muted' }),
      about({ eyebrow: 'Why us', title: 'Real people who know your numbers', text: 'You get a dedicated accountant who answers the phone, explains things in plain language and spots problems before they become expensive.', image: 'art:portrait:about', shape: 'circle', cta: ['About the practice', '/about'] }),
      quotes([['Switching to {{name}} was the best decision we made this year. Our books are finally up to date.', 'Naledi Dube', 'Owner, Bloom Florists'], ['Responsive, accurate and genuinely helpful. They saved us more than their fee in the first quarter.', 'Pieter Swart', 'Director, Swart Engineering'], ['I no longer dread tax season.', 'Aisha Patel', 'Freelance designer']], { variant: 'cards' }),
      cta({ variant: 'boxed', title: 'Get a fixed quote in 24 hours', text: 'Tell us about your business and we’ll recommend the right package.', button: ['Book a free consultation', '/book'] }),
      footer({ variant: 'columns', tagline: 'Registered tax practitioners and bookkeepers.', socials: ['LinkedIn', 'Facebook'] }),
    ]),
    page('Pricing', '/pricing', [
      nav({ variant: 'floating', cta: ['Free consultation', '/book'] }),
      header('Simple, fixed monthly pricing', 'Choose a package. Change or cancel any time.', { eyebrow: 'Pricing' }),
      pricing({ plans: [
        { name: 'Sole trader', price: 'R1,250', period: '/month', features: ['Monthly bookkeeping', 'Annual income tax return', 'Provisional tax', 'Email support'] },
        { name: 'Small business', price: 'R2,950', period: '/month', features: ['Everything in Sole trader', 'VAT returns', 'Payroll up to 10 staff', 'Annual financial statements', 'Quarterly review call'], featured: true },
        { name: 'Growing company', price: 'R5,500', period: '/month', features: ['Everything in Small business', 'Payroll up to 40 staff', 'Management accounts', 'Cash-flow forecasting', 'Dedicated accountant'] },
      ] }),
      faq([['Is there a contract?', 'No long-term contracts — packages run month to month.'], ['Can you take over from my current accountant?', 'Yes. We handle the hand-over, including requesting records and SARS access.'], ['Which software do you use?', 'We work in Xero, Sage and QuickBooks, and can help you choose.']], 'Pricing questions', { bg: 'muted' }),
      footer({ tagline: 'Registered tax practitioners and bookkeepers.', socials: ['LinkedIn', 'Facebook'] }),
    ]),
    page('About', '/about', [
      nav({ variant: 'floating', cta: ['Free consultation', '/book'] }),
      header('A practice built on trust', 'Small enough to know you, experienced enough to help you grow.', { eyebrow: 'About' }),
      team([['Zanele Mthembu', 'CA(SA), Founder'], ['Johan Pretorius', 'Tax Practitioner'], ['Priya Naidoo', 'Senior Bookkeeper'], ['Kyle Adams', 'Payroll Specialist']]),
      footer({ tagline: 'Registered tax practitioners and bookkeepers.', socials: ['LinkedIn', 'Facebook'] }),
    ]),
    page('Book', '/book', [
      nav({ variant: 'floating' }),
      booking('Book a free 30-minute consultation', 'appointment', 'Choose a time that suits you — online or at our offices.'),
      contact({ title: 'Prefer to email?', text: 'Send us your questions and we’ll reply within one working day.' }, { bg: 'muted' }),
      footer({ tagline: 'Registered tax practitioners and bookkeepers.', socials: ['LinkedIn', 'Facebook'] }),
    ]),
  ],
  navExclude: ['/book'],
  business: { services: [
    { name: 'Free consultation', description: 'A 30-minute introduction to understand your business.', kind: 'appointment', duration: 30, price: 0, deposit: 0, capacity: 1, staffIds: [], schedule: [], bufferMinutes: 15, active: true },
    { name: 'Tax planning session', description: 'One-hour planning session with a tax practitioner.', kind: 'appointment', duration: 60, price: 950, deposit: 0, capacity: 1, staffIds: [], schedule: [], bufferMinutes: 15, active: true },
  ] },
});

export const northgate = defineTemplate({
  id: 'northgate', name: 'Northgate', tagline: 'Law firm & legal practice', category: 'Business & Corporate',
  description: 'A dignified dark-and-gold site for attorneys: practice areas, partner profiles and a confidential enquiry form.',
  industries: ['Law', 'Legal', 'Attorneys'], styles: ['Luxury', 'Dark', 'Classic'], keywords: ['law', 'lawyer', 'attorney', 'attorneys', 'legal', 'firm', 'litigation', 'conveyancing'],
  features: ['forms'], defaultName: 'Northgate Attorneys', premium: true, popularity: 71, addedAt: '2026-08-21',
  palette: ['#0E0E10', '#26262B', '#9C8A64', '#EDE7DA', '#C2A36B'],
  theme: theme({ primary: '#111114', accent: '#C2A36B', background: '#FAF8F4', surface: '#EFEAE0', text: '#141416', headingFont: 'Cormorant Garamond', bodyFont: 'Manrope', radius: 'none' }),
  globalStyles: { buttonStyle: 'sharp', headingScale: 1.2, sectionSpacing: 1.2, customCss: '& .ewd-h1,& .ewd-h2{font-weight:500} & .ewd-eyebrow{letter-spacing:.3em}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'dark', cta: ['Confidential enquiry', '/contact'] }),
      hero({ layout: 'cover', eyebrow: 'Attorneys · Notaries · Conveyancers', title: 'Counsel you can rely on when it matters most.', sub: 'For over three decades, {{name}} has represented families and businesses{{at}} with discretion, rigour and resolve.', primary: ['Speak to an attorney', '/contact'], secondary: ['Practice areas', '/practice-areas'], image: photo('1496588152823-86ff7695e68f', 1600) }, { full: true }),
      features({ variant: 'minimal', eyebrow: 'Practice areas', title: 'Focused expertise', items: [['§', 'Commercial law', 'Contracts, shareholder agreements and company secretarial work.'], ['§', 'Litigation', 'Robust representation in the High Court and Magistrates’ Courts.'], ['§', 'Property & conveyancing', 'Transfers, bonds and sectional title, handled efficiently.'], ['§', 'Family & estates', 'Divorce, wills, trusts and estate administration with care.']] }),
      stats([['32', 'Years of practice'], ['12', 'Attorneys'], ['3,000+', 'Matters concluded']], { variant: 'divided' }, { bg: 'dark' }),
      about({ eyebrow: 'Our philosophy', title: 'Quiet confidence. Uncompromising standards.', text: 'We take on fewer matters so that each receives partner-level attention. Our clients value clear advice, honest assessments of risk and a firm that answers the phone.', image: photo('1531591022136-eb8b0da1e6d0', 1600), side: 'right', shape: 'portrait' }),
      quotes([['Measured, meticulous and always one step ahead. We would not trust our affairs to anyone else.', 'Managing Director', 'Listed property group']], { variant: 'spotlight', avatars: false }, { bg: 'muted' }),
      cta({ variant: 'center', title: 'All enquiries are treated in strict confidence.', button: ['Make an enquiry', '/contact'] }, { bg: 'dark' }),
      footer({ variant: 'columns', tagline: 'Attorneys, notaries and conveyancers.', socials: ['LinkedIn'] }),
    ]),
    page('Practice areas', '/practice-areas', [
      nav({ variant: 'dark', cta: ['Confidential enquiry', '/contact'] }),
      header('Practice areas', 'Comprehensive legal services for private and corporate clients.', { layout: 'cover', image: photo('1574848296471-28f79a036f79', 1000) }),
      features({ variant: 'list', title: 'Corporate & commercial', items: [['—', 'Company formation & governance', 'Incorporation, MOIs and board advisory.'], ['—', 'Commercial contracts', 'Drafting and negotiating supply, service and licensing agreements.'], ['—', 'Employment law', 'Contracts, disciplinary processes and CCMA representation.']] }),
      features({ variant: 'list', title: 'Private client', items: [['—', 'Wills & estate planning', 'Protect your family with a properly structured estate.'], ['—', 'Divorce & family law', 'Sensitive guidance through difficult transitions.'], ['—', 'Property transfers', 'Residential and commercial conveyancing from offer to registration.']] }, { bg: 'muted' }),
      footer({ tagline: 'Attorneys, notaries and conveyancers.', socials: ['LinkedIn'] }),
    ]),
    page('Attorneys', '/attorneys', [
      nav({ variant: 'dark', cta: ['Confidential enquiry', '/contact'] }),
      header('Our attorneys', 'Experienced practitioners, admitted in the High Court of South Africa.'),
      team([['Advocate M. Dlamini', 'Senior Partner'], ['Elise Fourie', 'Partner — Property'], ['Daniel Govender', 'Partner — Litigation'], ['Nomsa Zulu', 'Associate — Family Law']], ''),
      footer({ tagline: 'Attorneys, notaries and conveyancers.', socials: ['LinkedIn'] }),
    ]),
    page('Contact', '/contact', [
      nav({ variant: 'dark' }),
      contact({ title: 'Confidential enquiry', text: 'Please give a brief outline of your matter. An attorney will contact you within one business day. Submitting this form does not create an attorney-client relationship.', fields: [['Full name', 'text', true], ['Email', 'email', true], ['Phone', 'tel', true], ['Area of law', 'text', false], ['Brief description', 'textarea', true]], submit: 'Submit enquiry', form: 'Legal enquiry' }),
      footer({ tagline: 'Attorneys, notaries and conveyancers.', socials: ['LinkedIn'] }),
    ]),
  ],
});

// ============ REAL ESTATE ============
const PROPERTY_FIELDS = [
  { key: 'title', label: 'Title', type: 'text' as const }, { key: 'image', label: 'Photo', type: 'image' as const }, { key: 'price', label: 'Price', type: 'number' as const },
  { key: 'type', label: 'Type', type: 'select' as const, options: ['House', 'Apartment', 'Townhouse', 'Penthouse', 'Plot'] }, { key: 'status', label: 'Status', type: 'select' as const, options: ['For sale', 'To rent', 'Sold'] },
  { key: 'beds', label: 'Bedrooms', type: 'number' as const }, { key: 'baths', label: 'Bathrooms', type: 'number' as const }, { key: 'area', label: 'Suburb', type: 'text' as const }, { key: 'description', label: 'Description', type: 'longtext' as const },
];
const prop = (title: string, type: string, status: string, price: number, beds: number, baths: number, area: string, img: string, description: string) => ({ title, type, status, price, beds, baths, area, image: img, description });

export const keystone = defineTemplate({
  id: 'keystone', name: 'Keystone', tagline: 'Estate agency with live listings', category: 'Real Estate',
  description: 'A premium agency site with cinematic architecture photography, filterable property listings, seller and buyer journeys, agent profiles and a free valuation request.',
  industries: ['Estate agents', 'Property sales', 'Realtors'], styles: ['Luxury', 'Minimal'], keywords: ['real estate', 'estate agent', 'property', 'properties', 'realtor', 'homes', 'listings', 'houses for sale'],
  features: ['listings', 'forms', 'newsletter'], defaultName: 'Keystone Properties', featured: true, popularity: 94, addedAt: '2026-11-20',
  palette: ['#15191A', '#2E3B3A', '#C9C1AF', '#F5F2EC', '#A88A5C'],
  theme: theme({ primary: '#15191A', accent: '#A88A5C', background: '#FFFFFF', surface: '#F5F2EC', text: '#15191A', headingFont: 'Playfair Display', bodyFont: 'Manrope', radius: 'sm' }),
  globalStyles: { buttonStyle: 'solid', headingScale: 1.08, customCss: PREMIUM_CSS + '& .ewd-h1{font-weight:500;letter-spacing:-.02em}& .ewd-citem{transition:transform .5s cubic-bezier(.2,.7,.2,1),box-shadow .5s}& .ewd-citem:hover{transform:translateY(-6px);box-shadow:0 30px 60px -34px rgba(21,25,26,.45)}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Free valuation', '/valuation'] }),
      hero({ layout: 'cover', eyebrow: 'Residential sales & rentals{{at}}', title: 'Homes worth coming home to.', sub: 'Hand-picked properties, honest advice and agents who know every street.', primary: ['View properties', '/properties'], secondary: ['What’s my home worth?', '/valuation'], image: photo('1748063578185-3d68121b11ff', 2200) }, { full: true }),
      collection('properties', 'New to market', { sub: 'A selection of homes listed this month.', layout: 'grid', enquiry: true }, { pad: 'xl' }),
      about({ variant: 'split', eyebrow: 'Selling with us', title: 'Marketing that makes buyers stop scrolling.', text: 'Architectural photography, video walk-throughs and targeted campaigns put your home in front of serious buyers — and our negotiators work to get you the best possible price.', image: photo('1758565811176-ccd94357a844', 1400, 1100), side: 'right', cta: ['Request a valuation', '/valuation'] }, { bg: 'muted', pad: 'xl' }),
      features({ variant: 'numbered', eyebrow: 'How we work', title: 'From valuation to keys', items: [['', 'Valuation', 'An honest, data-backed price for your home.'], ['', 'Presentation', 'Styling advice, photography and video.'], ['', 'Marketing', 'Portals, social and our buyer database.'], ['', 'Transfer', 'We stay with you until registration.']] }),
      gallery({ variant: 'grid', title: 'Spaces we’ve loved', images: [[photo('1758565810954-7c97ad680715', 1200)], [photo('1706808849780-7a04fbac83ef', 1200)], [photo('1781794902242-f8578908d640', 1200)]] }, { pad: 'md' }),
      newsletter('New listings, first', 'Get matching properties in your inbox before they reach the portals.', 'Get alerts', { bg: 'dark' }),
      footer({ tagline: 'Residential sales and rentals.', socials: ['Instagram', 'Facebook', 'LinkedIn'] }),
    ]),
    page('Properties', '/properties', [
      nav({ variant: 'floating', cta: ['Free valuation', '/valuation'] }),
      header('Properties', 'Search our current homes for sale and to rent.', { layout: 'cover', image: photo('1580587771525-78b9dba3b914', 2000), eyebrow: 'Listings' }),
      collection('properties', 'All properties', { layout: 'grid', filter: 'type', filters: true, enquiry: true }),
      footer({ tagline: 'Residential sales and rentals.', socials: ['Instagram', 'Facebook', 'LinkedIn'] }),
    ]),
    page('Sell', '/sell', [
      nav({ variant: 'floating', cta: ['Free valuation', '/valuation'] }),
      header('Sell with confidence', 'A clear plan, a fair price and regular updates.', { layout: 'split', image: photo('1758448756207-54505680d130', 1400), eyebrow: 'Sellers' }),
      bento({ items: [['Professional photography', 'Every listing shot by an architectural photographer.', photo('1783125127199-860da9744dcc', 1400), 'large'], ['Video walk-throughs', 'Let buyers tour your home online.', photo('1670589953882-b94c9cb380f5', 900), 'tall'], ['Weekly reports', 'Viewings, feedback and interest — every Friday.', '', 'small'], ['Qualified buyers', 'We check finance before viewings.', '', 'small']] }),
      cta({ variant: 'center', title: 'Find out what your home is worth', button: ['Book a free valuation', '/valuation'] }, { bg: 'muted' }),
      footer({ tagline: 'Residential sales and rentals.', socials: ['Instagram', 'Facebook', 'LinkedIn'] }),
    ]),
    page('Agents', '/agents', [
      nav({ variant: 'floating', cta: ['Free valuation', '/valuation'] }),
      header('Our agents', 'Local experts who live where they sell.'),
      team([['Michelle Venter', 'Principal Agent', photo('1496203695688-3b8985780d6a', 800, 1000)], ['Sizwe Ntuli', 'Sales Agent', photo('1587397845856-e6cf49176c70', 800, 1000)], ['Ruth Isaacs', 'Rentals Manager', photo('1517462964-21fdcec3f25b', 800, 1000)], ['Ethan Cloete', 'Sales Agent', photo('1576558656222-ba66febe3dec', 800, 1000)]], ''),
      footer({ tagline: 'Residential sales and rentals.', socials: ['Instagram', 'Facebook', 'LinkedIn'] }),
    ]),
    page('Valuation', '/valuation', [
      nav({ variant: 'floating' }),
      contact({ title: 'Request a free valuation', text: 'Find out what your home is worth in today’s market. An agent will visit at a time that suits you.', fields: [['Name', 'text', true], ['Email', 'email', true], ['Phone', 'tel', true], ['Property address', 'text', true], ['Anything we should know?', 'textarea', false]], submit: 'Request valuation', form: 'Valuation request' }),
      footer({ tagline: 'Residential sales and rentals.', socials: ['Instagram', 'Facebook', 'LinkedIn'] }),
    ]),
  ],
  business: { collections: [{ name: 'Properties', slug: 'properties', fields: PROPERTY_FIELDS, items: [
    prop('Light-filled family home', 'House', 'For sale', 2895000, 4, 3, 'Belgravia', photo('1783125127199-860da9744dcc', 1200, 900), 'A generous family home with open-plan living, a chef’s kitchen and a garden with pool.'),
    prop('Garden villa', 'House', 'For sale', 3450000, 4, 3, 'Royldene', photo('1758448756207-54505680d130', 1200, 900), 'Floor-to-ceiling glass opening onto a landscaped garden.'),
    prop('Executive townhouse', 'Townhouse', 'For sale', 1950000, 3, 2, 'Hadison Park', photo('1721815693498-cc28507c0ba2', 1200, 900), 'Modern finishes, double garage and a sunny patio for entertaining.'),
    prop('Modern loft', 'Apartment', 'To rent', 14500, 1, 1, 'City centre', photo('1758565811176-ccd94357a844', 1200, 900), 'Double-volume loft close to restaurants and offices.'),
    prop('Poolside residence', 'House', 'For sale', 4750000, 5, 4, 'Riverside', photo('1706808849780-7a04fbac83ef', 1200, 900), 'Resort-style living with a heated pool and outdoor kitchen.'),
    prop('Country plot', 'Plot', 'For sale', 690000, 0, 0, 'Kimberley North', photo('1587024991139-2fa513c1df33', 1200, 900), 'Level 1,200 m² plot with open views — ready for your build.'),
  ] }] },
});

export const havenLettings = defineTemplate({
  id: 'haven-lettings', name: 'Haven Lettings', tagline: 'Rentals & property management', category: 'Real Estate',
  description: 'A friendly rentals and property-management site: browse homes to rent, landlord packages and a quick tenant application.',
  industries: ['Rentals', 'Property management', 'Letting agents'], styles: ['Warm', 'Playful'], keywords: ['rental', 'rentals', 'to let', 'letting', 'property management', 'landlord', 'tenant', 'apartments'],
  features: ['listings', 'pricing', 'forms'], defaultName: 'Haven Lettings', popularity: 64, addedAt: '2026-10-12',
  palette: ['#23324A', '#3E6E8E', '#F6C9A8', '#FFF6EE', '#E86F51'],
  theme: theme({ primary: '#23324A', accent: '#E86F51', background: '#FFFCF8', surface: '#FFF0E4', text: '#23324A', headingFont: 'DM Serif Display', bodyFont: 'DM Sans', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill' },
  pages: [
    page('Home', '/', [
      nav({ cta: ['List your property', '/landlords'] }),
      hero({ layout: 'split', eyebrow: 'Homes to rent{{at}}', title: 'Renting made refreshingly easy.', sub: 'Quality homes, fair leases and a team that actually fixes things. Browse rentals or let us look after your property.', primary: ['Find a rental', '/rentals'], secondary: ['For landlords', '/landlords'], image: photo('1605276374104-dee2a0ed3cd6', 1600), shape: 'arch' }),
      features({ variant: 'cards', title: 'Why tenants and landlords choose us', items: [['🔑', 'Vetted homes', 'Every property inspected before it is listed.'], ['🛠', '24-hour maintenance', 'Log a request online and track it to completion.'], ['📄', 'Digital leases', 'Apply, sign and pay your deposit online.']] }, { bg: 'muted' }),
      collection('rentals', 'Available now', { layout: 'grid', enquiry: true }),
      cta({ variant: 'split', title: 'Own a rental property?', text: 'Full management from 8% of rent — tenant placement, collections and maintenance included.', button: ['See landlord packages', '/landlords'] }, { bg: 'primary' }),
      footer({ variant: 'compact', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Rentals', '/rentals', [
      nav({ cta: ['List your property', '/landlords'] }),
      header('Homes to rent', 'Filter by type and enquire in one click.'),
      collection('rentals', 'All rentals', { filter: 'type', filters: true, enquiry: true }),
      footer({ variant: 'compact', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Landlords', '/landlords', [
      nav(),
      header('Property management for landlords', 'Choose the level of help you need.'),
      pricing({ plans: [
        { name: 'Tenant placement', price: '1 month', period: 'rent, once-off', features: ['Marketing & viewings', 'Credit & reference checks', 'Lease & ingoing inspection'], cta: ['Get started', '/contact'] },
        { name: 'Full management', price: '8%', period: 'of monthly rent', features: ['Everything in placement', 'Rent collection & statements', 'Maintenance co-ordination', 'Routine inspections', 'Arrears management'], featured: true, cta: ['Get started', '/contact'] },
      ] }),
      faq([['How quickly can you find a tenant?', 'Most homes are let within 2–3 weeks.'], ['Do you handle deposits?', 'Yes, deposits are held in an interest-bearing trust account as required by law.']], 'Landlord FAQs', { bg: 'muted' }),
      footer({ variant: 'compact', socials: ['Instagram', 'Facebook'] }),
    ]),
    page('Contact', '/contact', [
      nav(),
      contact({ title: 'Talk to our team', text: 'Tenants, landlords or just curious — we’d love to help.', fields: [['Name', 'text', true], ['Email', 'email', true], ['Phone', 'tel', false], ['I am a…', 'text', false], ['Message', 'textarea', true]] }),
      footer({ variant: 'compact', socials: ['Instagram', 'Facebook'] }),
    ]),
  ],
  business: { collections: [{ name: 'Rentals', slug: 'rentals', fields: PROPERTY_FIELDS, items: [
    prop('Sunny two-bed flat', 'Apartment', 'To rent', 8500, 2, 1, 'Monument Heights', photo('1618221195710-dd6b41faaea6', 1000), 'Bright apartment with balcony and secure parking.'),
    prop('Family home with garden', 'House', 'To rent', 15500, 3, 2, 'Southridge', photo('1628624747186-a941c476b7ef', 1000), 'Pet-friendly home close to schools.'),
    prop('Studio near campus', 'Apartment', 'To rent', 5200, 1, 1, 'Belgravia', photo('1618220179428-22790b461013', 1000), 'Ideal for students, Wi-Fi included.'),
    prop('Duplex townhouse', 'Townhouse', 'To rent', 11800, 3, 2, 'Hillcrest', photo('1486718448742-163732cd1544', 1000), 'Modern duplex in a quiet complex with pool.'),
  ] }] },
});

export const atelierEstates = defineTemplate({
  id: 'atelier-estates', name: 'Atelier Estates', tagline: 'Luxury residential developments', category: 'Real Estate',
  description: 'A gallery-like showcase for luxury developments: residence types in a bento grid, architectural imagery and register-your-interest.',
  industries: ['Developers', 'Luxury property', 'New builds'], styles: ['Minimal', 'Luxury', 'Editorial'], keywords: ['development', 'developer', 'luxury', 'residences', 'apartments', 'off-plan', 'estate'],
  features: ['gallery', 'forms', 'newsletter'], defaultName: 'Atelier Residences', premium: true, popularity: 69, addedAt: '2026-11-04',
  palette: ['#151515', '#5B5B57', '#D8D2C6', '#F2EFE9', '#8C7B62'],
  theme: theme({ primary: '#151515', accent: '#151515', background: '#F7F5F1', surface: '#ECE8E0', text: '#151515', headingFont: 'Italiana', bodyFont: 'Jost', radius: 'none' }),
  globalStyles: { buttonStyle: 'outline', headingScale: 0.88, sectionSpacing: 1.25, customCss: '& .ewd-h1,& .ewd-h2,& .ewd-brand{text-transform:uppercase;letter-spacing:.04em;font-weight:400}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'minimal', cta: ['Register interest', '/register'] }),
      hero({ layout: 'minimal', eyebrow: 'Now selling · Phase one', title: 'A quieter way to live', sub: 'Forty-two residences framed by gardens and light{{at}}. Completion 2027.', primary: ['Register interest', '/register'], secondary: ['The residences', '/residences'] }, { pad: 'xl' }),
      { type: 'image', props: { src: photo('1615406020658-6c4b805f1f30', 1600), alt: '', caption: '', width: 'full' }, style: { paddingY: 'none' } },
      text('A place designed around how you live', 'Every residence at {{name}} has been shaped by natural light, cross-ventilation and views across mature gardens. Materials are honest and enduring: limestone, oak and bronze.', { align: 'center', width: 'narrow', pad: 'xl' }),
      bento({ title: 'The residences', items: [['Garden suites', 'One and two bedrooms opening onto private gardens.', photo('1586023492125-27b2c045efd7', 1000), 'large'], ['Courtyard homes', 'Three-bedroom homes around a planted courtyard.', photo('1647579350413-a6ada4e480ed', 1000), 'tall'], ['Penthouses', 'Four penthouses with rooftop terraces.', photo('1486406146926-c627a92ad1ab', 1000), 'wide'], ['Amenities', 'Pool, wellness studio and concierge.', '', 'small']] }),
      gallery({ variant: 'masonry', images: [[photo('1546349851-64285be8e9fa', 1000)], [photo('1606744837616-56c9a5c6a6eb', 1000)], [photo('1533038590840-1cde6e668a91', 1000)], [photo('1616046229478-9901c5536a45', 1000)], [photo('1583847268964-b28dc8f51f92', 1000)]] }, { bg: 'muted' }),
      cta({ variant: 'center', title: 'Private viewings by appointment', text: 'Visit the show suite and sales gallery.', button: ['Register interest', '/register'] }),
      footer({ variant: 'wordmark', socials: ['Instagram'], bg: 'default' }),
    ]),
    page('Residences', '/residences', [
      nav({ variant: 'minimal', cta: ['Register interest', '/register'] }),
      header('The residences', 'From R3.4 million. Transfer duty included.', { layout: 'editorial', image: photo('1564078516393-cf04bd966897', 1000) }, { bg: 'default' }),
      pricing({ plans: [
        { name: 'Garden suite', price: 'From R3.4m', features: ['1–2 bedrooms', '85–120 m²', 'Private garden', 'Two parking bays'], cta: ['Enquire', '/register'] },
        { name: 'Courtyard home', price: 'From R5.9m', features: ['3 bedrooms', '210 m²', 'Planted courtyard', 'Double garage'], cta: ['Enquire', '/register'], featured: true },
        { name: 'Penthouse', price: 'From R9.8m', features: ['4 bedrooms', '320 m²', 'Rooftop terrace', 'Private lift'], cta: ['Enquire', '/register'] },
      ] }),
      footer({ variant: 'wordmark', socials: ['Instagram'], bg: 'default' }),
    ]),
    page('Register', '/register', [
      nav({ variant: 'minimal' }),
      contact({ title: 'Register your interest', text: 'Receive floor plans, pricing and an invitation to the sales gallery.', fields: [['Name', 'text', true], ['Email', 'email', true], ['Phone', 'tel', true], ['Residence of interest', 'text', false]], submit: 'Register', form: 'Register interest' }),
      footer({ variant: 'wordmark', socials: ['Instagram'], bg: 'default' }),
    ]),
  ],
  navExclude: ['/register'],
});

// ============ ONLINE STORES ============
export const loomThread = defineTemplate({
  id: 'loom-thread', name: 'Loom & Thread', tagline: 'Fashion & apparel boutique', category: 'Online Stores',
  description: 'An editorial fashion store: collage hero, shoppable collection with size variants, a full-bleed lookbook, brand story and newsletter.',
  industries: ['Fashion', 'Clothing', 'Boutique'], styles: ['Editorial', 'Minimal', 'Luxury'], keywords: ['fashion', 'clothing', 'apparel', 'boutique', 'shop', 'store', 'dresses', 'streetwear'],
  features: ['store', 'gallery', 'newsletter'], defaultName: 'Loom & Thread', featured: true, popularity: 95, addedAt: '2026-11-20',
  palette: ['#141210', '#7A5C46', '#E7DCCF', '#FAF7F2', '#A8492F'],
  theme: theme({ primary: '#141210', accent: '#A8492F', background: '#FFFFFF', surface: '#F4EEE6', text: '#141210', headingFont: 'Bodoni Moda', bodyFont: 'Jost', radius: 'none' }),
  globalStyles: { buttonStyle: 'sharp', headingScale: 1.2, customCss: PREMIUM_CSS + '& .ewd-h1,& .ewd-h2{font-weight:400;letter-spacing:-.02em}& .ewd-nav,& .ewd-eyebrow,& .ewd-btn{text-transform:uppercase;letter-spacing:.18em;font-size:12px}& .ewd-product .ewd-ratio{aspect-ratio:4/5}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'centered', cta: ['Shop', '/shop'] }),
      hero({ layout: 'collage', eyebrow: 'Autumn / Winter collection', title: 'Made slowly. Worn for years.', sub: 'Considered clothing, cut in natural fibres and made by people we know.', primary: ['Shop the collection', '/shop'], secondary: ['View the lookbook', '/lookbook'], image: photo('1603189343302-e603f7add05a', 1200, 1500), image2: photo('1580478491436-fd6a937acc9e', 900, 1100), image3: photo('1562151270-c7d22ceb586a', 900, 1100) }, { pad: 'xl' }),
      marquee(['Free delivery over R800', 'Natural fibres only', 'Made in South Africa', '30-day returns'], { sep: '·' }),
      products('New arrivals', 8, { filters: true }),
      image(photo('1574015974293-817f0ebebb74', 2200), 'The Autumn lookbook', 'full', { pad: 'none' }),
      about({ variant: 'overlap', eyebrow: 'The atelier', title: 'Designed with intention.', text: 'We started with one sewing machine and a belief that clothes should be made fairly and worn often. Every garment is cut in small runs from natural fibres. Replace this with your own story.', image: photo('1441984904996-e0b6ba687e04', 1400), cta: ['Our story', '/about'] }, { pad: 'xl' }),
      newsletter('First look, first dibs', 'New drops and private sales — straight to your inbox.', 'Join', { bg: 'muted' }),
      footer({ variant: 'columns', tagline: 'Slow fashion, designed in South Africa.', socials: ['Instagram', 'Pinterest', 'TikTok'] }),
    ]),
    page('Shop', '/shop', [
      nav({ variant: 'centered', cta: ['Shop', '/shop'] }),
      header('Shop', 'Everyday pieces in linen, wool and organic cotton.', { eyebrow: 'All products' }),
      products('All products', 24, { filters: true }),
      faq([['How long does delivery take?', '2–4 working days in South Africa. Free over R800.'], ['Can I return an item?', 'Yes — unworn items within 30 days.'], ['How do your sizes run?', 'True to size. See each product for measurements.']], 'Shipping & returns', { bg: 'muted' }),
      footer({ variant: 'columns', tagline: 'Slow fashion, designed in South Africa.', socials: ['Instagram', 'Pinterest', 'TikTok'] }),
    ]),
    page('Lookbook', '/lookbook', [
      nav({ variant: 'centered', cta: ['Shop', '/shop'] }),
      header('Lookbook', 'Autumn / Winter — shot on location.', { layout: 'cover', image: photo('1779406970957-71df0abe57f8', 2000) }),
      gallery({ variant: 'masonry', images: [[photo('1603189343302-e603f7add05a', 1200)], [photo('1562151270-c7d22ceb586a', 1200)], [photo('1580478491436-fd6a937acc9e', 1200)], [photo('1662532577856-e8ee8b138a8b', 1200)], [photo('1761637322362-113b4f6c633c', 1200)], [photo('1538329972958-465d6d2144ed', 1200)]] }),
      cta({ variant: 'center', title: 'Shop the looks', button: ['Shop now', '/shop'] }),
      footer({ variant: 'columns', tagline: 'Slow fashion, designed in South Africa.', socials: ['Instagram', 'Pinterest', 'TikTok'] }),
    ]),
    page('About', '/about', [
      nav({ variant: 'centered', cta: ['Shop', '/shop'] }),
      header('Our story', 'Fewer, better things.', { layout: 'split', image: photo('1603400521630-9f2de124b33b', 1400) }),
      features({ variant: 'numbered', items: [['', 'Natural fibres', 'Linen, wool and organic cotton — nothing synthetic.'], ['', 'Small runs', 'We make less, so nothing goes to waste.'], ['', 'Made fairly', 'Every maker is paid properly. Replace with your own commitments.']] }),
      footer({ variant: 'columns', tagline: 'Slow fashion, designed in South Africa.', socials: ['Instagram', 'Pinterest', 'TikTok'] }),
    ]),
  ],
  products: [
    { name: 'The Linen Shirt', price: 890, description: 'Relaxed-fit shirt in washed European linen.', image: photo('1532453288672-3a27e9be9efd', 900, 1125), category: 'Tops', variantLabel: 'Size', variants: ['S', 'M', 'L', 'XL'].map((n) => ({ id: n, name: n, price: 890, stock: 8 })) },
    { name: 'Wool Overcoat', price: 3450, compareAtPrice: 3950, description: 'Double-faced wool coat, fully lined.', image: photo('1603189343302-e603f7add05a', 900, 1125), category: 'Outerwear', variantLabel: 'Size', variants: ['S', 'M', 'L'].map((n) => ({ id: n, name: n, price: 3450, stock: 4 })) },
    { name: 'Wide-leg Trouser', price: 1250, description: 'High-waisted trouser in organic cotton twill.', image: photo('1574015974293-817f0ebebb74', 900, 1125), category: 'Bottoms' },
    { name: 'Wrap Dress', price: 1690, description: 'Midi wrap dress in deadstock viscose.', image: photo('1562151270-c7d22ceb586a', 900, 1125), category: 'Dresses' },
    { name: 'Tailored Blazer', price: 2150, description: 'Single-breasted, half-lined wool blend.', image: photo('1580478491436-fd6a937acc9e', 900, 1125), category: 'Outerwear' },
    { name: 'Weekend Tote', price: 420, description: 'Heavyweight canvas with leather handles.', image: photo('1573612664822-d7d347da7b80', 900, 1125), category: 'Accessories' },
    { name: 'Silk Scarf', price: 650, description: 'Hand-rolled edges, printed in Cape Town.', image: photo('1779406970957-71df0abe57f8', 900, 1125), category: 'Accessories' },
    { name: 'Gift card', price: 500, description: 'The perfect gift — delivered by email.', image: photo('1441984904996-e0b6ba687e04', 900, 1125), category: 'Accessories', type: 'digital' },
  ],
});

export const glowApothecary = defineTemplate({
  id: 'glow-apothecary', name: 'Glow Apothecary', tagline: 'Skincare & beauty products', category: 'Online Stores',
  description: 'A soft, botanical skincare store with ingredient storytelling, product grid, reviews marquee and subscription products.',
  industries: ['Skincare', 'Cosmetics', 'Wellness products'], styles: ['Organic', 'Minimal', 'Warm'], keywords: ['skincare', 'beauty products', 'cosmetics', 'natural', 'organic', 'serum', 'apothecary', 'soap'],
  features: ['store', 'newsletter'], defaultName: 'Glow Apothecary', popularity: 83, addedAt: '2026-10-02',
  palette: ['#4A3B36', '#C98F7B', '#EED9CF', '#FBF5F1', '#7E9A72'],
  theme: theme({ primary: '#4A3B36', accent: '#C98F7B', background: '#FFFBF8', surface: '#F7ECE6', text: '#3B2F2B', headingFont: 'Gloock', bodyFont: 'Figtree', radius: 'full' }),
  globalStyles: { buttonStyle: 'pill', sectionSpacing: 1.05 },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Shop', '/shop'] }),
      hero({ layout: 'split', eyebrow: 'Clean, botanical skincare', title: 'Skin that feels like itself again.', sub: 'Small-batch formulas with indigenous botanicals — rooibos, marula and buchu. Cruelty-free and refillable.', primary: ['Shop bestsellers', '/shop'], secondary: ['Our ingredients', '/ingredients'], image: photo('1616750819456-5cdee9b85d22', 1600), shape: 'blob' }),
      marquee(['“My skin has never looked better” — Thuli', '“The marula oil is magic” — Sam', '“Finally, products that don’t irritate” — Nadia'], { sep: '❀', speed: 40 }, { bg: 'muted' }),
      products('Bestsellers', 4),
      bento({ eyebrow: 'Formulated with care', title: 'What goes in (and what never does)', items: [['Rooibos antioxidants', 'Calms redness and protects against daily stress.', photo('1576426863848-c21f53c60b19', 1000), 'large'], ['Cold-pressed marula', 'Lightweight oil rich in omega fatty acids.', photo('1609097164502-59a1f0f9a66f', 1000), 'tall'], ['No nasties', 'Free from parabens, sulphates and synthetic fragrance.', '', 'small'], ['Refill & return', 'Return empties for 15% off your next order.', '', 'small']] }),
      quotes([['I’ve tried everything for my sensitive skin. This range is the first that just works.', 'Lindiwe M.', 'Verified buyer'], ['Beautiful textures, gorgeous scent and a brand that cares.', 'Jess P.', 'Verified buyer'], ['The Rooibos Serum is now a non-negotiable.', 'Fatima K.', 'Verified buyer']], { variant: 'cards', title: 'Loved by 12,000+ customers' }, { bg: 'muted' }),
      newsletter('Get 15% off your first order', 'Plus skincare tips and early access to new launches.', 'Claim my 15%'),
      footer({ variant: 'compact', socials: ['Instagram', 'TikTok'] }),
    ]),
    page('Shop', '/shop', [
      nav({ variant: 'floating', cta: ['Shop', '/shop'] }),
      header('Shop skincare', 'Free delivery on orders over R600.'),
      products('All products', 24, { filters: true }),
      footer({ variant: 'compact', socials: ['Instagram', 'TikTok'] }),
    ]),
    page('Ingredients', '/ingredients', [
      nav({ variant: 'floating', cta: ['Shop', '/shop'] }),
      header('Our ingredients', 'Sourced from South African growers we know by name.'),
      features({ variant: 'minimal', items: [['🌿', 'Rooibos', 'Wild-harvested in the Cederberg, rich in aspalathin.'], ['🌰', 'Marula', 'Cold-pressed by women’s co-operatives in Limpopo.'], ['🍃', 'Buchu', 'A traditional healing herb with natural antibacterial properties.'], ['🌸', 'Kalahari melon', 'Deeply hydrating, ideal for dry skin.']] }),
      about({ title: 'Made in small batches', text: 'We blend every product by hand in our studio, in batches of no more than 200, so everything you receive is fresh and potent.', image: photo('1600334089648-b0d9d3028eb2', 1000), shape: 'arch', side: 'right' }, { bg: 'muted' }),
      footer({ variant: 'compact', socials: ['Instagram', 'TikTok'] }),
    ]),
  ],
  products: [
    { name: 'Rooibos Renewal Serum', price: 495, description: 'Antioxidant serum for brighter, calmer skin. 30 ml.', image: photo('1597931752949-98c74b5b159f', 1000), category: 'Serums', featured: true },
    { name: 'Marula Face Oil', price: 385, description: 'Cold-pressed, fast-absorbing nourishing oil. 30 ml.', image: photo('1623143445418-40c192fa3d11', 1000), category: 'Oils' },
    { name: 'Buchu Gel Cleanser', price: 265, description: 'Gentle, low-foam daily cleanser. 150 ml.', image: photo('1616750819801-4311f2c43890', 1000), category: 'Cleansers' },
    { name: 'Kalahari Night Cream', price: 445, description: 'Rich overnight moisture with Kalahari melon. 50 ml.', image: photo('1616750819574-7e38aa8046fa', 1000), category: 'Moisturisers' },
    { name: 'Monthly ritual box', price: 799, description: 'A curated set of full-size products, delivered monthly.', image: photo('1609097164468-b498a4ab436a', 1000), category: 'Sets', type: 'subscription', interval: 'month' },
    { name: 'Travel trio', price: 350, compareAtPrice: 420, description: 'Cleanser, serum and cream in travel sizes.', image: photo('1630398777649-cdfc7c5e8a24', 1000), category: 'Sets' },
  ],
});

export const voltage = defineTemplate({
  id: 'voltage', name: 'Voltage', tagline: 'Tech & gadget store', category: 'Online Stores',
  description: 'A high-energy electronics store with a launch countdown, bold product grid, spec highlights and fast checkout.',
  industries: ['Electronics', 'Gadgets', 'Gaming'], styles: ['Bold', 'Dark', 'Tech'], keywords: ['electronics', 'gadgets', 'tech store', 'phones', 'gaming', 'headphones', 'computers', 'accessories'],
  features: ['store', 'newsletter'], defaultName: 'Voltage', popularity: 74, addedAt: '2026-11-08',
  palette: ['#07080C', '#1B1F2E', '#3B4BFF', '#E9ECF5', '#D7FF3A'],
  theme: theme({ primary: '#0A0C12', accent: '#3B4BFF', background: '#FFFFFF', surface: '#EEF0F6', text: '#0A0C12', headingFont: 'Unbounded', bodyFont: 'Inter', radius: 'lg' }),
  globalStyles: { buttonStyle: 'solid', headingScale: 0.95, customCss: '& .ewd-h1{letter-spacing:-.04em}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'dark', cta: ['Shop deals', '/shop'] }),
      hero({ layout: 'wave', eyebrow: 'Black Friday week', title: 'Upgrade everything. For less.', sub: 'The latest phones, audio and gaming gear with next-day delivery and a 2-year warranty.', primary: ['Shop the deals', '/shop'], secondary: ['New arrivals', '/shop'] }, { full: true }),
      countdown('Deals end in', 'Up to 40% off audio, wearables and gaming — while stock lasts.', 5, ['Shop now', '/shop'], { bg: 'muted', pad: 'md' }),
      products('Hot right now', 8, { button: 'Add to cart' }),
      bento({ title: 'Why shop with Voltage', items: [['Next-day delivery', 'Order by 2pm for delivery tomorrow in major centres.', 'art:phone:b1', 'large'], ['2-year warranty', 'Double the standard cover on everything.', '', 'small'], ['Price match', 'Found it cheaper? We’ll match it.', '', 'small'], ['Pay later', 'Split your purchase into 4 interest-free payments.', 'art:dashboard:b4', 'wide']] }, { bg: 'dark' }),
      newsletter('Drops, deals & first dibs', 'Be first to know when new tech lands.', 'Notify me'),
      footer({ variant: 'columns', tagline: 'Tech for every day.', socials: ['Instagram', 'TikTok', 'YouTube'] }),
    ]),
    page('Shop', '/shop', [
      nav({ variant: 'dark', cta: ['Shop deals', '/shop'] }),
      header('All tech', 'Genuine products. Local warranty.', { layout: 'minimal' }, { bg: 'dark' }),
      products('Browse by category', 24, { filters: true }),
      footer({ tagline: 'Tech for every day.', socials: ['Instagram', 'TikTok', 'YouTube'] }),
    ]),
    page('Support', '/support', [
      nav({ variant: 'dark', cta: ['Shop deals', '/shop'] }),
      header('Help & support', 'We’re here 7 days a week.'),
      faq([['When will my order arrive?', 'Next day in major centres if ordered by 2pm; 2–4 days elsewhere.'], ['How do warranty claims work?', 'Log a claim online and we’ll collect the item for free.'], ['Can I return a product?', 'Unopened items can be returned within 14 days.']]),
      contact({ title: 'Still need help?', form: 'Support request' }, { bg: 'muted' }),
      footer({ tagline: 'Tech for every day.', socials: ['Instagram', 'TikTok', 'YouTube'] }),
    ]),
  ],
  products: [
    { name: 'Pulse Pro Headphones', price: 3499, compareAtPrice: 4999, description: 'Active noise cancelling, 40-hour battery.', image: photo('1505740420928-5e560c06d30e', 1000), category: 'Audio', featured: true },
    { name: 'Arc Smartwatch', price: 2899, description: 'Health tracking, GPS and 7-day battery.', image: photo('1618366712010-f4ae9c647dcb', 1000), category: 'Wearables' },
    { name: 'Nova 5G Phone', price: 11999, description: '6.7" OLED, triple camera, 256 GB.', image: 'art:phone:v3:800x800', category: 'Phones', variantLabel: 'Colour', variants: [{ id: 'blk', name: 'Midnight', price: 11999, stock: 10 }, { id: 'blu', name: 'Electric blue', price: 11999, stock: 6 }] },
    { name: 'Volt Gaming Controller', price: 1199, description: 'Wireless, hall-effect sticks, 30-hour battery.', image: photo('1545127398-14699f92334b', 1000), category: 'Gaming' },
    { name: 'Charge Hub 100W', price: 899, description: '4-port GaN fast charger.', image: photo('1583394838336-acd977736f90', 1000), category: 'Accessories' },
    { name: 'Buds Air', price: 1499, compareAtPrice: 1999, description: 'True wireless earbuds with ANC.', image: photo('1546435770-a3e426bf472b', 1000), category: 'Audio' },
    { name: 'Mechanical Keyboard', price: 1899, description: 'Hot-swappable switches, RGB.', image: photo('1613040809024-b4ef7ba99bc3', 1000), category: 'Gaming' },
    { name: '4K Action Cam', price: 4299, description: 'Waterproof to 10 m, stabilised video.', image: photo('1641048930621-ab5d225ae5b0', 1000), category: 'Cameras' },
  ],
});

export const BUSINESS_TEMPLATES = [meridian, ledger, northgate, keystone, havenLettings, atelierEstates, loomThread, glowApothecary, voltage];
