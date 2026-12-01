/**
 * Punto de entrada de AstroMate
 * Configura rutas, Service Worker PWA y sincronización silenciosa en segundo plano.
 */
import { router } from './core/router.js';
import { dbService } from './services/dbService.js';
import { renderOnboardingView } from './views/onboardingView.js';
import { renderWorldsView } from './views/worldsView.js';
import { renderTablesGridView } from './views/tablesGridView.js';
import { renderLearnView } from './views/learnView.js';
import { renderChallengeView } from './views/challengeView.js';
import { renderSummaryView } from './views/summaryView.js';
import { renderAdminView } from './views/adminView.js';

function registrarRutas() {
  router.add(/^onboarding$/, renderOnboardingView, { requiresPlayer: false });
  router.add(/^mundos$/, renderWorldsView, { requiresPlayer: true });
  router.add(/^modulo\/multiplicaciones$/, renderTablesGridView, { requiresPlayer: true });
  router.add(/^modulo\/multiplicaciones\/aprende\/(\d+)$/, renderLearnView, { requiresPlayer: true });
  router.add(/^modulo\/multiplicaciones\/desafio\/(\d+)$/, renderChallengeView, { requiresPlayer: true });
  router.add(/^resumen$/, renderSummaryView, { requiresPlayer: true });
  router.add(/^admin$/, renderAdminView, { requiresPlayer: false });
}

function registrarServiceWorker() {
  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // El registro puede omitirse en entornos sin HTTPS/localhost
      });
    });
  }
}

function iniciarApp() {
  const appEl = document.getElementById('app');
  if (!appEl) return;

  registrarRutas();
  router.init(appEl);
  registrarServiceWorker();

  // Intento silencioso de enviar eventos encolados si volvió el internet
  dbService.procesarColaPendiente();
}

iniciarApp();
