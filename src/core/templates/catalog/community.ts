import { PREMIUM_CSS, about, bento, blog, booking, collection, contact, countdown, courses, cta, defineTemplate, events, faq, features, footer, gallery, header, hero, image, logos, marquee, members, nav, newsletter, page, photo, pricing, quotes, stats, team, text, theme } from '../dsl';

const ev = (title: string, description: string, days: number, time: string, endTime: string, venue: string, image: string, tickets: { name: string; price: number; quantity: number }[], rsvpOnly = false) =>
  ({ title, description, start: `{{date:+${days}:${time}}}`, end: `{{date:+${days}:${endTime}}}`, venue, image, tickets, rsvpOnly, status: 'published' as const });
const appt = (name: string, duration: number, price: number, description: string) => ({ name, description, kind: 'appointment' as const, duration, price, deposit: 0, capacity: 1, staffIds: [], schedule: [], bufferMinutes: 0, active: true });

// ============ CHURCHES & MINISTRIES ============
export const graceCity = defineTemplate({
  id: 'grace-city', name: 'Grace City', tagline: 'Church & congregation', category: 'Churches & Ministries',
  description: 'A warm, welcoming church site with real community photography: service times, plan-a-visit, ministries, events with RSVP, sermons and giving.',
  industries: ['Church', 'Congregation', 'Parish'], styles: ['Warm', 'Classic', 'Editorial'], keywords: ['church', 'worship', 'congregation', 'sermons', 'faith', 'christian', 'parish', 'ministry'],
  features: ['events', 'blog', 'forms', 'newsletter'], defaultName: 'Grace City Church', featured: true, popularity: 93, addedAt: '2026-11-20',
  palette: ['#1B2735', '#3D5A80', '#EBDCC4', '#FBF8F2', '#D9733A'],
  theme: theme({ primary: '#1B2735', accent: '#D9733A', background: '#FFFDF9', surface: '#F6EFE4', text: '#1B2735', headingFont: 'Fraunces', bodyFont: 'Nunito', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.1, sectionSpacing: 1.05, customCss: PREMIUM_CSS + '& .ewd-h1{font-weight:600;letter-spacing:-.025em}& .ewd-h2{font-weight:600}& .ewd-ratio{border-radius:22px}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'standard', cta: ['Plan a visit', '/visit'] }),
      hero({ layout: 'cover', eyebrow: 'Sundays at 9:00 & 11:00{{at}}', title: 'You belong here.', sub: 'A church for real people with real questions. Come as you are — there’s a seat saved for you.', primary: ['Plan your visit', '/visit'], secondary: ['Watch online', '/sermons'], image: photo('1507692049790-de58290a4334', 2200) }, { full: true }),
      features({ variant: 'cards', eyebrow: 'Join us', title: 'Gather with us this week', items: [['☀', 'Sunday services', '9:00 and 11:00 — kids’ church at both.'], ['✦', 'Youth', 'Fridays at 18:30 for Grades 8–12.'], ['◎', 'Small groups', 'Weeknight groups across the city.']] }, { pad: 'xl' }),
      about({ variant: 'split', eyebrow: 'Our church', title: 'A family that looks out for each other.', text: 'We’re a church that loves Jesus, loves our city and loves people well. Whether you’ve been to church your whole life or never at all, you’ll find a place here. Replace this with your church’s own story.', image: photo('1491438590914-bc09fcaaf77a', 1400, 1100), side: 'left', cta: ['About us', '/about'] }, { bg: 'muted', pad: 'xl' }),
      events('This month', 'Everyone is welcome — RSVP so we can plan.', 3),
      bento({ eyebrow: 'Ministries', title: 'Find your people', items: [['Worship', 'Music that points to Jesus.', photo('1775400713633-e4b2b3577fb7', 1400), 'large'], ['Prayer', 'Every Wednesday at 06:00.', photo('1760367120345-2b96c53de838', 900), 'tall'], ['Outreach', 'Serving our neighbours.', photo('1582213782179-e0d53f98f2ca', 900), 'small'], ['Community', 'Life is better together.', photo('1565813086292-604790c8a97b', 900), 'small']] }, { bg: 'muted' }),
      blog('Recent messages', 3),
      cta({ variant: 'image', title: 'First time? We’d love to meet you.', text: 'Let us know you’re coming and we’ll save you a seat and a coffee.', button: ['Plan a visit', '/visit'], image: photo('1511632765486-a01980e01a18', 2000) }),
      footer({ tagline: 'Love God. Love people. Serve the city.', socials: ['Instagram', 'Facebook', 'YouTube'] }),
    ]),
    page('Plan a visit', '/visit', [
      nav({ variant: 'standard', cta: ['Plan a visit', '/visit'] }),
      header('Plan your visit', 'Everything you need to know before Sunday.', { layout: 'split', image: photo('1760367120345-35a4bbadf3cf', 1400), eyebrow: 'New here?' }),
      features({ variant: 'numbered', items: [['', 'Arrive', 'Parking opens 30 minutes before each service.'], ['', 'Meet us', 'Look for the welcome team at the front doors.'], ['', 'Kids', 'Safe, fun kids’ church for ages 0–12.'], ['', 'Stay', 'Coffee and conversation after the service.']] }),
      contact({ title: 'Let us know you’re coming', text: 'We’ll look out for you and answer any questions.', fields: [['Name', 'text', true], ['Email', 'email', true], ['Which service?', 'text', false], ['Bringing kids? Ages?', 'text', false], ['Anything else', 'textarea', false]], submit: 'I’m coming', form: 'Plan a visit' }, { bg: 'muted' }),
      footer({ tagline: 'Love God. Love people. Serve the city.', socials: ['Instagram', 'Facebook', 'YouTube'] }),
    ]),
    page('About', '/about', [
      nav({ variant: 'standard', cta: ['Plan a visit', '/visit'] }),
      header('About us', 'Who we are and what we believe.', { layout: 'cover', image: photo('1478147427282-58a87a120781', 2000) }),
      text('What we believe', 'We believe in one God — Father, Son and Holy Spirit — and that Jesus changes everything. Replace this with your church’s statement of faith.', { width: 'narrow', pad: 'xl' }),
      gallery({ variant: 'grid', images: [[photo('1550096141-7263640aa48c', 1200)], [photo('1529070538774-1843cb3265df', 1200)], [photo('1438232992991-995b7058bbb3', 1200)]] }, { bg: 'muted' }),
      footer({ tagline: 'Love God. Love people. Serve the city.', socials: ['Instagram', 'Facebook', 'YouTube'] }),
    ]),
    page('Events', '/events', [
      nav({ variant: 'standard', cta: ['Plan a visit', '/visit'] }),
      header('Events', 'What’s happening at {{name}}.'),
      events('Upcoming', '', 12),
      footer({ tagline: 'Love God. Love people. Serve the city.', socials: ['Instagram', 'Facebook', 'YouTube'] }),
    ]),
    page('Sermons', '/sermons', [
      nav({ variant: 'standard', cta: ['Plan a visit', '/visit'] }),
      header('Messages', 'Catch up on recent Sunday messages.'),
      blog('All messages', 12),
      footer({ tagline: 'Love God. Love people. Serve the city.', socials: ['Instagram', 'Facebook', 'YouTube'] }),
    ]),
    page('Give', '/give', [
      nav({ variant: 'standard', cta: ['Plan a visit', '/visit'] }),
      header('Give', 'Thank you for partnering with us.', { layout: 'split', image: photo('1760367120244-8db5e65191a4', 1400) }),
      text('Ways to give', 'Give in person on Sunday, by EFT, or online. Add your church’s banking details and giving link here.', { width: 'narrow', pad: 'xl' }),
      footer({ tagline: 'Love God. Love people. Serve the city.', socials: ['Instagram', 'Facebook', 'YouTube'] }),
    ]),
  ],
  business: { events: [
    ev('Worship Night', 'An evening of worship and prayer for the whole church.', 9, '18:30', '21:00', 'Main auditorium', photo('1579975096649-e773152b04cb', 1200, 800), [{ name: 'Free RSVP', price: 0, quantity: 400 }], true),
    ev('Women’s Breakfast', 'Food, fellowship and a guest speaker.', 16, '08:30', '11:00', 'Church hall', photo('1491438590914-bc09fcaaf77a', 1200, 800), [{ name: 'Ticket', price: 120, quantity: 120 }]),
    ev('Youth Camp', 'A weekend away for Grades 8–12.', 30, '16:00', '18:00', 'Magaliesberg', photo('1511632765486-a01980e01a18', 1200, 800), [{ name: 'Camper', price: 850, quantity: 80 }]),
  ] },
  posts: [
    { title: 'Hope that holds', excerpt: 'Romans 5', content: 'Watch the full message on our YouTube channel.', cover: photo('1438232992991-995b7058bbb3', 1200, 800), author: 'Lead Pastor', category: 'Sermons' },
    { title: 'Loving your neighbour', excerpt: 'Luke 10', content: 'Watch the full message on our YouTube channel.', cover: photo('1565813086292-604790c8a97b', 1200, 800), author: 'Guest speaker', category: 'Sermons' },
    { title: 'When God feels far away', excerpt: 'Psalm 13', content: 'Watch the full message on our YouTube channel.', cover: photo('1529070538774-1843cb3265df', 1200, 800), author: 'Lead Pastor', category: 'Sermons' },
  ],
});

