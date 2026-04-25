/**
 * Supabase `public.memory_card_scores` 스키마와 1:1로 맞춘 점수 기록.
 * 컬럼: id, created_at, player_name, flips, pair_attempts, pairs_total, duration_ms, client_session
 */
import { isSupabaseConfigured, supabase } from "./supabaseClient.js";

export const SCORES_TABLE = "memory_card_scores";

/**
 * @param {{
 *   playerName: string | null;
 *   flips: number;
 *   pairAttempts: number;
 *   pairsTotal: number;
 *   durationMs: number;
 *   clientSession: string | null;
 * }} p
 * @returns {Promise<{ error: Error | null }>}
 */
export async function submitGameScore(p) {
  if (!isSupabaseConfigured() || !supabase) {
    return { error: new Error("Supabase URL/키가 없습니다.") };
  }
  const { error } = await supabase.from(SCORES_TABLE).insert({
    player_name: p.playerName,
    flips: p.flips,
    pair_attempts: p.pairAttempts,
    pairs_total: p.pairsTotal,
    duration_ms: p.durationMs,
    client_session: p.clientSession,
  });
  return { error: error ? new Error(error.message) : null };
}

/**
 * 8쌍 클리어 기록(상위 N). 쌍 시도·뒤집기·클리어 소요(낮을수록 유리) 순.
 * @param {number} [limit]
 */
export async function fetchTopScores(limit = 15) {
  if (!isSupabaseConfigured() || !supabase) {
    return { data: null, error: new Error("Supabase URL/키가 없습니다.") };
  }
  const cap = Math.max(80, limit * 5);
  const { data, error } = await supabase
    .from(SCORES_TABLE)
    .select("player_name, flips, pair_attempts, duration_ms, created_at, pairs_total")
    .eq("pairs_total", 8)
    .order("pair_attempts", { ascending: true })
    .order("flips", { ascending: true })
    .limit(cap);
  if (error) {
    return { data: null, error: new Error(error.message) };
  }
  const rows = data ?? [];
  rows.sort((a, b) => {
    if (a.pair_attempts !== b.pair_attempts) {
      return a.pair_attempts - b.pair_attempts;
    }
    if (a.flips !== b.flips) {
      return a.flips - b.flips;
    }
    const da = a.duration_ms != null ? a.duration_ms : Number.MAX_SAFE_INTEGER;
    const db = b.duration_ms != null ? b.duration_ms : Number.MAX_SAFE_INTEGER;
    if (da !== db) {
      return da - db;
    }
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });
  return { data: rows.slice(0, limit), error: null };
}
