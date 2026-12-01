/**
 * Vista Modo Aprende (Visual) — Multiplicaciones
 * Explica cada multiplicación agrupando objetos espaciales en cápsulas dentro de 100dvh sin scroll.
 */
import { generarLeccionVisual } from '../modules/multiplicaciones/engine.js';
import { getTableMeta } from '../modules/multiplicaciones/config.js';
import { store } from '../core/state.js';
import { router } from '../core/router.js';
import { audioEngine } from '../core/audioEngine.js';
import { dbService } from '../services/dbService.js';

function renderGroupsStage(step, highlightPods = false) {
  // Caso especial: tabla del 0 (0 grupos)
  if (step.grupos === 0) {
    return `
      <div class="groups-stage">
        <div class="zero-visual">
          <span class="zero-visual__emoji" aria-hidden="true">🌌</span>
          <p class="zero-visual__text">0 cápsulas = ¡0 ${step.objeto} en total!</p>
        </div>
      </div>
    `;
  }

  // Determinar densidad visual automática para que todo quepa nítidamente sin scroll
  const totalObjetos = step.grupos * step.porGrupo;
  let densityClass = '';
  if (totalObjetos > 36 || step.grupos >= 8) {
    densityClass = 'groups-stage--dense';
  } else if (totalObjetos > 18 || step.grupos >= 6) {
    densityClass = 'groups-stage--compact';
  }

  const podsHtml = Array.from({ length: step.grupos }, (_, idx) => {
    if (step.porGrupo === 0) {
      return `<div class="group-pod group-pod--empty ${highlightPods ? 'group-pod--highlight' : ''}" aria-label="Cápsula ${idx + 1} vacía">0</div>`;
    }
    const items = Array.from(
      { length: step.porGrupo },
      () => `<span class="group-item" aria-hidden="true">${step.objeto}</span>`
    ).join('');
    return `<div class="group-pod ${highlightPods ? 'group-pod--highlight' : ''}" aria-label="Cápsula ${idx + 1} con ${step.porGrupo}">${items}</div>`;
  }).join('');

  return `<div class="groups-stage ${densityClass}">${podsHtml}</div>`;
}