export const ignite = defineTemplate({
  id: 'ignite-youth', name: 'Ignite', tagline: 'Youth ministry & young adults', category: 'Churches & Ministries',
  description: 'A loud, colourful youth ministry site with a camp countdown, events, marquee energy and a parent info section.',
  industries: ['Youth ministry', 'Young adults', 'Campus ministry'], styles: ['Bold', 'Playful', 'Dark'], keywords: ['youth', 'youth ministry', 'young adults', 'teens', 'camp', 'student ministry', 'youth group'],
  features: ['events', 'forms'], defaultName: 'Ignite Youth', popularity: 74, addedAt: '2026-10-10',
  palette: ['#0D0221', '#3A0CA3', '#F72585', '#160A2E', '#4CC9F0'],
  theme: theme({ primary: '#0D0221', accent: '#F72585', background: '#0D0221', surface: '#1A0B3B', text: '#F5F0FF', headingFont: 'Unbounded', bodyFont: 'Outfit', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.02, customCss: '& .ewd-h1{text-transform:uppercase}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Camp tickets', '/events'] }),
      hero({ layout: 'wave', eyebrow: 'Fridays · 18:30 · Grades 8–12', title: 'Faith. Friends. Fire.', sub: 'The best night of your week — games, worship, real talk and food. Bring a friend.', primary: ['Get camp tickets', '/events'], secondary: ['Info for parents', '/parents'] }, { full: true }),
      marquee(['Friday nights', 'Summer camp', 'Small groups', 'Worship', 'Pizza'], { sep: '🔥', speed: 18 }, { bg: 'accent' }),
      countdown('Summer camp starts in', 'Four days, 300 students, one life-changing weekend.', 40, ['Book your spot', '/events'], { bg: 'muted' }),
      bento({ title: 'What we do', items: [['Friday Nights', 'Games, worship and a message that’s real.', photo('1459749411175-04bf5292ceea', 1000), 'large'], ['Small Groups', 'Same people, every week, going deeper.', 'art:mesh:b2', 'tall'], ['Camps', 'Two camps a year you’ll never forget.', photo('1547471080-7cc2caa01a7e', 1000), 'wide'], ['Serve', 'Outreach days across the city.', '', 'small']] }),
      events('Coming up', '', 4),
      footer({ variant: 'wordmark', socials: ['Instagram', 'TikTok', 'YouTube'], bg: 'default' }),
    ]),
    page('Events', '/events', [nav({ variant: 'floating' }), header('Events & camps', 'Grab your tickets.', {}, { bg: 'default' }), events('All events', '', 12), footer({ variant: 'wordmark', socials: ['Instagram'], bg: 'default' })]),
    page('Parents', '/parents', [nav({ variant: 'floating', cta: ['Camp tickets', '/events'] }), header('For parents', 'Everything you need to know.', {}, { bg: 'default' }), faq([['Is it safe?', 'All leaders are screened, trained and police-cleared. We follow a strict safeguarding policy.'], ['What time does it finish?', 'Friday nights end at 21:00. Please collect your child at the front entrance.'], ['Does it cost anything?', 'Friday nights are free. Camps have a fee — bursaries are available.']]), contact({ title: 'Questions? Talk to our youth pastor', form: 'Parent enquiry' }, { bg: 'muted' }), footer({ variant: 'wordmark', socials: ['Instagram'], bg: 'default' })]),
  ],
  business: { events: [
    ev('Summer Camp', 'Four days of adventure, worship and friendship.', 40, '15:00', '17:00', 'Hartbeespoort Camp', photo('1535940360221-641a69c43bac', 1000), [{ name: 'Early bird', price: 1250, quantity: 150 }, { name: 'Standard', price: 1450, quantity: 150 }]),
    ev('Glow Party Friday', 'Wear white. Bring a friend.', 5, '18:30', '21:00', 'Youth hall', photo('1563841930606-67e2bce48b78', 1000), [{ name: 'Free entry', price: 0, quantity: 300 }], true),
  ] },
});

