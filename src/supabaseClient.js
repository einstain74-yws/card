import { createClient } from "@supabase/supabase-js";

/**
 * `.env` 의 VITE_* 가 비어 있어도 동작하도록 기본 프로젝트를 둡니다.
 * (anon 키는 클라이언트용 공개 키. 서비스 롤 키는 절대 넣지 마세요.)
 * 다른 프로젝트/키로 바꾸려면 .env 를 쓰면 됩니다.
 */
const DEFAULT_SUPABASE_URL = "https://wdswolfjacgtzutpdmvm.supabase.co";
const DEFAULT_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indkc3dvbGZqYWNndHp1dHBkbXZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcwNDA2MzMsImV4cCI6MjA5MjYxNjYzM30.VC9-mpcDdSz65zgfznQpVmC15jxfrkb607o2zH3xnSE";

const url = (
  (import.meta.env.VITE_SUPABASE_URL ?? DEFAULT_SUPABASE_URL) || ""
).trim();
const key = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY ?? DEFAULT_ANON_KEY) || ""
).trim();

/** @type {import("@supabase/supabase-js").SupabaseClient} */
export const supabase = createClient(url, key);

export function isSupabaseConfigured() {
  return Boolean(url && key);
}
