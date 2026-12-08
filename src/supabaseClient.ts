import { createClient } from "@supabase/supabase-js";

// The two values below are read from your .env file.
// You do NOT need to change this file — just fill in your .env file.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);