export const livingWaters = defineTemplate({
  id: 'living-waters', name: 'Living Waters', tagline: 'Outreach ministry & NGO', category: 'Churches & Ministries',
  description: 'An impact-led site for ministries and non-profits: stories, impact numbers, giving tiers, volunteer sign-up and updates.',
  industries: ['Ministry', 'Non-profit', 'NGO', 'Charity'], styles: ['Editorial', 'Warm'], keywords: ['ministry', 'nonprofit', 'non-profit', 'ngo', 'charity', 'outreach', 'donate', 'foundation', 'mission'],
  features: ['pricing', 'blog', 'forms', 'newsletter'], defaultName: 'Living Waters Ministries', popularity: 65, addedAt: '2026-10-16',
  palette: ['#123B4A', '#1F7A8C', '#BFDBF7', '#F4F9FB', '#E1A140'],
  theme: theme({ primary: '#123B4A', accent: '#E1A140', background: '#FFFFFF', surface: '#EEF5F8', text: '#123B4A', headingFont: 'Playfair Display', bodyFont: 'Source Sans 3', radius: 'md' }),
  globalStyles: { buttonStyle: 'solid', headingScale: 1.08 },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Donate', '/give'] }),
      hero({ layout: 'framed', eyebrow: 'Clean water · Food security · Hope', title: 'Every community deserves living water.', sub: 'We drill boreholes, run feeding schemes and support local churches across rural Southern Africa.', primary: ['Give today', '/give'], secondary: ['Our impact', '/impact'], image: photo('1470229722913-7c0e2dbbafd3', 1600) }, { pad: 'md', full: true }),
      stats([['142', 'Boreholes drilled'], ['38,000', 'People with clean water'], ['1.2M', 'Meals served'], ['89c', 'Of every R1 to the field']], { variant: 'divided' }),
      about({ variant: 'banner', eyebrow: 'Stories', title: '“Now my children go to school instead of walking for water.”', text: 'Before the borehole, Mama Nomsa’s daughters walked 6 km each morning to fetch water. Today they’re top of their class. This is what your giving makes possible.', image: photo('1565035010268-a3816f98589a', 1600) }, { bg: 'muted' }),
      pricing({ title: 'Choose your impact', plans: [{ name: 'Feed a child', price: 'R150', period: '/month', features: ['20 nutritious meals', 'Monthly update'], cta: ['Give', '/give'] }, { name: 'Water champion', price: 'R500', period: '/month', features: ['Maintains a borehole', 'Quarterly field report', 'Name on the plaque'], featured: true, cta: ['Give', '/give'] }, { name: 'Fund a borehole', price: 'R85,000', period: 'once-off', features: ['Water for 300 people', 'Opening ceremony invite', 'Photo & GPS report'], cta: ['Contact us', '/contact'] }] }),
      blog('Field updates', 3, { bg: 'muted' }),
      newsletter('Stories of hope', 'A monthly email from the field.', 'Subscribe'),
      footer({ tagline: 'Registered NPO · Section 18A tax receipts issued.', socials: ['Facebook', 'Instagram', 'YouTube'] }),
    ]),
    page('Impact', '/impact', [nav({ cta: ['Donate', '/give'] }), header('Our impact', 'Transparent, measurable and local.'), features({ variant: 'numbered', items: [['01', 'Clean water', 'Solar-powered boreholes maintained by trained local teams.'], ['02', 'Food security', 'Daily meals at 24 early-childhood centres.'], ['03', 'Church partnership', 'Equipping 60 rural pastors as community leaders.']] }), gallery({ variant: 'carousel', images: [[photo('1514525253161-7a46d19cd819', 1000)], [photo('1621139261252-27d1a67449f4', 1000)], [photo('1576514129883-2f1d47a65da6', 1000)], [photo('1603477849227-705c424d1d80', 1000)]] }, { bg: 'muted' }), footer({ socials: ['Facebook'] })]),
    page('Give', '/give', [nav(), header('Give', 'Section 18A tax certificates issued for all South African donations.'), text('Bank details', 'Living Waters Ministries NPC · Your bank · Account number · Reference: your email', { align: 'center', width: 'narrow' }), contact({ title: 'Set up a monthly gift', fields: [['Name', 'text', true], ['Email', 'email', true], ['Monthly amount', 'text', true], ['Message', 'textarea', false]], submit: 'Start giving', form: 'Donation pledge' }, { bg: 'muted' }), footer({ socials: ['Facebook'] })]),
    page('Updates', '/blog', [nav({ cta: ['Donate', '/give'] }), header('Field updates'), blog('All updates', 9), footer({ socials: ['Facebook'] })]),
    page('Volunteer', '/contact', [nav({ cta: ['Donate', '/give'] }), contact({ title: 'Volunteer with us', text: 'Join an outreach trip or help from home.', fields: [['Name', 'text', true], ['Email', 'email', true], ['Phone', 'tel', false], ['How would you like to help?', 'textarea', true]], form: 'Volunteer' }), footer({ socials: ['Facebook'] })]),
  ],
  navExclude: ['/give'],
  posts: [
    { title: 'Borehole #142 is flowing!', excerpt: 'Celebrating with the community of Ga-Mashashane.', content: 'Last week the whole village gathered as water reached the surface.', cover: photo('1524368535928-5b5e00ddc76b', 1000), author: 'Field team' },
    { title: 'Winter feeding drive', excerpt: '10,000 extra meals this July.', content: 'Thanks to you, no child went hungry this winter.', cover: photo('1414235077428-338989a2e8c0', 1000), author: 'Field team' },
    { title: 'Training pastors as community leaders', excerpt: 'Our third leadership school.', content: '24 pastors graduated this month.', cover: photo('1577896851231-70ef18881754', 1000), author: 'Field team' },
  ],
});

