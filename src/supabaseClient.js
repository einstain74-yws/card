import { createClient } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseUrl } from "./supabase-config.js";

/**
 * URL·anon 키는 `src/supabase-config.js`에 담기며, 이 파일은
 * `npm run generate:supabase`(또는 `predev` / `prebuild:web`)로만 생성됩니다.
 * 환경: 프로젝트 루트 `.env` 또는 Vercel Environment Variables (VITE_*).
 * service_role 키는 사용하지 마세요.
 */
const url = supabaseUrl.trim();
const key = supabaseAnonKey.trim();

/** @type {import("@supabase/supabase-js").SupabaseClient | null} */
export const supabase = url && key ? createClient(url, key) : null;

export function isSupabaseConfigured() {
  return supabase != null;
}
