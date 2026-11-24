import type { ModifierGroup, ProductVariant, SiteBusiness } from './biz/types';

export type Breakpoint = 'desktop' | 'tablet' | 'mobile';

export type BlockType =
  | 'navbar' | 'hero' | 'logos' | 'features' | 'about' | 'stats' | 'gallery'
  | 'testimonials' | 'pricing' | 'team' | 'faq' | 'cta' | 'contact' | 'blog'
  | 'products' | 'video' | 'text' | 'image' | 'custom' | 'footer'
  | 'booking' | 'events' | 'collection' | 'newsletter' | 'search' | 'courses' | 'members' | 'bento' | 'marquee' | 'countdown';

export type Animation = 'none' | 'fade-up' | 'fade' | 'zoom' | 'slide-left' | 'slide-right' | 'blur' | 'rise';

export type Spacing = 'none' | 'sm' | 'md' | 'lg' | 'xl';
export type Background = 'default' | 'muted' | 'primary' | 'dark' | 'accent';

export interface BlockStyle {
  paddingY?: Spacing;
  align?: 'left' | 'center';
  background?: Background;
  columns?: number;
  hidden?: boolean;
  fullHeight?: boolean;
  // Design controls
  animation?: Animation;
  animDelay?: number; // ms
  stagger?: boolean;
  bgColor?: string;
  bgImage?: string;
  bgVideo?: string;
  overlay?: number; // 0-0.9
  textColor?: string;
  padTop?: number; // px, overrides paddingY
  padBottom?: number;
  width?: 'narrow' | 'normal' | 'wide' | 'full';
  divider?: 'none' | 'wave' | 'slant' | 'curve';
  anchor?: string;
  cssClass?: string;
}

export interface Block {
  id: string;
  type: BlockType;
  props: Record<string, any>;
  style: BlockStyle;
  /** Per-breakpoint overrides that cascade desktop → tablet → mobile. */
  responsive?: { tablet?: Partial<BlockStyle>; mobile?: Partial<BlockStyle> };
  /** Set when the block was inserted from a saved reusable component. */
  componentId?: string;
}

export interface PageSEO {
  title: string;
  description: string;
  ogImage?: string;
  noindex?: boolean;
}

export type PageAccess = 'public' | 'members';

export interface Page {
  id: string;
  title: string;
  path: string; // '/', '/about'
  seo: PageSEO;
  blocks: Block[];
  access?: PageAccess;
}

export type Radius = 'none' | 'sm' | 'md' | 'lg' | 'full';

export interface SiteTheme {
  primary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  headingFont: string;
  bodyFont: string;
  radius: Radius;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover: string;
  author: string;
  date: string;
  status: 'draft' | 'published';
  category?: string;
  tags?: string[];
  authorId?: string;
  publishAt?: string; // scheduled publishing (ISO)
  membersOnly?: boolean;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  currency: string;
  image: string;
  description: string;
  inStock: boolean;
  category?: string;
  compareAtPrice?: number;
  sku?: string;
  type?: 'physical' | 'digital' | 'subscription';
  interval?: 'month' | 'year';
  stock?: number | null; // null/undefined = unlimited
  variants?: ProductVariant[];
  variantLabel?: string; // e.g. "Size"
  gallery?: string[];
  featured?: boolean;
  /** Restaurant/menu add-ons priced on the server. */
  modifiers?: ModifierGroup[];
  dietary?: string[];
}

export interface CustomDomain {
  domain: string;
  status: 'pending' | 'verified' | 'active' | 'failed';
  verificationToken: string;
  sslStatus: 'none' | 'provisioning' | 'active';
  checkedAt?: string;
  /** Bought inside EWD: EWD set the DNS itself, so there's nothing for the owner to do. */
  purchased?: boolean;
}

export interface Site {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string;
  theme: SiteTheme;
  pages: Page[];
  collections: { posts: BlogPost[]; products: Product[] };
  settings: {
    favicon?: string;
    customHead: string;
    customBodyEnd: string;
    analyticsEnabled: boolean;
    language: string;
    /** Set at publish time from the owner's plan. */
    branding?: boolean;
    /** Admin working copy of a template (id), used by “Save as template”. */
    templateDraftOf?: string;
  };
  status: 'draft' | 'published';
  publishedAt?: string;
  publishedVersionId?: string;
  customDomain?: CustomDomain;
  templateId?: string;
  business?: SiteBusiness;
  createdAt: string;
  updatedAt: string;
}

export interface SiteVersion {
  id: string;
  siteId: string;
  label: string;
  kind: 'manual' | 'autosave' | 'publish' | 'ai';
  createdAt: string;
  snapshot: Site;
}

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  kind: 'image' | 'video' | 'file';
  size: number;
  createdAt: string;
}

export interface FormSubmission {
  id: string;
  siteId: string;
  form: string;
  data: Record<string, string>;
  createdAt: string;
}

export interface ReusableComponent {
  id: string;
  name: string;
  block: Block;
  createdAt: string;
}

export type PlanId = 'free' | 'starter' | 'pro' | 'business';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  plan: PlanId;
  billingProvider?: 'stripe' | 'payfast' | 'paystack';
  aiCreditsUsed: number;
  aiCreditsPeriodStart: string;
  createdAt: string;
  /** Building without an account — work is kept and transferred on sign-up. */
  isGuest?: boolean;
  /** Can manage the template library. */
  isAdmin?: boolean;
  /** Websites that get the paid plan's benefits (owner's choice, server-managed). */
  premiumSites?: string[];
  /** Welcome offer: when it was claimed / used (first payment made with it). */
  welcomeClaimedAt?: string;
  welcomeUsedAt?: string;
}

export interface UsageSummary {
  sites: number; sitesLimit: number;
  published: number; publishedLimit: number;
  aiUsed: number; aiLimit: number;
  storageMB: number; storageLimitMB: number;
  visits: { siteId: string; name: string; count: number }[]; visitLimit: number;
}

export interface AnalyticsSummary {
  views: number;
  visitors: number;
  submissions: number;
  series: { date: string; views: number }[];
  topPages: { path: string; views: number }[];
  daily?: { date: string; views: number; visitors: number }[];
  sources?: { name: string; visits: number }[];
  devices?: { name: string; visits: number }[];
  pagesPerVisitor?: number;
}