// ============ EDUCATION & COURSES ============
export const brightMinds = defineTemplate({
  id: 'bright-minds', name: 'Bright Minds', tagline: 'Private school & academy', category: 'Education & Courses',
  description: 'A friendly school site with programmes, campus gallery, open-day events, admissions enquiry and news.',
  industries: ['School', 'Preschool', 'Academy'], styles: ['Warm', 'Playful'], keywords: ['school', 'preschool', 'academy', 'primary school', 'education', 'enrol', 'admissions', 'creche'],
  features: ['events', 'blog', 'forms', 'gallery'], defaultName: 'Bright Minds Academy', featured: true, popularity: 79, addedAt: '2026-09-17',
  palette: ['#1D3557', '#457B9D', '#A8DADC', '#F1FAEE', '#E63946'],
  theme: theme({ primary: '#1D3557', accent: '#E63946', background: '#FFFFFF', surface: '#F1F8F6', text: '#1D3557', headingFont: 'Fraunces', bodyFont: 'Nunito', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.02 },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Apply now', '/admissions'] }),
      hero({ layout: 'collage', eyebrow: 'Grade R – Grade 7 · Admissions open for 2027', title: 'Where curious kids become confident learners.', sub: 'Small classes, inspiring teachers and room to play, explore and grow{{at}}.', primary: ['Book a school tour', '/admissions'], secondary: ['Our programmes', '/programmes'], image: photo('1509062522246-3755977927d7', 1000), image2: 'art:pattern:h2', image3: 'art:portrait:h3' }),
      stats([['1:18', 'Teacher ratio'], ['100%', 'Matric pass (sister school)'], ['24', 'Extra-murals'], ['6 ha', 'Green campus']], { variant: 'cards' }),
      features({ variant: 'cards', title: 'Learning, the joyful way', items: [['📚', 'Strong foundations', 'Literacy and numeracy that build lifelong confidence.'], ['🔬', 'STEM labs', 'Robotics, coding and science from Grade 1.'], ['🎨', 'Arts & music', 'Every child learns an instrument.'], ['⚽', 'Sport', 'Swimming, netball, soccer and cricket.']] }, { bg: 'muted' }),
      events('Open days & events', '', 3),
      quotes([['Our daughter runs to school every morning. The teachers truly know her.', 'The Naidoo family', 'Parents'], ['A warm, values-driven school with excellent academics.', 'Mr & Mrs Venter', 'Parents']], { variant: 'spotlight' }, { bg: 'muted' }),
      cta({ variant: 'split', title: 'Come and see us in action', text: 'Tours every Tuesday and Thursday morning.', button: ['Book a tour', '/admissions'] }, { bg: 'primary' }),
      footer({ tagline: 'An independent primary school.', socials: ['Facebook', 'Instagram'] }),
    ]),
    page('Programmes', '/programmes', [nav({ cta: ['Apply now', '/admissions'] }), header('Programmes', 'From Grade R to Grade 7.'), features({ variant: 'numbered', items: [['R', 'Foundation phase', 'Play-based learning with phonics and number sense.'], ['4', 'Intermediate phase', 'Project-based learning across subjects.'], ['7', 'Senior phase', 'High-school readiness and leadership.']] }), gallery({ variant: 'grid', title: 'Campus life', images: [[photo('1581726707445-75cbe4efc586', 1000)], ['art:pattern:g2'], [photo('1570616969692-54d6ba3d0397', 1000)], [photo('1524178232363-1fb2b075b655', 1000)], [photo('1584589167171-541ce45f1eea', 1000)], [photo('1561089489-f13d5e730d72', 1000)]] }, { bg: 'muted' }), footer({ socials: ['Facebook'] })]),
    page('Admissions', '/admissions', [nav(), header('Admissions', 'Applications for 2027 close 30 June.'), pricing({ title: 'Annual fees (2027)', plans: [{ name: 'Grade R', price: 'R48,000', period: '/year', features: ['Half-day option available', 'Aftercare optional'] }, { name: 'Grades 1–3', price: 'R62,000', period: '/year', features: ['Includes stationery', 'Swimming lessons'], featured: true }, { name: 'Grades 4–7', price: 'R71,000', period: '/year', features: ['Includes iPad programme', 'Camps'] }] }), contact({ title: 'Admissions enquiry', fields: [['Parent name', 'text', true], ['Email', 'email', true], ['Phone', 'tel', true], ['Child’s name & grade', 'text', true], ['Questions', 'textarea', false]], submit: 'Send enquiry', form: 'Admissions' }, { bg: 'muted' }), footer({ socials: ['Facebook'] })]),
    page('News', '/blog', [nav({ cta: ['Apply now', '/admissions'] }), header('School news'), blog('Latest news', 9), footer({ socials: ['Facebook'] })]),
  ],
  business: { events: [ev('Open Day', 'Meet teachers, tour classrooms and enjoy a coffee.', 12, '09:00', '12:00', 'Main campus', photo('1638957835514-224c57ffe617', 1000), [{ name: 'Free RSVP', price: 0, quantity: 150 }], true), ev('Grade R Info Evening', 'Everything new parents need to know.', 20, '18:00', '19:30', 'School hall', 'art:pattern:e2', [{ name: 'Free RSVP', price: 0, quantity: 80 }], true)] },
  posts: [
    { title: 'Robotics team wins provincial final', excerpt: 'Our Grade 6s take gold!', content: 'Congratulations to our robotics team.', cover: 'art:dashboard:n1', author: 'Principal' },
    { title: 'Swimming gala results', excerpt: 'A splashing success.', content: 'Well done to every swimmer.', cover: photo('1535262412227-85541e910204', 1000), author: 'Sports department' },
  ],
});

