/**
 * Vista de Resumen y Celebración tras completar Modo Aprende o Modo Desafío.
 */
import { mensajeCelebracion } from '../modules/multiplicaciones/engine.js';
import { getTableMeta } from '../modules/multiplicaciones/config.js';
import { store } from '../core/state.js';
import { router } from '../core/router.js';
import { audioEngine } from '../core/audioEngine.js';
import { launchConfetti } from '../core/effects.js';

export function renderSummaryView(container) {
  const summary = store.getLastSummary();
  if (!summary) {
    router.navigate('#modulo/multiplicaciones');
    return;
  }

  const meta = getTableMeta(summary.tabla);
  const copy = mensajeCelebracion(summary.estrellas, summary.modo);
  const celebrate = summary.modo === 'aprende' || summary.estrellas >= 1;

  if (celebrate) {
    audioEngine.playCelebration();
    launchConfetti(summary.estrellas === 3 ? 60 : 38);
  }

  const starsHtml =
    summary.modo === 'desafio'
      ? `
        <div class="summary-stars" aria-label="${summary.estrellas} de 3 estrellas">
          ${[1, 2, 3]
            .map((i) => {
              const earned = i <= summary.estrellas;
              return `<span class="${earned ? 'anim-star-pop' : 'star-icon--empty'}" style="animation-delay: ${i * 0.12}s;">⭐</span>`;
            })
            .join('')}
        </div>
      `
      : `<div class="summary-stars"><span class="anim-star-pop">🔭✨</span></div>`;

  const primaryBtnHtml =
    summary.modo === 'aprende'
      ? `<button type="button" id="btn-primary-next" class="btn btn--primary">🚀 ¡Probar Modo Desafío!</button>`
      : `<button type="button" id="btn-primary-next" class="btn btn--primary">🔄 Jugar otra vez</button>`;

  container.innerHTML = `
    <main class="view summary-view">
      <section class="card summary-card">
        <div class="summary-trophy anim-pop" aria-hidden="true">${copy.trofeo}</div>
        <h1 style="font-size: 1.7rem;">${copy.titulo}</h1>
        <p style="font-size: 0.96rem; color: var(--text-muted); font-weight: 700;">
          ${meta.objeto} Tabla del ${summary.tabla} · ${copy.subtitulo}
        </p>

        ${starsHtml}

        <div class="summary-stats">
          <div class="summary-stat">
            <span class="summary-stat__value" style="color: var(--color-success-dark);">${summary.aciertos}/${summary.total}</span>
            <span class="summary-stat__label">Aciertos</span>
          </div>
          <div class="summary-stat">
            <span class="summary-stat__value" style="color: var(--color-rocket-dark);">🔥 ${summary.rachaMax}</span>
            <span class="summary-stat__label">Mejor racha</span>
          </div>
          <div class="summary-stat">
            <span class="summary-stat__value" style="color: var(--color-planet-dark);">${summary.errores}</span>
            <span class="summary-stat__label">Errores</span>
          </div>
        </div>

        <div class="summary-actions">
          ${primaryBtnHtml}
          <button type="button" id="btn-back-tables" class="btn btn--star">
            🪐 Volver a las tablas
          </button>
        </div>
      </section>
    </main>
  `;

  container.querySelector('#btn-primary-next').addEventListener('click', () => {
    audioEngine.playClick();
    if (summary.modo === 'aprende') {
      router.navigate(`#modulo/multiplicaciones/desafio/${summary.tabla}`);
    } else {
      router.navigate(`#modulo/multiplicaciones/desafio/${summary.tabla}`);
    }
  });

  container.querySelector('#btn-back-tables').addEventListener('click', () => {
    audioEngine.playClick();
    router.navigate('#modulo/multiplicaciones');
  });
}
