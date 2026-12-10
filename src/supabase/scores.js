import { supabase, ensureAnonSession } from './client.js';

export async function saveScore({ nickname, hero, country, score, kills, seconds, won }) {
  if (!supabase) return { error: 'offline' };
  const user = await ensureAnonSession();
  if (!user) return { error: 'no-auth' };
  const { error } = await supabase.from('scores').insert({
    user_id: user.id,
    nickname,
    hero,
    country,
    score,
    kills,
    seconds,
    won,
  });
  if (error) console.error('Error guardando puntaje:', error.message);
  return { error: error?.message ?? null };
}

export async function fetchTopScores(limit = 10) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('scores')
    .select('nickname, hero, country, score, kills, seconds, won')
    .order('score', { ascending: false })
    .limit(limit);
  if (error) {
    console.error('Error cargando top scores:', error.message);
    return [];
  }
  return data ?? [];
}

export async function fetchCountryTotals() {
  if (!supabase) return { CL: 0, VE: 0 };
  const { data, error } = await supabase.from('country_totals').select('country, total');
  if (error) {
    console.error('Error cargando totales por país:', error.message);
    return { CL: 0, VE: 0 };
  }
  const totals = { CL: 0, VE: 0 };
  for (const row of data ?? []) {
    totals[row.country] = row.total;
  }
  return totals;
}

// onInsert recibe { country, score } de cada fila nueva insertada en `scores`.
export function subscribeToScoreInserts(onInsert) {
  if (!supabase) return () => {};
  const channel = supabase
    .channel('scores-inserts')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'scores' }, (payload) => {
      const row = payload.new;
      onInsert({ country: row.country, score: row.score });
    })
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