export const skillForge = defineTemplate({
  id: 'skillforge', name: 'SkillForge', tagline: 'Online course platform', category: 'Education & Courses',
  description: 'A product-style course site with real courses and lessons, a members area with progress tracking and subscription pricing.',
  industries: ['Online courses', 'E-learning', 'Bootcamp'], styles: ['Tech', 'Bold'], keywords: ['online course', 'courses', 'e-learning', 'learn', 'academy', 'bootcamp', 'training', 'masterclass'],
  features: ['courses', 'members', 'pricing'], defaultName: 'SkillForge', featured: true, popularity: 83, addedAt: '2026-09-25',
  palette: ['#111827', '#4F46E5', '#C7D2FE', '#F5F7FF', '#22D3EE'],
  theme: theme({ primary: '#111827', accent: '#4F46E5', background: '#FFFFFF', surface: '#F3F4FF', text: '#111827', headingFont: 'Inter Tight', bodyFont: 'Inter', radius: 'lg' }),
  globalStyles: { buttonStyle: 'solid', customCss: '& .ewd-h1,& .ewd-h2{font-weight:700;letter-spacing:-.04em}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'floating', cta: ['Start learning', '/account'] }),
      hero({ layout: 'centered', eyebrow: 'Join 25,000 learners', title: 'Learn the skills employers are hiring for.', sub: 'Project-based courses in design, development and data — taught by working professionals.', primary: ['Browse courses', '/courses'], secondary: ['See pricing', '/pricing'], image: 'art:dashboard:hero:1600x700' }),
      logos(['Kova Retail', 'Meridian Health', 'Tillr', 'Coinvale', 'Ashby Capital'], 'Our graduates work at'),
      courses('Popular courses'),
      bento({ title: 'Built for real progress', items: [['Learn by doing', 'Every course ends with a portfolio project.', 'art:phone:b1', 'large'], ['Progress tracking', 'Pick up exactly where you left off.', 'art:dashboard:b2', 'tall'], ['Certificates', 'Share on LinkedIn.', '', 'small'], ['Community', 'Live Q&A every week.', '', 'small']] }, { bg: 'muted' }),
      quotes([['I landed my first developer job four months after starting.', 'Kabelo T.', 'Junior Developer'], ['The best-structured courses I’ve found online.', 'Megan W.', 'UX Designer'], ['Worth every cent.', 'Ahmed S.', 'Data Analyst']], { variant: 'marquee' }),
      footer({ tagline: 'Online courses for the jobs of tomorrow.', socials: ['YouTube', 'LinkedIn', 'Instagram'] }),
    ]),
    page('Courses', '/courses', [nav({ variant: 'floating', cta: ['Start learning', '/account'] }), header('All courses', 'Start free — upgrade any time.'), courses('Courses'), footer({ socials: ['YouTube'] })]),
    page('Pricing', '/pricing', [nav({ variant: 'floating', cta: ['Start learning', '/account'] }), header('Pricing', 'Cancel any time.'), pricing({ plans: [{ name: 'Free', price: 'R0', features: ['Intro courses', 'Community access'], cta: ['Sign up', '/account'] }, { name: 'Pro', price: 'R249', period: '/month', features: ['All courses', 'Certificates', 'Projects & feedback', 'Live Q&A'], featured: true, cta: ['Go Pro', '/account'] }, { name: 'Teams', price: 'R199', period: '/user/mo', features: ['Everything in Pro', 'Team dashboard', 'Invoicing'], cta: ['Contact sales', '/contact'] }] }), faq([['Can I learn on my phone?', 'Yes — lessons work on any device.'], ['Do I get a certificate?', 'Pro members receive a certificate for every completed course.']], 'FAQ', { bg: 'muted' }), footer({ socials: ['YouTube'] })]),
    page('Account', '/account', [nav({ variant: 'floating' }), members('Your learning', 'Sign in to continue your courses.'), footer({ socials: ['YouTube'] })]),
    page('Contact', '/contact', [nav({ variant: 'floating' }), contact({ title: 'Talk to us', form: 'Contact' }), footer({ socials: ['YouTube'] })]),
  ],
  navExclude: ['/account', '/contact'],
  business: {
    members: { enabled: true, allowSignup: true, welcome: 'Create a free account to start learning and track your progress.' },
    courses: [
      { title: 'Web Development Foundations', description: 'HTML, CSS and JavaScript from zero to your first website.', image: 'art:dashboard:c1', price: 0, status: 'published', lessons: [{ title: 'How the web works', content: 'Browsers, servers and what happens when you type a URL.', minutes: 9 }, { title: 'Your first HTML page', content: 'Structure a page with semantic HTML.', minutes: 14 }, { title: 'Styling with CSS', content: 'Colours, typography and layout.', minutes: 18 }, { title: 'Project: personal homepage', content: 'Build and publish your own site.', minutes: 25 }] },
      { title: 'UX Design Essentials', description: 'Research, wireframes and prototypes that users love.', image: 'art:phone:c2', price: 0, status: 'published', lessons: [{ title: 'What is UX?', content: 'Understanding users and their goals.', minutes: 8 }, { title: 'User interviews', content: 'Asking the right questions.', minutes: 15 }, { title: 'Wireframing', content: 'From sketches to low-fidelity screens.', minutes: 16 }] },
      { title: 'Data Analysis with Excel', description: 'Pivot tables, charts and dashboards for real decisions.', image: 'art:dashboard:c3', price: 0, status: 'published', lessons: [{ title: 'Cleaning data', content: 'Make messy data usable.', minutes: 12 }, { title: 'Pivot tables', content: 'Summarise thousands of rows in seconds.', minutes: 17 }, { title: 'Dashboards', content: 'Tell the story with charts.', minutes: 20 }] },
    ],
  },
});

