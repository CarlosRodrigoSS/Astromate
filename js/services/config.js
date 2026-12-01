/**
 * Configuración centralizada de AstroMate
 * ---------------------------------------------------------------------------
 * Para conectar tu proyecto gratuito de Supabase:
 * 1. Ejecuta el script de supabase/schema.sql en el SQL Editor de Supabase.
 * 2. Pega abajo tu Project URL y tu clave pública "anon" (Project Settings -> API).
 * Mientras queden vacíos, la app funcionará 100% en modo local sin errores y
 * guardará los eventos en la cola de respaldo de localStorage.
 */
export const APP_CONFIG = {
  APP_NAME: 'AstroMate',
  APP_SUBTITLE: '¡Aventura Espacial de Matemáticas!',
  SUPABASE_URL: 'https://twzomxbufvhjevkdnqpk.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_wf4GdXC7XV8cWQvOtnukgQ_r151Q7KS',
  ADMIN_PIN: '2026', // PIN de 4 dígitos para el panel oculto #admin
  STORAGE_KEYS: {
    PLAYERS: 'astromate_players_v1',
    ACTIVE_PLAYER: 'astromate_active_player_v1',
    LOCAL_SESSIONS: 'astromate_local_sessions_v1',
    SYNC_QUEUE: 'astromate_sync_queue_v1',
    AUDIO_MUTED: 'astromate_audio_muted_v1',
  },
};

/**
 * Catálogo de 8 avatares espaciales para el onboarding infantil.
 */
export const AVATARS = [
  { id: 'astro', emoji: '🧑‍🚀', nombre: 'Astro', color: '#DCE8FF' },
  { id: 'turbo', emoji: '🚀', nombre: 'Turbo', color: '#FFE4D9' },
  { id: 'zubi', emoji: '👽', nombre: 'Zubi', color: '#D7F9F1' },
  { id: 'bipbop', emoji: '🤖', nombre: 'BipBop', color: '#E8E3FF' },
  { id: 'michi', emoji: '🐱', nombre: 'Michi', color: '#FFF1CC' },
  { id: 'max', emoji: '🐶', nombre: 'Max', color: '#FFE6EC' },
  { id: 'estela', emoji: '🦄', nombre: 'Estela', color: '#F3DFFF' },
  { id: 'dino', emoji: '🦕', nombre: 'Dino', color: '#DCF7DD' },
];

export function getAvatarMeta(avatarIdOrEmoji) {
  return (
    AVATARS.find((a) => a.id === avatarIdOrEmoji || a.emoji === avatarIdOrEmoji) ||
    AVATARS[0]
  );
}

export function isSupabaseConfigured() {
  return Boolean(
    APP_CONFIG.SUPABASE_URL &&
      APP_CONFIG.SUPABASE_URL.startsWith('http') &&
      APP_CONFIG.SUPABASE_ANON_KEY &&
      APP_CONFIG.SUPABASE_ANON_KEY.trim().length > 10
  );
}
