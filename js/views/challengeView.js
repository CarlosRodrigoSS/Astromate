/**
 * Vista Modo Desafío (Práctica) — Multiplicaciones
 * 10 preguntas dinámicas con 4 botones grandes, barra de progreso, contador de racha
 * y retroalimentación inmediata en 100dvh sin scroll vertical.
 */
import { generarSesionDesafio, calcularEstrellas } from '../modules/multiplicaciones/engine.js';
import { getTableMeta } from '../modules/multiplicaciones/config.js';
import { store } from '../core/state.js';
import { router } from '../core/router.js';
import { audioEngine } from '../core/audioEngine.js';
import { dbService } from '../services/dbService.js';

const MENSAJES_ACIERTO = [
  '¡Genial! 🌟',
  '¡Súper rápido! 🚀',
  '¡Excelente! ⭐',
  '¡Increíble! 🎉',
  '¡Eres un astro! 🪐',
];

export function renderChallengeView(container, [tablaParam]) {
  const tabla = Number(tablaParam);
  if (Number.isNaN(tabla) || tabla < 0 || tabla > 10) {
    router.navigate('#modulo/multiplicaciones');
    return;
  }

  const meta = getTableMeta(tabla);
  const preguntas = generarSesionDesafio(tabla);
  const startTime = Date.now();

  let currentIndex = 0;
  let aciertos = 0;
  let errores = 0;
  let rachaActual = 0;
  let rachaMax = 0;
  let locked = false;
  let pendingTimer = null;

  function renderQuestion() {
    const q = preguntas[currentIndex];
    const progressPct = Math.round((currentIndex / preguntas.length) * 100);
    const isMuted = audioEngine.isMuted();

    const optionsHtml = q.opciones
      .map(
        (opt) => `
          <button type="button" class="answer-btn" data-value="${opt}">
            ${opt}
          </button>
        `
      )
      .join('');

    container.innerHTML = `
      <main class="view view--game">
        <header class="game-hud">
          <button type="button" id="btn-exit" class="icon-btn" aria-label="Salir a tablas">⬅️</button>
          <div class="progress-track" aria-label="Pregunta ${q.indice} de ${q.total}">
            <div class="progress-fill" style="width: ${Math.max(8, progressPct)}%;">
              <span class="progress-rocket" aria-hidden="true">🚀</span>
            </div>
          </div>
          <span id="streak-badge" class="stat-badge stat-badge--streak" aria-label="Racha actual ${rachaActual}">
            🔥 ${rachaActual}
          </span>
          <button
            type="button"
            id="btn-mute"
            class="icon-btn ${isMuted ? 'icon-btn--muted' : ''}"
            aria-label="${isMuted ? 'Activar sonido' : 'Silenciar sonido'}"
          >
            ${isMuted ? '🔇' : '🔊'}
          </button>
        </header>

        <section class="challenge-stage">
          <article class="challenge-card">
            <span class="challenge-tag">${meta.objeto} Tabla del ${tabla} · ${q.indice}/${q.total}</span>
            <div class="challenge-question" aria-label="¿Cuánto es ${q.tabla} por ${q.factor}?">
              <span>${q.tabla}</span>
              <span class="challenge-question__op">×</span>
              <span>${q.factor}</span>
              <span>=</span>
              <span style="color: var(--color-planet);">?</span>
            </div>
          </article>

          <div id="challenge-feedback" class="challenge-feedback" role="status" aria-live="polite"></div>
        </section>

        <section class="answers-grid" aria-label="Opciones de respuesta">
          ${optionsHtml}
        </section>
      </main>
    `;

    bindEvents(q);
  }

  function bindEvents(q) {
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

    const buttons = [...container.querySelectorAll('[data-value]')];
    const feedbackEl = container.querySelector('#challenge-feedback');
    const streakEl = container.querySelector('#streak-badge');

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (locked) return;
        locked = true;

        const chosen = Number(btn.dataset.value);
        buttons.forEach((b) => {
          b.disabled = true;
        });

        if (chosen === q.respuesta) {
          aciertos += 1;
          rachaActual += 1;
          if (rachaActual > rachaMax) rachaMax = rachaActual;

          btn.classList.add('answer-btn--correct', 'anim-pop');
          if (rachaActual >= 3) {
            audioEngine.playStreak();
          } else {
            audioEngine.playCorrect();
          }

          if (streakEl) {
            streakEl.textContent = `🔥 ${rachaActual}`;
            streakEl.classList.add('anim-pop');
          }

          if (feedbackEl) {
            const msg =
              rachaActual >= 3
                ? `¡Racha de ${rachaActual}! 🔥`
                : MENSAJES_ACIERTO[currentIndex % MENSAJES_ACIERTO.length];
            feedbackEl.className = 'challenge-feedback challenge-feedback--ok anim-pop';
            feedbackEl.textContent = msg;
          }

          scheduleNext(760);
        } else {
          errores += 1;
          rachaActual = 0;

          btn.classList.add('answer-btn--wrong', 'anim-shake');
          audioEngine.playWrong();

          // Resaltar amablemente la respuesta correcta para reforzar aprendizaje
          const correctBtn = buttons.find((b) => Number(b.dataset.value) === q.respuesta);
          if (correctBtn) {
            correctBtn.classList.add('answer-btn--reveal');
          }

          if (streakEl) {
            streakEl.textContent = '🔥 0';
          }

          if (feedbackEl) {
            feedbackEl.className = 'challenge-feedback challenge-feedback--wrong';
            feedbackEl.textContent = `¡Buen intento! ${q.tabla} × ${q.factor} = ${q.respuesta}`;
          }

          scheduleNext(1280);
        }
      });
    });
  }

  function scheduleNext(delayMs) {
    pendingTimer = window.setTimeout(() => {
      locked = false;
      currentIndex += 1;
      if (currentIndex < preguntas.length) {
        renderQuestion();
      } else {
        finishChallengeSession();
      }
    }, delayMs);
  }

  function finishChallengeSession() {
    const duracionSeg = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    const estrellas = calcularEstrellas(aciertos, preguntas.length);

    const sessionRecord = store.recordSessionResult({
      modulo: 'multiplicaciones',
      modo: 'desafio',
      tablaONivel: tabla,
      aciertos,
      errores,
      rachaMax,
      estrellas,
      duracionSeg,
    });

    if (sessionRecord) {
      dbService.registrarSesion(sessionRecord);
    }

    store.setLastSummary({
      modulo: 'multiplicaciones',
      modo: 'desafio',
      tabla,
      aciertos,
      total: preguntas.length,
      errores,
      rachaMax,
      estrellas,
    });

    router.navigate('#resumen');
  }

  renderQuestion();

  return () => {
    window.clearTimeout(pendingTimer);
  };
}
