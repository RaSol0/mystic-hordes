import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Si todavía no hay credenciales configuradas, el cliente queda en null
// y el resto del juego sigue funcionando sin Supabase (modo offline).
export const supabase = url && anonKey ? createClient(url, anonKey) : null;

let anonUserPromise = null;

export async function ensureAnonSession() {
  if (!supabase) return null;
  if (!anonUserPromise) {
    anonUserPromise = (async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData?.session?.user) return sessionData.session.user;
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) {
        console.error('Error de auth anónima:', error.message);
        return null;
      }
      return data?.user ?? null;
    })();
  }
  return anonUserPromise;
}
