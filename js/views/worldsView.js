/**
 * Vista del Menú de Mundos / Módulos
 * Muestra el módulo activo ("Multiplicaciones") y adelantos bloqueados de futuros módulos.
 */
import { MODULES_REGISTRY } from '../modules/registry.js';
import { getAvatarMeta } from '../services/config.js';
import { store } from '../core/state.js';
import { router } from '../core/router.js';
import { audioEngine } from '../core/audioEngine.js';
import { showToast } from '../core/effects.js';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderWorldsView(container) {
  const player = store.getActivePlayer();
  if (!player) {
    router.navigate('#onboarding');
    return;
  }

  const avatar = getAvatarMeta(player.avatar);
  const totalStars = store.getTotalStars(player);
  const isMuted = audioEngine.isMuted();

  const activeModules = MODULES_REGISTRY.filter((m) => m.activo);
  const upcomingModules = MODULES_REGISTRY.filter((m) => !m.activo);

  const activeHtml = activeModules
    .map((mod) => {
      const modStars = store.getTotalStars(player, mod.id);
      return `
        <button type="button" class="world-card world-card--active" data-route="${mod.ruta}">
          <span class="world-card__icon" aria-hidden="true">${mod.planetaEmoji}</span>
          <div class="world-card__info">
            <h2 class="world-card__title">${mod.titulo}</h2>
            <p class="world-card__desc">${mod.descripcion}</p>
            <div class="world-card__meta">
              <span class="world-card__pill">⭐ ${modStars} / ${mod.totalEstrellasPosibles}</span>
              <span class="world-card__pill">🚀 ¡Jugar!</span>
            </div>
          </div>
        </button>
      `;
    })
    .join('');

  const upcomingHtml = upcomingModules
    .map(
      (mod) => `
        <button type="button" class="world-card world-card--locked" data-locked-name="${mod.nombreCorto}">
          <span class="world-card__icon" aria-hidden="true">${mod.planetaEmoji}</span>
          <div class="world-card__info">
            <h3 class="world-card__title">${mod.nombreCorto}</h3>
            <p class="world-card__desc">${mod.descripcion}</p>
          </div>
          <span class="world-card__lock-badge">🔒 Próximamente</span>
        </button>
      `
    )
    .join('');

  container.innerHTML = `
    <main class="view">
      <header class="top-bar">
        <div class="top-bar__left">
          <button type="button" id="btn-switch-player" class="player-pill" title="Cambiar de jugador">
            <span class="player-pill__avatar">${avatar.emoji}</span>
            <span class="player-pill__name">${escapeHtml(player.nombre)}</span>
          </button>
        </div>
        <div class="top-bar__right">
          <span class="stat-badge" aria-label="${totalStars} estrellas ganadas">⭐ ${totalStars}</span>
          <button
            type="button"
            id="btn-mute"
            class="icon-btn ${isMuted ? 'icon-btn--muted' : ''}"
            aria-label="${isMuted ? 'Activar sonido' : 'Silenciar sonido'}"
          >
            ${isMuted ? '🔇' : '🔊'}
          </button>
        </div>
      </header>

      <section class="section-header">
        <h1 class="section-header__title">¡Hola, ${escapeHtml(player.nombre)}! 👋</h1>
        <p class="section-header__subtitle">Elige tu planeta matemático de hoy:</p>
      </section>

      <section class="worlds-list">
        ${activeHtml}
      </section>

      <section class="section-header" style="margin-top: 4px;">
        <h2 style="font-size: 1.05rem; color: var(--text-light-muted);">Próximas aventuras</h2>
      </section>

      <section class="worlds-grid-locked">
        ${upcomingHtml}
      </section>
    </main>
  `;

  container.querySelector('#btn-switch-player').addEventListener('click', () => {
    audioEngine.playClick();
    router.navigate('#onboarding');
  });

  const muteBtn = container.querySelector('#btn-mute');
  muteBtn.addEventListener('click', () => {
    const muted = audioEngine.toggleMute();
    muteBtn.textContent = muted ? '🔇' : '🔊';
    muteBtn.classList.toggle('icon-btn--muted', muted);
  });

  container.querySelectorAll('[data-route]').forEach((card) => {
    card.addEventListener('click', () => {
      audioEngine.playClick();
      router.navigate(card.dataset.route);
    });
  });

  container.querySelectorAll('[data-locked-name]').forEach((card) => {
    card.addEventListener('click', () => {
      audioEngine.playClick();
      card.classList.add('anim-shake');
      window.setTimeout(() => card.classList.remove('anim-shake'), 400);
      showToast(`🔒 ${card.dataset.lockedName} llegará muy pronto 🚀`);
    });
  });
}
