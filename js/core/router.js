/**
 * Enrutador SPA basado en hash (#ruta/parametros)
 * Permite navegación fluida offline, botón Atrás nativo y acceso directo a #admin.
 */
import { store } from './state.js';

class Router {
  constructor() {
    this.routes = [];
    this.container = null;
    this.currentCleanup = null;
  }

  init(containerEl) {
    this.container = containerEl;
    window.addEventListener('hashchange', () => this.resolve());
    this.resolve();
  }

  /**
   * Registra una ruta usando una expresión regular y una función de render.
   * La función de render puede devolver una función opcional de limpieza.
   */
  add(pattern, handler, { requiresPlayer = true } = {}) {
    this.routes.push({ pattern, handler, requiresPlayer });
  }

  navigate(hash) {
    const target = hash.startsWith('#') ? hash : `#${hash}`;
    if (window.location.hash === target) {
      this.resolve();
    } else {
      window.location.hash = target;
    }
  }

  resolve() {
    if (!this.container) return;

    const rawHash = window.location.hash || '';
    const path = rawHash.replace(/^#/, '') || (store.getActivePlayer() ? 'mundos' : 'onboarding');

    for (const route of this.routes) {
      const match = path.match(route.pattern);
      if (!match) continue;

      // Si la vista requiere un jugador activo y no hay ninguno, llevamos al onboarding
      if (route.requiresPlayer && !store.getActivePlayer()) {
        this.navigate('#onboarding');
        return;
      }

      if (typeof this.currentCleanup === 'function') {
        try {
          this.currentCleanup();
        } catch {
          // Ignorar errores en limpieza previa
        }
        this.currentCleanup = null;
      }

      this.container.innerHTML = '';
      const cleanup = route.handler(this.container, match.slice(1));
      if (typeof cleanup === 'function') {
        this.currentCleanup = cleanup;
      }
      window.scrollTo(0, 0);
      return;
    }

    // Ruta desconocida -> destino seguro
    this.navigate(store.getActivePlayer() ? '#mundos' : '#onboarding');
  }
}

export const router = new Router();
