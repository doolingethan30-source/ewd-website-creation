// NOTE: each variable must be referenced literally so Next.js / Vite can inline it at build time.
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  rootDomain: process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'ewdmarketing.co.za',
  appUrl: process.env.NEXT_PUBLIC_APP_URL || '',
  /** Show the Stripe option only when it's set up (NEXT_PUBLIC_STRIPE_ENABLED=1). */
  stripeEnabled: process.env.NEXT_PUBLIC_STRIPE_ENABLED === '1',
  forceDemo: process.env.NEXT_PUBLIC_DEMO_MODE === '1',
  /** True for the static, serverless preview build (no API routes available). */
  staticPreview: process.env.NEXT_PUBLIC_STATIC_PREVIEW === '1',
};

export const isDemo = env.forceDemo || !env.supabaseUrl || !env.supabaseAnonKey;