export function renderLearnView(container, [tablaParam]) {
  const tabla = Number(tablaParam);
  if (Number.isNaN(tabla) || tabla < 0 || tabla > 10) {
    router.navigate('#modulo/multiplicaciones');
    return;
  }

  const meta = getTableMeta(tabla);
  const pasos = generarLeccionVisual(tabla);
  const startTime = Date.now();

  let currentIndex = 0;
  let aciertosPrimerIntento = 0;
  let erroresTotales = 0;
  let hadErrorOnCurrent = false;
  let isTransitioning = false;
  let pendingTimer = null;

  function renderStep(feedback = null, solved = false, highlightPods = false) {
    const step = pasos[currentIndex];
    const progressPct = Math.round(((currentIndex + (solved ? 1 : 0)) / pasos.length) * 100);
    const isMuted = audioEngine.isMuted();

    const optionsHtml = step.opciones
      .map(
        (opt) => `
          <button
            type="button"
            class="answer-btn ${solved && opt === step.respuesta ? 'answer-btn--correct anim-pop' : ''}"
            data-value="${opt}"
            ${solved ? 'disabled' : ''}
          >
            ${opt}
          </button>
        `
      )
      .join('');

    container.innerHTML = `
      <main class="view view--game">
        <header class="game-hud">
          <button type="button" id="btn-exit" class="icon-btn" aria-label="Salir a tablas">⬅️</button>
          <div class="progress-track" aria-label="Progreso ${step.paso} de ${step.totalPasos}">
            <div class="progress-fill" style="width: ${Math.max(10, progressPct)}%;">
              <span class="progress-rocket" aria-hidden="true">🚀</span>
            </div>
          </div>
          <span class="game-step-label">${step.paso}/${step.totalPasos}</span>
          <button
            type="button"
            id="btn-mute"
            class="icon-btn ${isMuted ? 'icon-btn--muted' : ''}"
            aria-label="${isMuted ? 'Activar sonido' : 'Silenciar sonido'}"
          >
            ${isMuted ? '🔇' : '🔊'}
          </button>
        </header>

        <section class="learn-card">
          <div class="learn-equation">
            <span>${step.tabla}</span>
            <span class="learn-equation__op">×</span>
            <span>${step.factor}</span>
            <span>=</span>
            <span class="learn-equation__blank ${solved ? 'learn-equation__blank--solved anim-pop' : ''}">
              ${solved ? step.respuesta : '?'}
            </span>
          </div>

          <p class="learn-explain">${step.explicacionHtml}</p>
          <div class="learn-sum-chip">Suma: ${step.sumaRepetida}</div>

          ${renderGroupsStage(step, highlightPods)}

          <div class="feedback-slot ${
            feedback ? (feedback.type === 'ok' ? 'feedback-slot--ok' : 'feedback-slot--hint') : ''
          }">
            ${feedback ? feedback.text : `¿Cuántos ${meta.plural} hay en total?`}
          </div>
        </section>

        <section class="learn-options" aria-label="Opciones de respuesta">
          ${optionsHtml}
        </section>
      </main>
    `;

    bindEvents(step);
  }

  function bindEvents(step) {
    container.querySelector('#btn-exit').addEventListener('click', () => {
      audioEngine.playClick();
      router.navigate('#modulo/multiplicaciones');
    });

    const muteBtn = container.querySelector('#btn-mute');
    muteBtn.addEventListener('click', () => {
      const muted = audioEngine.toggleMute();
      muteBtn.textContent = muted ? '🔇' : '🔊';
      muteBtn.classList.toggle('icon-btn--muted', muted);
    });

    container.querySelectorAll('[data-value]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (isTransitioning) return;
        const chosen = Number(btn.dataset.value);

        if (chosen === step.respuesta) {
          isTransitioning = true;
          if (!hadErrorOnCurrent) aciertosPrimerIntento += 1;
          audioEngine.playCorrect();
          renderStep({ type: 'ok', text: `¡Exacto! ${step.tabla} × ${step.factor} = ${step.respuesta} 🌟` }, true, true);

          pendingTimer = window.setTimeout(() => {
            isTransitioning = false;
            hadErrorOnCurrent = false;
            currentIndex += 1;
            if (currentIndex < pasos.length) {
              renderStep();
            } else {
              finishLearnSession();
            }
          }, 950);
        } else {
          erroresTotales += 1;
          hadErrorOnCurrent = true;
          audioEngine.playWrong();
          btn.classList.add('answer-btn--wrong', 'anim-shake');
          btn.disabled = true;

          const feedbackEl = container.querySelector('.feedback-slot');
          if (feedbackEl) {
            feedbackEl.className = 'feedback-slot feedback-slot--hint';
            feedbackEl.textContent =
              step.respuesta === 0
                ? '¡Pista! Cuando no hay objetos en las cápsulas, el total es 0 😉'
                : '¡Casi! Cuenta los dibujos de cada cápsula e inténtalo de nuevo 😉';
          }
          container.querySelectorAll('.group-pod').forEach((pod) => pod.classList.add('group-pod--highlight'));
        }
      });
    });
  }

  function finishLearnSession() {
    const duracionSeg = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    const sessionRecord = store.recordSessionResult({
      modulo: 'multiplicaciones',
      modo: 'aprende',
      tablaONivel: tabla,
      aciertos: aciertosPrimerIntento,
      errores: erroresTotales,
      rachaMax: aciertosPrimerIntento,
      estrellas: 0, // Las estrellas se ganan en Modo Desafío; Aprende desbloquea la insignia 🔭
      duracionSeg,
    });

    if (sessionRecord) {
      dbService.registrarSesion(sessionRecord);
    }

    store.setLastSummary({
      modulo: 'multiplicaciones',
      modo: 'aprende',
      tabla,
      aciertos: pasos.length,
      total: pasos.length,
      errores: erroresTotales,
      rachaMax: aciertosPrimerIntento,
      estrellas: 0,
    });

    router.navigate('#resumen');
  }

  renderStep();

  return () => {
    window.clearTimeout(pendingTimer);
  };
}
