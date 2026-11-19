import { customAlphabet } from 'nanoid';
import type { Block, BlockStyle, BlockType } from './types';
import { art } from './images';

export type FieldType = 'text' | 'textarea' | 'image' | 'url' | 'select' | 'toggle' | 'number' | 'code' | 'list' | 'video' | 'collection' | 'datetime';

export interface Field {
  key: string;
  label: string;
  type: FieldType;
  options?: { value: string; label: string }[];
  itemFields?: Field[];
  itemLabel?: string;
  newItem?: () => Record<string, any>;
  help?: string;
}

export interface BlockDef {
  type: BlockType;
  label: string;
  category: 'Structure' | 'Content' | 'Media' | 'Social proof' | 'Commerce' | 'Conversion' | 'Business' | 'Advanced';
  description: string;
  fields: Field[];
  defaults: () => { props: Record<string, any>; style: BlockStyle };
}

const nano = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 12);
/** Alphanumeric ids (safe in URLs, hash routes and DNS labels). */
export const uid = (p = 'b') => `${p}${nano()}`;

const link = (label: string, href: string) => ({ id: uid('i'), label, href });

const LINK_FIELDS: Field[] = [
  { key: 'label', label: 'Label', type: 'text' },
  { key: 'href', label: 'Link', type: 'url' },
];

