// The one connection to our Supabase project. Import `supabase` wherever the database is needed.
// The two values come from .env.local (never commit that file). See docs/SUPABASE_SETUP.md, step 7.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isConfigured = Boolean(url && key);

export const supabase = isConfigured ? createClient(url, key) : null;
