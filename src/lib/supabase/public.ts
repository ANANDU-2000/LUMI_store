import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/utils";

/** Cookie-less anon client for public, cacheable reads. Row Level Security limits it to published data. */
export function publicClient() {
  if (!isSupabaseConfigured()) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
