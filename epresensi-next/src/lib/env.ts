export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://przyzadovuauxyzotrpn.supabase.co";

export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "sb_publishable_a-DXo0y0rbwELHxwnhBdpg_dbAdyX18";

export const EXISTING_APP_URL =
  process.env.NEXT_PUBLIC_EXISTING_APP_URL ?? "https://453-official.github.io/E-PRESENSI/";

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function existingAppPath(path: string): string {
  return `${EXISTING_APP_URL.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
}
