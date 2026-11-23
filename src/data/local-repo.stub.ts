import type { Repo } from './repo';

/**
 * Stand-in for the in-browser demo store in live builds (Supabase configured). The live app never uses the demo store,
 * so leaving it out keeps the demo data and its business engine out of every page's download.
 */
export const localRepo = null as unknown as Repo;
