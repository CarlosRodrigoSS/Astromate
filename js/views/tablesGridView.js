/**
 * Vista de Cuadrícula de Tablas (0 al 10) para el módulo de Multiplicaciones.
 * Muestra progreso y estrellas por tabla + selector rápido de Modo Aprende o Modo Desafío.
 */
import { MULTIPLICATION_TABLES, getTableMeta } from '../modules/multiplicaciones/config.js';
import { getAvatarMeta } from '../services/config.js';
import { store } from '../core/state.js';
import { router } from '../core/router.js';
import { audioEngine } from '../core/audioEngine.js';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderStars(count) {
  return [1, 2, 3]
    .map(
      (i) =>
        `<span class="star-icon ${i <= count ? '' : 'star-icon--empty'}" aria-hidden="true">⭐</span>`
    )
    .join('');
}

export function renderTablesGridView(container) {
  const player = store.getActivePlayer();
  if (!player) {
    router.navigate('#onboarding');
    return;
  }

  const avatar = getAvatarMeta(player.avatar);
  const totalStars = store.getTotalStars(player, 'multiplicaciones');
  const maxStars = MULTIPLICATION_TABLES.length * 3;
  const isMuted = audioEngine.isMuted();

  let selectedTable = null;

  const tilesHtml = MULTIPLICATION_TABLES.map((item) => {
    const progress = store.getLevelProgress(player, 'multiplicaciones', item.tabla);
    const mastered = progress.estrellas === 3;

    return `
      <button
        type="button"
        class="table-tile ${mastered ? 'table-tile--mastered' : ''}"
        style="--tile-accent: ${item.color};"
        data-table="${item.tabla}"
        aria-label="Tabla del ${item.tabla}, ${progress.estrellas} de 3 estrellas"
      >
        ${progress.aprendida ? `<span class="table-tile__badge" title="Modo Aprende completado">🔭</span>` : ''}
        <span class="table-tile__symbol">Tabla del</span>
        <span class="table-tile__number">${item.tabla}</span>
        <div class="stars-row">${renderStars(progress.estrellas)}</div>
      </button>
    `;
  }).join('');

  container.innerHTML = `
    <main class="view">
      <header class="top-bar">
        <div class="top-bar__left">
          <button type="button" id="btn-back" class="icon-btn" aria-label="Volver a mundos">⬅️</button>
          <button type="button" id="btn-player" class="player-pill" title="Cambiar jugador">
            <span class="player-pill__avatar">${avatar.emoji}</span>
            <span class="player-pill__name">${escapeHtml(player.nombre)}</span>
          </button>
        </div>
        <div class="top-bar__right">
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

      <section class="tables-progress-banner">
        <div>
          <h1 style="font-size: 1.35rem;">Galaxia Multiplicación 🪐</h1>
          <p style="font-size: 0.88rem; color: var(--text-light-muted); font-weight: 700;">
            Toca una tabla del 0 al 10 para jugar
          </p>
        </div>
        <span class="stat-badge">⭐ ${totalStars}/${maxStars}</span>
      </section>

      <section class="tables-grid" aria-label="Tablas de multiplicar del 0 al 10">
        ${tilesHtml}
      </section>

      <div id="mode-sheet-root"></div>
    </main>
  `;

  function closeSheet() {
    selectedTable = null;
    const root = container.querySelector('#mode-sheet-root');
    if (root) root.innerHTML = '';
  }

  function openModeSheet(tabla) {
    selectedTable = Number(tabla);
    const meta = getTableMeta(selectedTable);
    const progress = store.getLevelProgress(player, 'multiplicaciones', selectedTable);
    const root = container.querySelector('#mode-sheet-root');
    if (!root) return;

    root.innerHTML = `
      <div class="sheet-backdrop" id="sheet-backdrop">
        <div class="sheet-panel" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
          <div class="sheet-header">
            <div>
              <h2 id="sheet-title" style="font-size: 1.5rem; color: ${meta.color};">
                ${meta.objeto} Tabla del ${selectedTable}
              </h2>
              <p style="font-size: 0.9rem; color: var(--text-muted); font-weight: 700;">
                ${meta.apodo} · ${progress.estrellas}/3 ⭐
              </p>
            </div>
            <button type="button" id="btn-close-sheet" class="sheet-close" aria-label="Cerrar">✕</button>
          </div>

          <div class="mode-sheet-actions">
            <button type="button" id="btn-go-learn" class="btn btn--nebula btn--mode">
              <span>🔭 Modo Aprende (Visual)</span>
              <span class="mode-btn-sub">Entiende con cápsulas y ${meta.plural} antes de responder</span>
            </button>

            <button type="button" id="btn-go-challenge" class="btn btn--primary btn--mode">
              <span>🚀 Modo Desafío (Práctica)</span>
              <span class="mode-btn-sub">10 preguntas rápidas para ganar estrellas y racha</span>
            </button>
          </div>
        </div>
      </div>
    `;

    root.querySelector('#btn-close-sheet').addEventListener('click', () => {
      audioEngine.playClick();
      closeSheet();
    });

    root.querySelector('#sheet-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'sheet-backdrop') closeSheet();
    });

    root.querySelector('#btn-go-learn').addEventListener('click', () => {
      audioEngine.playClick();
      router.navigate(`#modulo/multiplicaciones/aprende/${selectedTable}`);
    });

    root.querySelector('#btn-go-challenge').addEventListener('click', () => {
      audioEngine.playClick();
      router.navigate(`#modulo/multiplicaciones/desafio/${selectedTable}`);
    });
  }

  container.querySelector('#btn-back').addEventListener('click', () => {
    audioEngine.playClick();
    router.navigate('#mundos');
  });

  container.querySelector('#btn-player').addEventListener('click', () => {
    audioEngine.playClick();
    router.navigate('#onboarding');
  });

  const muteBtn = container.querySelector('#btn-mute');
  muteBtn.addEventListener('click', () => {
    const muted = audioEngine.toggleMute();
    muteBtn.textContent = muted ? '🔇' : '🔊';
    muteBtn.classList.toggle('icon-btn--muted', muted);
  });

  container.querySelectorAll('[data-table]').forEach((tile) => {
    tile.addEventListener('click', () => {
      audioEngine.playClick();
      openModeSheet(tile.dataset.table);
    });
  });

  return () => {
    closeSheet();
  };
}