export const BLOCKS: Record<BlockType, BlockDef> = {
  navbar: {
    type: 'navbar', label: 'Navigation', category: 'Structure', description: 'Logo, menu and call to action',
    fields: [
      { key: 'brand', label: 'Brand name', type: 'text' },
      { key: 'logo', label: 'Logo image', type: 'image' },
      { key: 'links', label: 'Menu links', type: 'list', itemLabel: 'label', itemFields: LINK_FIELDS, newItem: () => link('New link', '/') },
      { key: 'ctaLabel', label: 'Button label', type: 'text' },
      { key: 'ctaHref', label: 'Button link', type: 'url' },
      { key: 'sticky', label: 'Sticky on scroll', type: 'toggle' },
      { key: 'variant', label: 'Design', type: 'select', options: [{ value: 'standard', label: 'Standard' }, { value: 'centered', label: 'Centered logo' }, { value: 'floating', label: 'Floating pill' }, { value: 'minimal', label: 'Minimal' }, { value: 'dark', label: 'Dark bar' }] },
    ],
    defaults: () => ({
      props: { brand: 'Brand', logo: '', links: [link('Home', '/'), link('About', '/about'), link('Contact', '/contact')], ctaLabel: 'Get started', ctaHref: '/contact', sticky: true },
      style: { paddingY: 'sm', background: 'default' },
    }),
  },
  hero: {
    type: 'hero', label: 'Hero', category: 'Structure', description: 'Big headline with image',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', type: 'text' },
      { key: 'title', label: 'Headline', type: 'textarea' },
      { key: 'subtitle', label: 'Subheadline', type: 'textarea' },
      { key: 'primaryLabel', label: 'Primary button', type: 'text' },
      { key: 'primaryHref', label: 'Primary link', type: 'url' },
      { key: 'secondaryLabel', label: 'Secondary button', type: 'text' },
      { key: 'secondaryHref', label: 'Secondary link', type: 'url' },
      { key: 'image', label: 'Image', type: 'image' },
      { key: 'layout', label: 'Layout', type: 'select', options: [{ value: 'split', label: 'Split' }, { value: 'centered', label: 'Centered' }, { value: 'cover', label: 'Cinematic image' }, { value: 'video', label: 'Video background' }, { value: 'wave', label: '3D flow wave' }, { value: 'editorial', label: 'Editorial' }, { value: 'minimal', label: 'Minimal type' }, { value: 'collage', label: 'Photo collage' }, { value: 'framed', label: 'Framed image' }] },
      { key: 'imageShape', label: 'Image shape', type: 'select', options: [{ value: 'rect', label: 'Rectangle' }, { value: 'arch', label: 'Arch' }, { value: 'circle', label: 'Circle' }, { value: 'blob', label: 'Organic' }, { value: 'framed', label: 'Framed' }, { value: 'portrait', label: 'Portrait' }] },
      { key: 'imageSide', label: 'Image side (split)', type: 'select', options: [{ value: 'right', label: 'Right' }, { value: 'left', label: 'Left' }] },
      { key: 'image2', label: 'Collage image 2', type: 'image' },
      { key: 'image3', label: 'Collage image 3', type: 'image' },
      { key: 'videoUrl', label: 'Background video', type: 'video', help: 'For the Video background layout: MP4 link, upload, YouTube or Vimeo.' },
    ],
    defaults: () => ({
      props: { eyebrow: 'Welcome', title: 'A headline that says exactly what you do', subtitle: 'One or two sentences that explain the value you bring and who it is for.', primaryLabel: 'Get started', primaryHref: '/contact', secondaryLabel: 'Learn more', secondaryHref: '/about', image: art('hero', 'scene'), layout: 'split' },
      style: { paddingY: 'xl', background: 'default', align: 'left' },
    }),
  },
  logos: {
    type: 'logos', label: 'Logo strip', category: 'Social proof', description: 'Trusted-by brand names',
    fields: [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'items', label: 'Names', type: 'list', itemLabel: 'name', itemFields: [{ key: 'name', label: 'Name', type: 'text' }], newItem: () => ({ id: uid('i'), name: 'Company' }) },
    ],
    defaults: () => ({ props: { title: 'Trusted by teams at', items: ['Northwind', 'Lumen', 'Atlas & Co', 'Kestrel', 'Meridian'].map((name) => ({ id: uid('i'), name })) }, style: { paddingY: 'md', background: 'muted', align: 'center' } }),
  },
  features: {
    type: 'features', label: 'Features', category: 'Content', description: 'Grid of benefits or services',
    fields: [
      { key: 'variant', label: 'Design', type: 'select', options: [{ value: 'cards', label: 'Cards' }, { value: 'minimal', label: 'Minimal' }, { value: 'list', label: 'Split list' }, { value: 'numbered', label: 'Numbered' }] },
      { key: 'eyebrow', label: 'Eyebrow', type: 'text' },
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'subtitle', label: 'Subtitle', type: 'textarea' },
      { key: 'items', label: 'Items', type: 'list', itemLabel: 'title', itemFields: [{ key: 'icon', label: 'Icon (emoji or symbol)', type: 'text' }, { key: 'title', label: 'Title', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' }], newItem: () => ({ id: uid('i'), icon: '✦', title: 'New feature', text: 'Describe this feature.' }) },
    ],
    defaults: () => ({
      props: { eyebrow: 'What we do', title: 'Everything you need', subtitle: 'A short sentence introducing the list below.', items: [
        { id: uid('i'), icon: '✦', title: 'Thoughtful design', text: 'Crafted with care so every detail feels intentional.' },
        { id: uid('i'), icon: '◎', title: 'Built to perform', text: 'Fast, accessible and reliable on every device.' },
        { id: uid('i'), icon: '↗', title: 'Grows with you', text: 'Start simple and scale as your needs evolve.' },
      ] },
      style: { paddingY: 'lg', background: 'default', align: 'center', columns: 3 },
    }),
  },
  about: {
    type: 'about', label: 'Image + text', category: 'Content', description: 'Story section with image',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', type: 'text' },
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'text', label: 'Text', type: 'textarea' },
      { key: 'image', label: 'Image', type: 'image' },
      { key: 'imageSide', label: 'Image side', type: 'select', options: [{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] },
      { key: 'variant', label: 'Design', type: 'select', options: [{ value: 'split', label: 'Side by side' }, { value: 'overlap', label: 'Overlapping card' }, { value: 'banner', label: 'Wide image' }] },
      { key: 'imageShape', label: 'Image shape', type: 'select', options: [{ value: 'rect', label: 'Rectangle' }, { value: 'arch', label: 'Arch' }, { value: 'circle', label: 'Circle' }, { value: 'blob', label: 'Organic' }, { value: 'portrait', label: 'Portrait' }] },
      { key: 'ctaLabel', label: 'Button label', type: 'text' },
      { key: 'ctaHref', label: 'Button link', type: 'url' },
    ],
    defaults: () => ({ props: { eyebrow: 'Our story', title: 'Built on a simple idea', text: 'Tell visitors where you came from, what you believe and why it matters to them. Keep it human and specific.', image: art('about', 'interior'), imageSide: 'left', ctaLabel: '', ctaHref: '' }, style: { paddingY: 'lg', background: 'default', align: 'left' } }),
  },
  stats: {
    type: 'stats', label: 'Stats', category: 'Social proof', description: 'Key numbers',
    fields: [
      { key: 'variant', label: 'Design', type: 'select', options: [{ value: 'plain', label: 'Plain' }, { value: 'cards', label: 'Cards' }, { value: 'divided', label: 'Divided' }] },
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'items', label: 'Stats', type: 'list', itemLabel: 'label', itemFields: [{ key: 'value', label: 'Value', type: 'text' }, { key: 'label', label: 'Label', type: 'text' }], newItem: () => ({ id: uid('i'), value: '100+', label: 'Label' }) },
    ],
    defaults: () => ({ props: { title: '', items: [{ id: uid('i'), value: '12+', label: 'Years of experience' }, { id: uid('i'), value: '850', label: 'Happy clients' }, { id: uid('i'), value: '4.9★', label: 'Average rating' }, { id: uid('i'), value: '24h', label: 'Response time' }] }, style: { paddingY: 'md', background: 'primary', align: 'center' } }),
  },
  gallery: {
    type: 'gallery', label: 'Gallery', category: 'Media', description: 'Image grid',
    fields: [
      { key: 'variant', label: 'Design', type: 'select', options: [{ value: 'grid', label: 'Grid' }, { value: 'masonry', label: 'Masonry' }, { value: 'carousel', label: 'Carousel' }] },
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'images', label: 'Images', type: 'list', itemLabel: 'caption', itemFields: [{ key: 'src', label: 'Image', type: 'image' }, { key: 'caption', label: 'Caption', type: 'text' }, { key: 'alt', label: 'Alt text (describes the image for screen readers & Google)', type: 'text' }], newItem: () => ({ id: uid('i'), src: art(uid(), 'scene'), caption: '' }) },
    ],
    defaults: () => ({ props: { title: 'Gallery', images: [0, 1, 2, 3, 4, 5].map((i) => ({ id: uid('i'), src: art('gal' + i, i % 2 ? 'interior' : 'scene'), caption: '' })) }, style: { paddingY: 'lg', background: 'default', align: 'center', columns: 3 } }),
  },
  testimonials: {
    type: 'testimonials', label: 'Testimonials', category: 'Social proof', description: 'Customer quotes',
    fields: [
      { key: 'variant', label: 'Design', type: 'select', options: [{ value: 'cards', label: 'Cards' }, { value: 'spotlight', label: 'Spotlight carousel' }, { value: 'marquee', label: 'Scrolling marquee' }] },
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'items', label: 'Quotes', type: 'list', itemLabel: 'name', itemFields: [{ key: 'quote', label: 'Quote', type: 'textarea' }, { key: 'name', label: 'Name', type: 'text' }, { key: 'role', label: 'Role', type: 'text' }, { key: 'avatar', label: 'Photo', type: 'image' }], newItem: () => ({ id: uid('i'), quote: 'A great experience.', name: 'Customer', role: '', avatar: art('Customer', 'avatar') }) },
    ],
    defaults: () => ({ props: { title: 'What people say', items: [
      { id: uid('i'), quote: 'They understood exactly what we needed and delivered beyond it. Couldn’t recommend them more.', name: 'Thandi Mokoena', role: 'Founder, Lumen Studio', avatar: art('Thandi Mokoena', 'avatar') },
      { id: uid('i'), quote: 'Professional, quick and genuinely kind people to work with.', name: 'Pieter van Wyk', role: 'Operations Lead', avatar: art('Pieter van Wyk', 'avatar') },
      { id: uid('i'), quote: 'The results spoke for themselves within the first month.', name: 'Aisha Patel', role: 'Marketing Director', avatar: art('Aisha Patel', 'avatar') },
    ] }, style: { paddingY: 'lg', background: 'muted', align: 'center', columns: 3 } }),
  },
  pricing: {
    type: 'pricing', label: 'Pricing', category: 'Commerce', description: 'Plans and prices',
    fields: [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'subtitle', label: 'Subtitle', type: 'textarea' },
      { key: 'plans', label: 'Plans', type: 'list', itemLabel: 'name', itemFields: [{ key: 'name', label: 'Name', type: 'text' }, { key: 'price', label: 'Price', type: 'text' }, { key: 'period', label: 'Period', type: 'text' }, { key: 'features', label: 'Features (one per line)', type: 'textarea' }, { key: 'ctaLabel', label: 'Button', type: 'text' }, { key: 'ctaHref', label: 'Button link', type: 'url' }, { key: 'featured', label: 'Highlight', type: 'toggle' }], newItem: () => ({ id: uid('i'), name: 'Plan', price: 'R0', period: '/mo', features: 'Feature', ctaLabel: 'Choose', ctaHref: '/contact', featured: false }) },
    ],
    defaults: () => ({ props: { title: 'Simple, honest pricing', subtitle: 'Pick the plan that fits. Change any time.', plans: [
      { id: uid('i'), name: 'Basic', price: 'R499', period: '/mo', features: 'Core service\nEmail support\nMonthly report', ctaLabel: 'Choose Basic', ctaHref: '/contact', featured: false },
      { id: uid('i'), name: 'Growth', price: 'R999', period: '/mo', features: 'Everything in Basic\nPriority support\nWeekly check-ins', ctaLabel: 'Choose Growth', ctaHref: '/contact', featured: true },
      { id: uid('i'), name: 'Premium', price: 'R1,999', period: '/mo', features: 'Everything in Growth\nDedicated manager\nCustom work', ctaLabel: 'Choose Premium', ctaHref: '/contact', featured: false },
    ] }, style: { paddingY: 'lg', background: 'default', align: 'center', columns: 3 } }),
  },
  team: {
    type: 'team', label: 'Team', category: 'Content', description: 'People behind the brand',
    fields: [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'items', label: 'People', type: 'list', itemLabel: 'name', itemFields: [{ key: 'photo', label: 'Photo', type: 'image' }, { key: 'name', label: 'Name', type: 'text' }, { key: 'role', label: 'Role', type: 'text' }], newItem: () => ({ id: uid('i'), photo: art('New Person', 'avatar'), name: 'New Person', role: 'Role' }) },
    ],
    defaults: () => ({ props: { title: 'Meet the team', items: ['Lerato Dube|Director', 'James Botha|Lead Designer', 'Nomsa Khumalo|Client Success', 'Ryan Pillay|Engineer'].map((s) => { const [name, role] = s.split('|'); return { id: uid('i'), photo: art(name, 'avatar'), name, role }; }) }, style: { paddingY: 'lg', background: 'default', align: 'center', columns: 4 } }),
  },
  faq: {
    type: 'faq', label: 'FAQ', category: 'Content', description: 'Questions and answers',
    fields: [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'items', label: 'Questions', type: 'list', itemLabel: 'q', itemFields: [{ key: 'q', label: 'Question', type: 'text' }, { key: 'a', label: 'Answer', type: 'textarea' }], newItem: () => ({ id: uid('i'), q: 'New question?', a: 'Answer.' }) },
    ],
    defaults: () => ({ props: { title: 'Frequently asked questions', items: [
      { id: uid('i'), q: 'How long does it take?', a: 'Most projects are completed within two to four weeks, depending on scope.' },
      { id: uid('i'), q: 'Do you offer support afterwards?', a: 'Yes. Every plan includes ongoing support and you can reach us by email or phone.' },
      { id: uid('i'), q: 'Can I change my plan later?', a: 'Absolutely — upgrade or downgrade at any time.' },
    ] }, style: { paddingY: 'lg', background: 'default', align: 'left' } }),
  },
  cta: {
    type: 'cta', label: 'Call to action', category: 'Conversion', description: 'Banner with a button',
    fields: [
      { key: 'variant', label: 'Design', type: 'select', options: [{ value: 'center', label: 'Centered' }, { value: 'split', label: 'Split row' }, { value: 'boxed', label: 'Boxed panel' }, { value: 'image', label: 'Image background' }] },
      { key: 'image', label: 'Background image', type: 'image' },
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'text', label: 'Text', type: 'textarea' },
      { key: 'buttonLabel', label: 'Button', type: 'text' },
      { key: 'buttonHref', label: 'Button link', type: 'url' },
    ],
    defaults: () => ({ props: { title: 'Ready to get started?', text: 'Tell us about your project and we’ll get back to you within one business day.', buttonLabel: 'Contact us', buttonHref: '/contact' }, style: { paddingY: 'lg', background: 'dark', align: 'center' } }),
  },
  contact: {
    type: 'contact', label: 'Contact form', category: 'Conversion', description: 'Form with contact details',
    fields: [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'text', label: 'Text', type: 'textarea' },
      { key: 'email', label: 'Email', type: 'text' },
      { key: 'phone', label: 'Phone', type: 'text' },
      { key: 'address', label: 'Address', type: 'textarea' },
      { key: 'formName', label: 'Form name', type: 'text', help: 'Submissions appear under this name in your dashboard.' },
      { key: 'fields', label: 'Form fields', type: 'list', itemLabel: 'label', itemFields: [{ key: 'label', label: 'Label', type: 'text' }, { key: 'kind', label: 'Type', type: 'select', options: [{ value: 'text', label: 'Text' }, { value: 'email', label: 'Email' }, { value: 'tel', label: 'Phone' }, { value: 'textarea', label: 'Long text' }] }, { key: 'required', label: 'Required', type: 'toggle' }], newItem: () => ({ id: uid('i'), label: 'Field', kind: 'text', required: false }) },
      { key: 'submitLabel', label: 'Submit button', type: 'text' },
      { key: 'successMessage', label: 'Success message', type: 'text' },
    ],
    defaults: () => ({ props: { title: 'Get in touch', text: 'Send us a message and we’ll reply as soon as we can.', email: 'hello@example.com', phone: '+27 00 000 0000', address: 'Kimberley, Northern Cape', formName: 'Contact', fields: [
      { id: uid('i'), label: 'Name', kind: 'text', required: true },
      { id: uid('i'), label: 'Email', kind: 'email', required: true },
      { id: uid('i'), label: 'Message', kind: 'textarea', required: true },
    ], submitLabel: 'Send message', successMessage: 'Thanks! We’ll be in touch shortly.' }, style: { paddingY: 'lg', background: 'muted', align: 'left' } }),
  },
  blog: {
    type: 'blog', label: 'Blog posts', category: 'Content', description: 'Latest posts from your blog',
    fields: [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'limit', label: 'Number of posts', type: 'number' },
      { key: 'category', label: 'Only this category (optional)', type: 'text' },
    ],
    defaults: () => ({ props: { title: 'From the journal', limit: 3 }, style: { paddingY: 'lg', background: 'default', align: 'left', columns: 3 } }),
  },
  products: {
    type: 'products', label: 'Products', category: 'Commerce', description: 'Shop grid from your catalogue',
    fields: [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'limit', label: 'Number of products', type: 'number' },
      { key: 'buttonLabel', label: 'Button label', type: 'text' },
      { key: 'category', label: 'Only this category (optional)', type: 'text' },
      { key: 'showFilters', label: 'Show category tabs', type: 'toggle' },
    ],
    defaults: () => ({ props: { title: 'Shop', limit: 6, buttonLabel: 'Add to cart' }, style: { paddingY: 'lg', background: 'default', align: 'left', columns: 3 } }),
  },
  video: {
    type: 'video', label: 'Video', category: 'Media', description: 'YouTube, Vimeo or uploaded video',
    fields: [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'url', label: 'Video URL', type: 'video', help: 'YouTube, Vimeo or a direct .mp4 link' },
      { key: 'poster', label: 'Poster image', type: 'image' },
    ],
    defaults: () => ({ props: { title: '', url: '', poster: art('video', 'abstract') }, style: { paddingY: 'lg', background: 'default', align: 'center' } }),
  },
  text: {
    type: 'text', label: 'Text', category: 'Content', description: 'Heading and rich paragraph',
    fields: [
      { key: 'title', label: 'Heading', type: 'text' },
      { key: 'body', label: 'Body', type: 'textarea' },
    ],
    defaults: () => ({ props: { title: 'A section heading', body: 'Write anything here. Click the text on the canvas to edit it directly.' }, style: { paddingY: 'md', background: 'default', align: 'left' } }),
  },
  image: {
    type: 'image', label: 'Image', category: 'Media', description: 'Single image with caption',
    fields: [
      { key: 'src', label: 'Image', type: 'image' },
      { key: 'alt', label: 'Alt text', type: 'text' },
      { key: 'caption', label: 'Caption', type: 'text' },
      { key: 'width', label: 'Width', type: 'select', options: [{ value: 'narrow', label: 'Narrow' }, { value: 'wide', label: 'Wide' }, { value: 'full', label: 'Full bleed' }] },
    ],
    defaults: () => ({ props: { src: art('image', 'scene'), alt: '', caption: '', width: 'wide' }, style: { paddingY: 'md', background: 'default', align: 'center' } }),
  },
  custom: {
    type: 'custom', label: 'Custom code', category: 'Advanced', description: 'Embed HTML, CSS or widgets',
    fields: [
      { key: 'html', label: 'HTML', type: 'code', help: 'Rendered in a sandboxed frame on your published site.' },
      { key: 'height', label: 'Height (px)', type: 'number' },
    ],
    defaults: () => ({ props: { html: '<div style="font-family:system-ui;padding:24px;text-align:center">Your custom HTML here</div>', height: 160 }, style: { paddingY: 'md', background: 'default' } }),
  },
  footer: {
    type: 'footer', label: 'Footer', category: 'Structure', description: 'Links, contact and copyright',
    fields: [
      { key: 'brand', label: 'Brand', type: 'text' },
      { key: 'tagline', label: 'Tagline', type: 'textarea' },
      { key: 'links', label: 'Links', type: 'list', itemLabel: 'label', itemFields: LINK_FIELDS, newItem: () => link('Link', '/') },
      { key: 'socials', label: 'Social links', type: 'list', itemLabel: 'label', itemFields: LINK_FIELDS, newItem: () => link('Instagram', 'https://instagram.com') },
      { key: 'copyright', label: 'Copyright', type: 'text' },
      { key: 'variant', label: 'Design', type: 'select', options: [{ value: 'columns', label: 'Columns' }, { value: 'wordmark', label: 'Big wordmark' }, { value: 'compact', label: 'Compact' }] },
    ],
    defaults: () => ({ props: { brand: 'Brand', tagline: 'A short line about who you are.', links: [link('Home', '/'), link('About', '/about'), link('Contact', '/contact')], socials: [link('Instagram', 'https://instagram.com'), link('Facebook', 'https://facebook.com')], copyright: `© ${new Date().getFullYear()} Brand. All rights reserved.` }, style: { paddingY: 'md', background: 'dark', align: 'left' } }),
  },
  bento: {
    type: 'bento', label: 'Bento grid', category: 'Content', description: 'Asymmetric feature mosaic',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', type: 'text' }, { key: 'title', label: 'Title', type: 'text' }, { key: 'subtitle', label: 'Subtitle', type: 'textarea' },
      { key: 'items', label: 'Tiles', type: 'list', itemLabel: 'title', itemFields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' }, { key: 'image', label: 'Image', type: 'image' }, { key: 'size', label: 'Size', type: 'select', options: [{ value: 'small', label: 'Small' }, { value: 'wide', label: 'Wide' }, { value: 'tall', label: 'Tall' }, { value: 'large', label: 'Large' }] }], newItem: () => ({ id: uid('i'), title: 'New tile', text: 'Describe it.', image: '', size: 'small' }) },
    ],
    defaults: () => ({ props: { eyebrow: 'Why us', title: 'Designed around you', subtitle: '', items: [
      { id: uid('i'), title: 'Crafted with intent', text: 'Every detail considered, nothing wasted.', image: art('bento1', 'abstract'), size: 'large' },
      { id: uid('i'), title: 'Fast', text: 'Lightning quick on every device.', image: '', size: 'small' },
      { id: uid('i'), title: 'Personal', text: 'Real people, real support.', image: '', size: 'small' },
      { id: uid('i'), title: 'Proven', text: 'Trusted by hundreds of happy clients.', image: art('bento2', 'scene'), size: 'wide' },
    ] }, style: { paddingY: 'lg', background: 'default', align: 'left', animation: 'fade-up', stagger: true } }),
  },
  marquee: {
    type: 'marquee', label: 'Marquee band', category: 'Content', description: 'Scrolling text ribbon',
    fields: [
      { key: 'items', label: 'Phrases', type: 'list', itemLabel: 'text', itemFields: [{ key: 'text', label: 'Text', type: 'text' }], newItem: () => ({ id: uid('i'), text: 'New phrase' }) },
      { key: 'separator', label: 'Separator', type: 'text' }, { key: 'speed', label: 'Seconds per loop', type: 'number' },
    ],
    defaults: () => ({ props: { items: ['Design', 'Strategy', 'Websites', 'Brand', 'Content'].map((text) => ({ id: uid('i'), text })), separator: '✦', speed: 30 }, style: { paddingY: 'none', background: 'primary' } }),
  },
  countdown: {
    type: 'countdown', label: 'Countdown', category: 'Conversion', description: 'Timer to a launch or event',
    fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' }, { key: 'target', label: 'Counts down to', type: 'datetime' }, { key: 'doneText', label: 'Message when finished', type: 'text' }, { key: 'ctaLabel', label: 'Button', type: 'text' }, { key: 'ctaHref', label: 'Button link', type: 'url' }],
    defaults: () => ({ props: { title: 'Doors open soon', text: 'Be first in line.', target: new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 16), doneText: 'We’re live!', ctaLabel: 'Get notified', ctaHref: '/contact' }, style: { paddingY: 'lg', background: 'dark', align: 'center' } }),
  },
  booking: {
    type: 'booking', label: 'Booking widget', category: 'Business', description: 'Appointments, classes, tables & rooms',
    fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'subtitle', label: 'Subtitle', type: 'textarea' }, { key: 'kind', label: 'Show', type: 'select', options: [{ value: 'all', label: 'All services' }, { value: 'appointment', label: 'Appointments' }, { value: 'class', label: 'Classes' }, { value: 'table', label: 'Table reservations' }, { value: 'room', label: 'Rooms' }] }],
    defaults: () => ({ props: { title: 'Book online', subtitle: 'Choose a service and a time that suits you.', kind: 'all' }, style: { paddingY: 'lg', background: 'muted', align: 'left' } }),
  },
  events: {
    type: 'events', label: 'Events & tickets', category: 'Business', description: 'Upcoming events, RSVP & ticket sales',
    fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'subtitle', label: 'Subtitle', type: 'textarea' }, { key: 'limit', label: 'Number of events', type: 'number' }],
    defaults: () => ({ props: { title: 'Upcoming events', subtitle: '', limit: 6 }, style: { paddingY: 'lg', background: 'default', align: 'left' } }),
  },
  collection: {
    type: 'collection', label: 'Collection list', category: 'Business', description: 'Listings: properties, menus, projects…',
    fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'subtitle', label: 'Subtitle', type: 'textarea' }, { key: 'collectionId', label: 'Collection', type: 'collection' }, { key: 'layout', label: 'Layout', type: 'select', options: [{ value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }] }, { key: 'filterField', label: 'Filter by field key (optional)', type: 'text' }, { key: 'showFilters', label: 'Show search & filters', type: 'toggle' }, { key: 'enquiry', label: 'Enquiry form on items', type: 'toggle' }],
    defaults: () => ({ props: { title: 'Listings', subtitle: '', collectionId: '', layout: 'grid', filterField: '', showFilters: true, enquiry: true }, style: { paddingY: 'lg', background: 'default', align: 'left', columns: 3 } }),
  },
  newsletter: {
    type: 'newsletter', label: 'Newsletter signup', category: 'Conversion', description: 'Capture leads into your CRM',
    fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' }, { key: 'buttonLabel', label: 'Button', type: 'text' }, { key: 'tag', label: 'Tag new contacts as', type: 'text' }, { key: 'successMessage', label: 'Success message', type: 'text' }],
    defaults: () => ({ props: { title: 'Stay in the loop', text: 'News, offers and the occasional good idea. No spam.', buttonLabel: 'Subscribe', tag: '', successMessage: 'You’re subscribed — welcome!' }, style: { paddingY: 'lg', background: 'muted', align: 'center' } }),
  },
  search: {
    type: 'search', label: 'Site search', category: 'Advanced', description: 'Search pages, posts & products',
    fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'placeholder', label: 'Placeholder', type: 'text' }],
    defaults: () => ({ props: { title: 'Search', placeholder: 'What are you looking for?' }, style: { paddingY: 'lg', background: 'default', align: 'left' } }),
  },
  courses: {
    type: 'courses', label: 'Courses', category: 'Business', description: 'Online courses with progress tracking',
    fields: [{ key: 'title', label: 'Title', type: 'text' }],
    defaults: () => ({ props: { title: 'Courses' }, style: { paddingY: 'lg', background: 'default', align: 'left', columns: 3 } }),
  },
  members: {
    type: 'members', label: 'Member login', category: 'Business', description: 'Sign up / sign in for members',
    fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'subtitle', label: 'Subtitle', type: 'textarea' }],
    defaults: () => ({ props: { title: 'Members area', subtitle: 'Sign in or create a free account.' }, style: { paddingY: 'lg', background: 'muted', align: 'center' } }),
  },
};


