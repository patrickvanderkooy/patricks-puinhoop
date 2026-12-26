import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ddwtzxlxyrkstkrvmyef.supabase.co';
const SUPABASE_KEY = 'sb_publishable_kzhMMFHqTtWbdK3f7NYNdg_JeKeApTS';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);