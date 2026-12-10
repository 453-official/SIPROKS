import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/env";

/** Server client (RSC/route handlers); null bila belum dikonfigurasi. */
export async function createServerSupabase() {
  if (!isSupabaseConfigured()) return null;
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (
        items: Array<{ name: string; value: string; options?: Parameters<typeof store.set>[2] }>
      ) => {
        try {
          items.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // cookies bersifat read-only di RSC
        }
      }
    }
  });
}