export const BLOCK_ORDER: BlockType[] = ['navbar', 'hero', 'logos', 'features', 'bento', 'about', 'stats', 'marquee', 'gallery', 'video', 'testimonials', 'team', 'pricing', 'products', 'booking', 'events', 'collection', 'courses', 'members', 'blog', 'faq', 'cta', 'countdown', 'newsletter', 'contact', 'search', 'text', 'image', 'custom', 'footer'];

export function createBlock(type: BlockType, overrides?: Record<string, any>): Block {
  const d = BLOCKS[type].defaults();
  return { id: uid(), type, props: { ...d.props, ...overrides }, style: d.style };
}

/** Effective style for a breakpoint (desktop → tablet → mobile cascade). */
export function resolveStyle(block: Block, bp: 'desktop' | 'tablet' | 'mobile'): Required<Pick<Block, 'style'>>['style'] {
  const s = { ...block.style };
  if (bp === 'tablet' || bp === 'mobile') Object.assign(s, block.responsive?.tablet);
  if (bp === 'mobile') Object.assign(s, block.responsive?.mobile);
  return s;
}

/** Deep clone with fresh ids — used for duplicate & reusable components. */
export function cloneBlock(block: Block): Block {
  const fresh = (v: any): any => {
    if (Array.isArray(v)) return v.map(fresh);
    if (v && typeof v === 'object') {
      const o: any = {};
      for (const k of Object.keys(v)) o[k] = k === 'id' && typeof v[k] === 'string' ? uid('i') : fresh(v[k]);
      return o;
    }
    return v;
  };
  return { ...fresh(block), id: uid() };
}