export const linguaLab = defineTemplate({
  id: 'lingua-lab', name: 'Lingua Lab', tagline: 'Tutoring & language school', category: 'Education & Courses',
  description: 'A playful tutoring site with subjects, tutor profiles, lesson booking and package pricing.',
  industries: ['Tutoring', 'Language school', 'Extra lessons'], styles: ['Playful', 'Warm'], keywords: ['tutor', 'tutoring', 'extra lessons', 'language school', 'english', 'maths tutor', 'lessons', 'afrikaans'],
  features: ['bookings', 'pricing'], defaultName: 'Lingua Lab', popularity: 62, addedAt: '2026-11-02',
  palette: ['#2B2D42', '#EF8354', '#FFD6A5', '#FFFCF5', '#4F9D69'],
  theme: theme({ primary: '#2B2D42', accent: '#EF8354', background: '#FFFCF5', surface: '#FFF0DC', text: '#2B2D42', headingFont: 'Fraunces', bodyFont: 'Lexend', radius: 'lg' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.04, customCss: '& .ewd-h1{font-weight:700;font-style:italic}' },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Book a lesson', '/book'] }),
      hero({ layout: 'split', eyebrow: 'Online & in person', title: 'Lessons that finally make it click.', sub: 'One-on-one tutoring in maths, science and languages — from Grade 4 to adult learners.', primary: ['Book a trial lesson', '/book'], secondary: ['Pricing', '/pricing'], image: photo('1527822618093-743f3e57977c', 1600), shape: 'blob' }),
      features({ variant: 'cards', title: 'Subjects', items: [['➗', 'Mathematics', 'Grades 4–12, including Maths Literacy.'], ['🧪', 'Physical Science', 'Exam prep and concept clarity.'], ['🗣️', 'English & Afrikaans', 'Reading, writing and conversation.'], ['🌍', 'French, Spanish & isiZulu', 'Conversational courses for all ages.']] }, { bg: 'muted' }),
      stats([['+21%', 'Average mark improvement'], ['350+', 'Learners'], ['4.9★', 'Parent rating']], { variant: 'plain' }),
      team([['Ms Lerato Dlamini', 'Maths & Science'], ['Mr Johan Smit', 'Afrikaans'], ['Mme Claire Dubois', 'French'], ['Mr Sanele Ngcobo', 'isiZulu']], 'Our tutors', { bg: 'muted' }),
      cta({ variant: 'boxed', title: 'First lesson half price', button: ['Book a trial', '/book'] }),
      footer({ variant: 'compact', socials: ['Facebook', 'Instagram'] }),
    ]),
    page('Pricing', '/pricing', [nav({ cta: ['Book a lesson', '/book'] }), header('Lesson packages'), pricing({ plans: [{ name: 'Single lesson', price: 'R320', period: '/hour', features: ['Any subject', 'Online or in person'], cta: ['Book', '/book'] }, { name: 'Term package', price: 'R2,700', period: '10 lessons', features: ['Save R500', 'Progress reports', 'WhatsApp homework help'], featured: true, cta: ['Book', '/book'] }, { name: 'Group class', price: 'R150', period: '/session', features: ['Max 6 learners', 'Exam revision'], cta: ['Book', '/book'] }] }), footer({ variant: 'compact', socials: ['Facebook'] })]),
    page('Book', '/book', [nav(), booking('Book a lesson', 'appointment', 'Choose a subject and time — trial lessons are half price.'), footer({ variant: 'compact', socials: ['Facebook'] })]),
  ],
  navExclude: ['/book'],
  business: { services: [appt('Trial lesson (any subject)', 60, 160, 'Meet your tutor and set goals.'), appt('Maths / Science lesson', 60, 320, 'One-on-one tutoring.'), appt('Language lesson', 60, 320, 'Conversation and grammar.')] },
});

