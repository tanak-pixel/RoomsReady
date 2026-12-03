import { makeHandler } from "../lib/outcomes.js";
import { openSupabase } from "../lib/supabase.js";

// Vercel shares this handler with the local server but writes to hosted storage.
let database;
export default makeHandler(() => {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) return null;
  database ??= openSupabase(SUPABASE_URL, SUPABASE_SECRET_KEY);
  return database;
});
