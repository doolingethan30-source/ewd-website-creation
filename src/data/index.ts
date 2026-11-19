import { isDemo } from '@/lib/env';
import { localRepo } from './local-repo';
import { supabaseRepo } from './supabase-repo';
import type { Repo } from './repo';

export const repo: Repo = isDemo ? localRepo : supabaseRepo;
export { RepoError } from './repo';