// ============ EVENTS & ENTERTAINMENT ============
export const soundwave = defineTemplate({
  id: 'soundwave', name: 'Soundwave', tagline: 'Music festival', category: 'Events & Entertainment',
  description: 'A high-impact festival site with countdown, ticket tiers, line-up marquee, venue info and FAQs.',
  industries: ['Festival', 'Concert', 'Music event'], styles: ['Bold', 'Dark', 'Playful'], keywords: ['festival', 'music festival', 'concert', 'tickets', 'lineup', 'gig', 'live music', 'party'],
  features: ['events', 'newsletter'], defaultName: 'Soundwave Festival', featured: true, popularity: 87, addedAt: '2026-09-06',
  palette: ['#09060F', '#2D0A4E', '#FF2E88', '#120B1F', '#FFE53B'],
  theme: theme({ primary: '#09060F', accent: '#FF2E88', background: '#09060F', surface: '#160D24', text: '#FFF7FB', headingFont: 'Big Shoulders Display', bodyFont: 'Space Grotesk', radius: 'md' }),
  globalStyles: { buttonStyle: 'pill', headingScale: 1.3, customCss: '& .ewd-h1,& .ewd-h2{text-transform:uppercase;font-weight:700;letter-spacing:-.01em;line-height:.9}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'minimal', cta: ['Tickets', '/tickets'] }),
      hero({ layout: 'cover', eyebrow: '3 days · 4 stages · 60 artists', title: 'Turn it up.', sub: 'The biggest weekend of the summer returns{{at}}. Camping, art, food and music until sunrise.', primary: ['Get tickets', '/tickets'], secondary: ['Line-up', '/lineup'], image: photo('1540039155733-5bb30b53aa14', 1600) }, { full: true }),
      marquee(['Black Coffee', 'Sho Madjozi', 'Goldfish', 'Msaki', 'Shortstraw', 'Desmond & The Tutus', 'Nasty C'], { sep: '✺', speed: 24 }, { bg: 'accent' }),
      countdown('Gates open in', 'Early-bird tickets almost gone.', 60, ['Grab tickets', '/tickets'], { pad: 'lg' }),
      bento({ items: [['Four stages', 'House, hip-hop, indie and acoustic.', photo('1506157786151-b8491531f063', 1000), 'large'], ['Camping', 'Glamping tents & caravan sites.', photo('1646199805006-30626c687037', 1000), 'tall'], ['Food village', '40 vendors, vegan friendly.', '', 'small'], ['Art trail', 'Installations by local artists.', 'art:pattern:b4', 'wide']] }, { bg: 'muted' }),
      events('Tickets', 'All prices include booking fees. No refunds; transfers allowed.', 3),
      newsletter('Be first in line', 'Line-up drops, ticket releases and secret sets.', 'Notify me', { bg: 'accent' }),
      footer({ variant: 'wordmark', socials: ['Instagram', 'TikTok', 'X'], bg: 'default' }),
    ]),
    page('Line-up', '/lineup', [nav({ variant: 'minimal', cta: ['Tickets', '/tickets'] }), header('Line-up', 'More acts announced soon.', {}, { bg: 'default' }), features({ variant: 'minimal', items: [['FRI', 'Black Coffee · Msaki · Shortstraw', 'Main stage from 16:00'], ['SAT', 'Nasty C · Sho Madjozi · Goldfish', 'Main stage from 14:00'], ['SUN', 'Desmond & The Tutus · Jeremy Loops', 'Sunset sessions']] }), footer({ variant: 'wordmark', socials: ['Instagram'], bg: 'default' })]),
    page('Tickets', '/tickets', [nav({ variant: 'minimal' }), header('Tickets', 'Choose your pass.', {}, { bg: 'default' }), events('Passes', '', 6), faq([['Is there an age limit?', '18+ only. Valid ID required.'], ['Can I bring my own drinks?', 'No outside alcohol. Water bottles welcome — free refill stations on site.'], ['Is it cashless?', 'Yes, card and tap-to-pay only.']], 'FAQ', { bg: 'muted' }), footer({ variant: 'wordmark', socials: ['Instagram'], bg: 'default' })]),
  ],
  business: { events: [
    ev('Weekend Pass', 'Friday to Sunday, all stages.', 60, '12:00', '23:59', 'Festival grounds', photo('1558620013-a08999547a36', 1000), [{ name: 'Early bird', price: 1450, quantity: 1000 }, { name: 'General', price: 1850, quantity: 4000 }, { name: 'VIP', price: 3900, quantity: 300 }]),
    ev('Saturday Day Pass', 'Saturday only.', 61, '12:00', '23:59', 'Festival grounds', photo('1488036106564-87ecb155bb15', 1000), [{ name: 'Day pass', price: 850, quantity: 2000 }]),
    ev('Camping add-on', 'Pitch your tent for the weekend.', 60, '10:00', '12:00', 'Camp village', photo('1673285226140-5371467671a2', 1000), [{ name: 'Camping', price: 450, quantity: 800 }]),
  ] },
});

export const futureForward = defineTemplate({
  id: 'future-forward', name: 'Future Forward', tagline: 'Conference & summit', category: 'Events & Entertainment',
  description: 'A clean conference site with agenda, speaker grid, sponsor logos, ticket tiers and venue details.',
  industries: ['Conference', 'Summit', 'Expo'], styles: ['Tech', 'Minimal'], keywords: ['conference', 'summit', 'expo', 'speakers', 'agenda', 'tech conference', 'event', 'workshop'],
  features: ['events', 'forms'], defaultName: 'Future Forward Summit', popularity: 70, addedAt: '2026-10-13',
  palette: ['#0F172A', '#2563EB', '#BFDBFE', '#F8FAFC', '#10B981'],
  theme: theme({ primary: '#0F172A', accent: '#2563EB', background: '#FFFFFF', surface: '#F1F5F9', text: '#0F172A', headingFont: 'Sora', bodyFont: 'Inter', radius: 'md' }),
  globalStyles: { buttonStyle: 'solid', customCss: '& .ewd-h1{font-weight:700;letter-spacing:-.04em}' },
  pages: [
    page('Home', '/', [
      nav({ cta: ['Register', '/tickets'] }),
      hero({ layout: 'editorial', eyebrow: '14–15 May · Cape Town ICC', title: 'Africa’s summit for builders of the future.', sub: 'Two days of talks, workshops and connections on AI, fintech and climate tech. 2,000 founders, investors and operators.', primary: ['Register now', '/tickets'], secondary: ['View agenda', '/agenda'], image: photo('1470229538611-16ba8c7ffbd7', 1600) }),
      stats([['2,000', 'Attendees'], ['80', 'Speakers'], ['40', 'Workshops'], ['300', 'Investors']], { variant: 'divided' }, { bg: 'muted' }),
      team([['Dr Aisha Bello', 'CEO, Kora AI'], ['Ryan Naidoo', 'Partner, Savannah VC'], ['Zanele Mbeki', 'Founder, SunGrid'], ['Tomás Ferreira', 'CTO, PayLoop']], 'Featured speakers'),
      logos(['Northwind', 'Kestrel Bank', 'Cloudnine', 'Lumio Group', 'Brightline'], 'Partners'),
      events('Tickets', 'Prices increase on 1 April.', 3),
      footer({ tagline: 'The summit for builders of the future.', socials: ['LinkedIn', 'X'] }),
    ]),
    page('Agenda', '/agenda', [nav({ cta: ['Register', '/tickets'] }), header('Agenda', 'Day one · 14 May'), features({ variant: 'list', items: [['08:30', 'Registration & coffee', 'Foyer'], ['09:30', 'Opening keynote: The African AI decade', 'Dr Aisha Bello · Main hall'], ['11:00', 'Panel: Funding in a tight market', 'Savannah VC, Knife Capital · Main hall'], ['14:00', 'Workshops', 'Five parallel tracks'], ['17:30', 'Networking drinks', 'Terrace']] }), footer({ socials: ['LinkedIn'] })]),
    page('Tickets', '/tickets', [nav(), header('Tickets'), events('Choose a pass', '', 6), contact({ title: 'Group bookings & sponsorship', form: 'Sponsorship' }, { bg: 'muted' }), footer({ socials: ['LinkedIn'] })]),
  ],
  business: { events: [ev('Future Forward Summit 2-day pass', 'Full access to talks, workshops and networking.', 90, '08:30', '18:00', 'Cape Town ICC', photo('1499364615650-ec38552f4f34', 1000), [{ name: 'Startup', price: 2900, quantity: 600 }, { name: 'Standard', price: 5900, quantity: 1200 }, { name: 'Investor', price: 9500, quantity: 200 }])] },
});

