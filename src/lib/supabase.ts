import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const supabaseConfig = {
  url: url ?? '',
  key: publishableKey ?? '',
  configured: Boolean(url && publishableKey && publishableKey.startsWith('sb_publishable_')),
}

export const supabase = createClient(
  supabaseConfig.url || 'https://placeholder.supabase.co',
  publishableKey || 'sb_publishable_placeholder',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
)

export type DbResult<T> = { data: T | null; error: string | null }

export function dbError(error: { message?: string } | null | undefined): string | null {
  return error?.message ?? null
}
