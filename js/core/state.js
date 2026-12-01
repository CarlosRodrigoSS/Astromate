/**
 * Gestor de Estado Global y Persistencia Multi-Jugador (localStorage)
 * Estructura modular preparada para guardar progreso por módulo y tabla/nivel.
 */
import { APP_CONFIG } from '../services/config.js';

function generarUuid() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  // Fallback RFC4122 v4 para navegadores antiguos
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function leerJson(clave, fallback) {
  try {
    const raw = localStorage.getItem(clave);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function guardarJson(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Ignorar error si cuota de almacenamiento está llena
  }
}

class StateStore {
  constructor() {
    this.players = leerJson(APP_CONFIG.STORAGE_KEYS.PLAYERS, []);
    this.activePlayerId = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.ACTIVE_PLAYER) || null;
    this.localSessions = leerJson(APP_CONFIG.STORAGE_KEYS.LOCAL_SESSIONS, []);
    this.lastSummary = null;

    // Validar que el jugador activo siga existiendo
    if (this.activePlayerId && !this.players.some((p) => p.id === this.activePlayerId)) {
      this.activePlayerId = null;
    }
  }

  getPlayers() {
    return [...this.players];
  }

  getActivePlayer() {
    return this.players.find((p) => p.id === this.activePlayerId) || null;
  }

  setActivePlayer(playerId) {
    const player = this.players.find((p) => p.id === playerId);
    if (!player) return null;

    this.activePlayerId = player.id;
    player.ultimaActividad = new Date().toISOString();
    guardarJson(APP_CONFIG.STORAGE_KEYS.PLAYERS, this.players);
    try {
      localStorage.setItem(APP_CONFIG.STORAGE_KEYS.ACTIVE_PLAYER, player.id);
    } catch {
      // Sin acción
    }
    return player;
  }

  clearActivePlayer() {
    this.activePlayerId = null;
    try {
      localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.ACTIVE_PLAYER);
    } catch {
      // Sin acción
    }
  }

  /**
   * Crea un nuevo perfil infantil sin contraseñas y lo deja activo.
   */
  createPlayer({ nombre, avatar }) {
    const now = new Date().toISOString();
    const player = {
      id: generarUuid(),
      nombre: nombre.trim().slice(0, 20),
      avatar,
      creadoEn: now,
      ultimaActividad: now,
      progreso: {
        multiplicaciones: {},
      },
    };

    this.players.unshift(player);
    this.activePlayerId = player.id;
    guardarJson(APP_CONFIG.STORAGE_KEYS.PLAYERS, this.players);
    try {
      localStorage.setItem(APP_CONFIG.STORAGE_KEYS.ACTIVE_PLAYER, player.id);
    } catch {
      // Sin acción
    }
    return player;
  }

  /**
   * Obtiene el progreso de una tabla o nivel dentro de un módulo.
   */
  getLevelProgress(player, modulo, nivelKey) {
    if (!player) return { estrellas: 0, aprendida: false, mejorAciertos: 0, vecesJugada: 0 };
    const modProgress = player.progreso?.[modulo] || {};
    return (
      modProgress[String(nivelKey)] || {
        estrellas: 0,
        aprendida: false,
        mejorAciertos: 0,
        vecesJugada: 0,
      }
    );
  }

  /**
   * Suma total de estrellas ganadas por un jugador en un módulo (o en todos si no se especifica).
   */
  getTotalStars(player, modulo = null) {
    if (!player || !player.progreso) return 0;
    const modulos = modulo ? [modulo] : Object.keys(player.progreso);
    return modulos.reduce((acc, mod) => {
      const levels = player.progreso[mod] || {};
      const modStars = Object.values(levels).reduce((sum, item) => sum + (item.estrellas || 0), 0);
      return acc + modStars;
    }, 0);
  }

  /**
   * Registra el resultado de una sesión en el perfil local y en el historial local.
   */
  recordSessionResult({ modulo, modo, tablaONivel, aciertos, errores, rachaMax, estrellas, duracionSeg }) {
    const player = this.getActivePlayer();
    if (!player) return null;

    if (!player.progreso) player.progreso = {};
    if (!player.progreso[modulo]) player.progreso[modulo] = {};

    const key = String(tablaONivel);
    const prev = this.getLevelProgress(player, modulo, key);

    player.progreso[modulo][key] = {
      estrellas: Math.max(prev.estrellas || 0, estrellas || 0),
      aprendida: prev.aprendida || modo === 'aprende',
      mejorAciertos: Math.max(prev.mejorAciertos || 0, aciertos || 0),
      vecesJugada: (prev.vecesJugada || 0) + 1,
    };

    const now = new Date().toISOString();
    player.ultimaActividad = now;
    guardarJson(APP_CONFIG.STORAGE_KEYS.PLAYERS, this.players);

    const sessionRecord = {
      id: generarUuid(),
      jugador_id: player.id,
      nombre_jugador: player.nombre,
      avatar_jugador: player.avatar,
      modulo,
      modo,
      tabla_o_nivel: key,
      aciertos,
      errores,
      racha_max: rachaMax,
      estrellas,
      duracion_seg: duracionSeg,
      creado_en: now,
    };

    // Guardamos hasta 250 sesiones locales para consulta offline en #admin
    this.localSessions.unshift(sessionRecord);
    if (this.localSessions.length > 250) {
      this.localSessions.length = 250;
    }
    guardarJson(APP_CONFIG.STORAGE_KEYS.LOCAL_SESSIONS, this.localSessions);

    return sessionRecord;
  }

  getLocalSessions() {
    return [...this.localSessions];
  }

  setLastSummary(summary) {
    this.lastSummary = summary;
  }

  getLastSummary() {
    return this.lastSummary;
  }
}

export const store = new StateStore();