export const velvet = defineTemplate({
  id: 'velvet-events', name: 'Velvet', tagline: 'Wedding & event planner', category: 'Events & Entertainment',
  description: 'A luxurious event-planning site with portfolio gallery, planning packages, testimonials and a detailed enquiry form.',
  industries: ['Event planner', 'Wedding planner', 'Décor'], styles: ['Luxury', 'Editorial'], keywords: ['event planner', 'wedding planner', 'events', 'decor', 'functions', 'party planning', 'corporate events'],
  features: ['gallery', 'pricing', 'forms'], defaultName: 'Velvet Events', premium: true, popularity: 66, addedAt: '2026-10-27',
  palette: ['#2A1A1F', '#7D3C4A', '#E9C9C3', '#FBF5F3', '#C9A46B'],
  theme: theme({ primary: '#2A1A1F', accent: '#7D3C4A', background: '#FFFBFA', surface: '#F6EAE7', text: '#2A1A1F', headingFont: 'Italiana', bodyFont: 'Montserrat', radius: 'none' }),
  globalStyles: { buttonStyle: 'sharp', headingScale: 1.2, sectionSpacing: 1.15, customCss: '& .ewd-h1,& .ewd-h2{font-weight:400}' },
  pages: [
    page('Home', '/', [
      nav({ variant: 'centered', cta: ['Enquire', '/contact'] }),
      hero({ layout: 'split', eyebrow: 'Weddings · Celebrations · Corporate', title: 'Unforgettable, down to the last detail.', sub: 'Full planning, design and on-the-day coordination for events that feel effortless.', primary: ['Start planning', '/contact'], secondary: ['Portfolio', '/portfolio'], image: photo('1520854221256-17451cc331bf', 1600), shape: 'arch' }),
      gallery({ variant: 'masonry', images: [[photo('1532712938310-34cb3982ef74', 1000)], [photo('1606744888344-493238951221', 1000)], [photo('1572715376701-98568319fd0b', 1000)], [photo('1573676048035-9c2a72b6a12a', 1000)], [photo('1537633552985-df8429e8048b', 1000)]] }, { bg: 'muted' }),
      features({ variant: 'numbered', title: 'How we work', items: [['I', 'Discover', 'Your story, style and priorities.'], ['II', 'Design', 'Mood boards, floor plans and suppliers.'], ['III', 'Deliver', 'We run the day so you can live it.']] }),
      quotes([['Velvet turned our vision into something more beautiful than we imagined.', 'Naledi & Chris', 'Wedding, Stellenbosch'], ['Our product launch was flawless.', 'Marketing Director', 'Luxury retail brand']], { variant: 'spotlight', avatars: false }, { bg: 'muted' }),
      cta({ variant: 'image', title: 'Now booking 2027', button: ['Enquire', '/contact'], image: photo('1604017011826-d3b4c23f8914', 1600) }),
      footer({ variant: 'compact', socials: ['Instagram', 'Pinterest'] }),
    ]),
    page('Portfolio', '/portfolio', [nav({ variant: 'centered', cta: ['Enquire', '/contact'] }), header('Portfolio'), gallery({ variant: 'grid', images: [[photo('1519741196428-6a2175fa2557', 1000), 'Garden wedding'], [photo('1618219908412-a29a1bb7b86e', 1000), 'Gala dinner'], [photo('1476224203421-9ac39bcb3327', 1000), 'Long-table dinner'], [photo('1515175192010-cf3250992719', 1000), 'Product launch'], [photo('1623783356340-95375aac85ce', 1000), 'Elopement'], [photo('1533091090875-1ff4acc497dd', 1000), 'Vineyard reception']] }), footer({ variant: 'compact', socials: ['Instagram'] })]),
    page('Packages', '/packages', [nav({ variant: 'centered', cta: ['Enquire', '/contact'] }), header('Planning packages'), pricing({ plans: [{ name: 'Day coordination', price: 'R15,000', features: ['Supplier liaison', 'Run sheet', 'On-the-day team'], cta: ['Enquire', '/contact'] }, { name: 'Partial planning', price: 'R35,000', features: ['Supplier sourcing', 'Design concept', 'Budget management', 'Day coordination'], featured: true, cta: ['Enquire', '/contact'] }, { name: 'Full planning', price: 'From R65,000', features: ['Everything, start to finish', 'Unlimited meetings', 'Bespoke design'], cta: ['Enquire', '/contact'] }] }), footer({ variant: 'compact', socials: ['Instagram'] })]),
    page('Contact', '/contact', [nav({ variant: 'centered' }), contact({ title: 'Tell us about your event', fields: [['Name', 'text', true], ['Email', 'email', true], ['Phone', 'tel', true], ['Event type & date', 'text', true], ['Guest count & budget', 'text', false], ['Your vision', 'textarea', false]], submit: 'Send enquiry', form: 'Event enquiry' }), footer({ variant: 'compact', socials: ['Instagram'] })]),
  ],
});

export const COMMUNITY_TEMPLATES = [graceCity, ignite, livingWaters, brightMinds, skillForge, linguaLab, soundwave, futureForward, velvet];
