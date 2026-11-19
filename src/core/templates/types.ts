/**
 * Template format. A template is plain JSON (no functions) so administrators can
 * create, edit, publish and remove templates as data — stored in the database —
 * without changing application code. Built-in templates use the same format.
 *
 * String tokens: {{name}} {{location}} {{at}} (" in Kimberley" or "") {{year}} {{email}} {{phone}} {{domain}}
 * Date tokens:   {{date:+30:18:00}} → ISO datetime 30 days from now at 18:00
 * Image refs:    "art:<kind>:<seed>" → illustration in the template palette (or any https/data URL)
 */
import type { BookingService, ContentCollection, Course, GlobalStyles, SiteEvent, StaffMember } from '../biz/types';
import type { Block, BlogPost, Page, Product, SiteTheme } from '../types';

export const TEMPLATE_CATEGORIES = [
  'Business & Corporate', 'Real Estate', 'Online Stores', 'Restaurants & Cafés', 'Hotels & Accommodation', 'Agencies & Creative',
  'Photography & Portfolios', 'Personal Brands', 'Fitness & Wellness', 'Churches & Ministries', 'Education & Courses', 'Events & Entertainment',
  'Construction & Architecture', 'Beauty & Salons', 'Medical & Healthcare', 'Technology & SaaS', 'Automotive', 'Travel & Tourism',
] as const;
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];

export const TEMPLATE_STYLES = ['Luxury', 'Minimal', 'Bold', 'Editorial', 'Warm', 'Tech', 'Playful', 'Dark', 'Classic', 'Organic'] as const;
export type TemplateStyle = (typeof TEMPLATE_STYLES)[number];

export const TEMPLATE_FEATURES = {
  bookings: 'Online bookings', store: 'Online store', blog: 'Blog', events: 'Events & tickets', courses: 'Online courses', members: 'Members area',
  listings: 'Listings & filters', menu: 'Menu', gallery: 'Gallery', pricing: 'Pricing', forms: 'Contact forms', newsletter: 'Newsletter',
} as const;
export type TemplateFeature = keyof typeof TEMPLATE_FEATURES;

export type BlockSpec = Pick<Block, 'type' | 'props' | 'style'> & { responsive?: Block['responsive'] };
export interface PageSpec { title: string; path: string; seo?: { title?: string; description?: string }; access?: Page['access']; blocks: BlockSpec[] }

export interface TemplateBusiness {
  services?: Omit<BookingService, 'id'>[];
  staff?: Omit<StaffMember, 'id'>[];
  events?: (Omit<SiteEvent, 'id' | 'tickets'> & { tickets: { name: string; price: number; quantity: number }[] })[];
  collections?: (Omit<ContentCollection, 'id' | 'items'> & { items: Record<string, any>[] })[];
  courses?: (Omit<Course, 'id' | 'lessons'> & { lessons: { title: string; content: string; minutes: number; videoUrl?: string }[] })[];
  members?: { enabled: boolean; allowSignup: boolean; welcome: string };
  categories?: string[];
}

export interface TemplateMeta {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: TemplateCategory;
  industries: string[];
  styles: TemplateStyle[];
  keywords: string[];
  features: TemplateFeature[];
  premium: boolean;
  featured: boolean;
  popularity: number; // 0–100, seeded for built-ins, incremented by usage
  addedAt: string; // ISO date
  version: number;
  status: 'published' | 'draft';
  source: 'builtin' | 'custom';
  defaultName: string;
  palette: [string, string, string, string, string]; // ink, main, soft, background, accent — for imagery
}

export interface TemplateDef extends TemplateMeta {
  theme: SiteTheme;
  globalStyles?: Partial<GlobalStyles>;
  pages: PageSpec[];
  products?: (Omit<Product, 'id' | 'currency' | 'inStock'> & { inStock?: boolean })[];
  posts?: Omit<BlogPost, 'id' | 'slug' | 'status' | 'date'>[];
  business?: TemplateBusiness;
  /** Admin-only notes; not shown publicly. */
  notes?: string;
}

/** Light summary for listings (no page content). */
export type TemplateSummary = TemplateMeta & { pageTitles: string[]; theme: SiteTheme };
export const summarize = (t: TemplateDef): TemplateSummary => {
  const { pages, products: _p, posts: _po, business: _b, globalStyles: _g, notes: _n, ...meta } = t;
  return { ...meta, pageTitles: pages.map((p) => p.title) };
};
