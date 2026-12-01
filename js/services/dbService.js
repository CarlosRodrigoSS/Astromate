/**
 * Servicio de Persistencia en la Nube (Supabase vía REST API nativa)
 * ---------------------------------------------------------------------------
 * - Nunca frena ni bloquea el juego (ejecución silenciosa y asíncrona).
 * - Si no hay internet o falla la petición, encola los eventos en localStorage
 *   y los reintenta automáticamente al volver la conexión.
 */
import { APP_CONFIG, isSupabaseConfigured } from './config.js';
import { store } from '../core/state.js';

function leerCola() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.SYNC_QUEUE);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function guardarCola(cola) {
  try {
    localStorage.setItem(APP_CONFIG.STORAGE_KEYS.SYNC_QUEUE, JSON.stringify(cola));
  } catch {
    // Sin acción si localStorage está restringido
  }
}

class DbService {
  constructor() {
    this.isFlushing = false;
    window.addEventListener('online', () => {
      this.procesarColaPendiente();
    });
  }

  _headers(extra = {}) {
    const key = APP_CONFIG.SUPABASE_ANON_KEY.trim();
    const headers = {
      apikey: key,
      'Content-Type': 'application/json',
      ...extra,
    };
    // Las llaves JWT clásicas (eyJ...) requieren Authorization Bearer;
    // las llaves nuevas sb_publishable_... se autentican únicamente con apikey.
    if (key.startsWith('eyJ')) {
      headers.Authorization = `Bearer ${key}`;
    }
    return headers;
  }

  async _fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      window.clearTimeout(timer);
    }
  }

  _endpoint(path) {
    const base = APP_CONFIG.SUPABASE_URL.replace(/\/+$/, '');
    return `${base}/rest/v1/${path}`;
  }

  getPendingCount() {
    return leerCola().length;
  }

  /**
   * Registra o actualiza silenciosamente un jugador en Supabase.
   */
  registrarJugador(player) {
    const payload = {
      id: player.id,
      nombre: player.nombre,
      avatar: player.avatar,
      creado_en: player.creadoEn || new Date().toISOString(),
      ultima_actividad: player.ultimaActividad || new Date().toISOString(),
    };

    this._encolarYEnviar({ tipo: 'jugador', payload });
  }

  /**
   * Registra silenciosamente una sesión completada (aprende o desafío).
   */
  registrarSesion(sessionRecord) {
    const payload = {
      id: sessionRecord.id,
      jugador_id: sessionRecord.jugador_id,
      nombre_jugador: sessionRecord.nombre_jugador,
      avatar_jugador: sessionRecord.avatar_jugador,
      modulo: sessionRecord.modulo,
      modo: sessionRecord.modo,
      tabla_o_nivel: String(sessionRecord.tabla_o_nivel),
      aciertos: sessionRecord.aciertos,
      errores: sessionRecord.errores,
      racha_max: sessionRecord.racha_max,
      estrellas: sessionRecord.estrellas,
      duracion_seg: sessionRecord.duracion_seg,
      creado_en: sessionRecord.creado_en,
    };

    this._encolarYEnviar({ tipo: 'sesion', payload });
  }

  _encolarYEnviar(evento) {
    const cola = leerCola();
    cola.push({
      ...evento,
      intentos: 0,
      encoladoEn: new Date().toISOString(),
    });
    // Límite de seguridad para no saturar localStorage
    if (cola.length > 300) {
      cola.splice(0, cola.length - 300);
    }
    guardarCola(cola);

    // Intento inmediato en segundo plano sin bloquear la UI
    this.procesarColaPendiente();
  }

  async _enviarEventoASupabase(evento) {
    if (evento.tipo === 'jugador') {
      const res = await this._fetchWithTimeout(this._endpoint('jugadores?on_conflict=id'), {
        method: 'POST',
        headers: this._headers({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify(evento.payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return;
    }

    if (evento.tipo === 'sesion') {
      // Aseguramos primero que exista el jugador para respetar la llave foránea
      const resJugador = await this._fetchWithTimeout(this._endpoint('jugadores?on_conflict=id'), {
        method: 'POST',
        headers: this._headers({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify({
          id: evento.payload.jugador_id,
          nombre: evento.payload.nombre_jugador,
          avatar: evento.payload.avatar_jugador,
          ultima_actividad: evento.payload.creado_en,
        }),
      });
      if (!resJugador.ok) throw new Error(`HTTP jugador ${resJugador.status}`);

      const resSesion = await this._fetchWithTimeout(this._endpoint('sesiones_juego?on_conflict=id'), {
        method: 'POST',
        headers: this._headers({ Prefer: 'resolution=ignore-duplicates,return=minimal' }),
        body: JSON.stringify(evento.payload),
      });
      if (!resSesion.ok) throw new Error(`HTTP sesion ${resSesion.status}`);
    }
  }

  /**
   * Intenta sincronizar todos los eventos pendientes de la cola offline.
   */
  async procesarColaPendiente() {
    if (this.isFlushing) return { enviados: 0, pendientes: this.getPendingCount() };
    if (!isSupabaseConfigured()) {
      return { enviados: 0, pendientes: this.getPendingCount() };
    }

    const cola = leerCola();
    if (cola.length === 0) return { enviados: 0, pendientes: 0 };

    this.isFlushing = true;
    const restantes = [];
    let enviados = 0;

    try {
      for (const evento of cola) {
        try {
          await this._enviarEventoASupabase(evento);
          enviados += 1;
        } catch {
          restantes.push({ ...evento, intentos: (evento.intentos || 0) + 1 });
        }
      }
      guardarCola(restantes);
    } finally {
      this.isFlushing = false;
    }

    return { enviados, pendientes: restantes.length };
  }

  /**
   * Consulta las métricas para el panel #admin.
   * Si Supabase está configurado y accesible, trae datos globales de la nube.
   * De lo contrario, devuelve los datos locales indicando claramente la fuente.
   */
  async obtenerResumenAdmin() {
    if (isSupabaseConfigured()) {
      try {
        await this.procesarColaPendiente();

        const [resJugadores, resSesiones] = await Promise.all([
          this._fetchWithTimeout(this._endpoint('jugadores?select=*&order=ultima_actividad.desc&limit=200'), {
            headers: this._headers(),
          }),
          this._fetchWithTimeout(this._endpoint('sesiones_juego?select=*&order=creado_en.desc&limit=300'), {
            headers: this._headers(),
          }),
        ]);

        if (resJugadores.ok && resSesiones.ok) {
          const jugadores = await resJugadores.json();
          const sesiones = await resSesiones.json();
          return {
            fuente: 'supabase',
            jugadores,
            sesiones,
            pendientes: this.getPendingCount(),
          };
        }
      } catch {
        // Fallback transparente a datos locales
      }
    }

    const jugadoresLocales = store.getPlayers().map((p) => ({
      id: p.id,
      nombre: p.nombre,
      avatar: p.avatar,
      creado_en: p.creadoEn,
      ultima_actividad: p.ultimaActividad,
    }));

    return {
      fuente: isSupabaseConfigured() ? 'offline_local' : 'solo_local',
      jugadores: jugadoresLocales,
      sesiones: store.getLocalSessions(),
      pendientes: this.getPendingCount(),
    };
  }
}

export const dbService = new DbService();
