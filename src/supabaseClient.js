import { createClient } from "@supabase/supabase-js";

/**
 * Supabase URL·anon 키는 저장소에 두지 않습니다.
 * 프로젝트 루트 `.env` 또는 Vercel 환경 변수에만 설정하세요.
 * - VITE_SUPABASE_URL
 * - VITE_SUPABASE_ANON_KEY (anon 키만. service_role 키는 넣지 마세요.)
 */
const url = (import.meta.env.VITE_SUPABASE_URL ?? "").trim();
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? "").trim();

/** @type {import("@supabase/supabase-js").SupabaseClient | null} */
export const supabase = url && key ? createClient(url, key) : null;

export function isSupabaseConfigured() {
  return supabase != null;
}
