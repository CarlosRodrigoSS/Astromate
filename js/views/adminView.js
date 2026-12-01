/**
 * Vista Oculta #admin — Panel Básico de Métricas (Mobile-First)
 * Protegida por PIN simple configurable en js/services/config.js.
 */
import { APP_CONFIG, getAvatarMeta } from '../services/config.js';
import { dbService } from '../services/dbService.js';
import { router } from '../core/router.js';
import { store } from '../core/state.js';
import { audioEngine } from '../core/audioEngine.js';
import { showToast } from '../core/effects.js';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatearFecha(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleString('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function renderAdminView(container) {
  let unlocked = false;
  let pinValue = '';
  let adminData = null;
  let loading = false;
  let filterModulo = 'todos';
  let filterTabla = 'todas';

  function renderPinScreen(errorText = '') {
    const dots = Array.from({ length: APP_CONFIG.ADMIN_PIN.length }, (_, idx) => {
      const filled = idx < pinValue.length;
      return `<span class="pin-dot ${filled ? 'pin-dot--filled' : ''}"></span>`;
    }).join('');

    container.innerHTML = `
      <main class="view">
        <header class="top-bar">
          <button type="button" id="btn-admin-exit" class="icon-btn" aria-label="Salir del panel">⬅️</button>
          <span class="stat-badge">🔐 Panel de Métricas</span>
        </header>

        <section class="card admin-pin-card">
          <h1 style="font-size: 1.4rem;">Acceso para Padres / Docente</h1>
          <p style="font-size: 0.9rem; color: var(--text-muted); font-weight: 700; text-align: center;">
            Ingresa el PIN de ${APP_CONFIG.ADMIN_PIN.length} dígitos para ver el progreso.
          </p>

          <div class="pin-dots" aria-label="PIN ingresado: ${pinValue.length} dígitos">
            ${dots}
          </div>

          <p style="min-height: 22px; color: var(--color-wrong-dark); font-weight: 800; font-size: 0.88rem;">
            ${errorText}
          </p>

          <div class="pin-pad">
            ${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫']
              .map((k) => `<button type="button" class="pin-key" data-key="${k}">${k}</button>`)
              .join('')}
          </div>
        </section>
      </main>
    `;

    container.querySelector('#btn-admin-exit').addEventListener('click', () => {
      audioEngine.playClick();
      router.navigate(store.getActivePlayer() ? '#mundos' : '#onboarding');
    });

    container.querySelectorAll('[data-key]').forEach((btn) => {
      btn.addEventListener('click', () => handleKey(btn.dataset.key));
    });
  }

  function handleKey(key) {
    if (unlocked) return;
    audioEngine.playClick();

    if (key === 'C') {
      pinValue = '';
      renderPinScreen();
      return;
    }
    if (key === '⌫') {
      pinValue = pinValue.slice(0, -1);
      renderPinScreen();
      return;
    }

    if (pinValue.length < APP_CONFIG.ADMIN_PIN.length) {
      pinValue += key;
    }

    if (pinValue.length === APP_CONFIG.ADMIN_PIN.length) {
      if (pinValue === APP_CONFIG.ADMIN_PIN) {
        unlocked = true;
        audioEngine.playCorrect();
        loadDashboard();
      } else {
        audioEngine.playWrong();
        pinValue = '';
        renderPinScreen('PIN incorrecto. Intenta de nuevo.');
      }
    } else {
      renderPinScreen();
    }
  }

  function onKeyDown(e) {
    if (unlocked) return;
    if (e.key >= '0' && e.key <= '9') {
      handleKey(e.key);
    } else if (e.key === 'Backspace') {
      handleKey('⌫');
    }
  }

  async function loadDashboard() {
    loading = true;
    renderDashboard();
    adminData = await dbService.obtenerResumenAdmin();
    loading = false;
    renderDashboard();
  }

  function renderDashboard() {
    if (loading || !adminData) {
      container.innerHTML = `
        <main class="view">
          <header class="top-bar">
            <button type="button" id="btn-admin-exit" class="icon-btn" aria-label="Salir">⬅️</button>
            <span class="stat-badge">📊 Métricas AstroMate</span>
          </header>
          <div class="admin-empty">Cargando métricas... 🛰️</div>
        </main>
      `;
      container.querySelector('#btn-admin-exit').addEventListener('click', () => {
        router.navigate(store.getActivePlayer() ? '#mundos' : '#onboarding');
      });
      return;
    }

    const { fuente, jugadores, sesiones, pendientes } = adminData;
    const totalAciertos = sesiones.reduce((acc, s) => acc + (Number(s.aciertos) || 0), 0);
    const totalRespuestas = sesiones.reduce(
      (acc, s) => acc + (Number(s.aciertos) || 0) + (Number(s.errores) || 0),
      0
    );
    const precision = totalRespuestas > 0 ? Math.round((totalAciertos / totalRespuestas) * 100) : 0;

    // Agrupar tablas jugadas por jugador
    const sesionesPorJugador = new Map();
    sesiones.forEach((s) => {
      const list = sesionesPorJugador.get(s.jugador_id) || [];
      list.push(s);
      sesionesPorJugador.set(s.jugador_id, list);
    });

    const filteredSessions = sesiones.filter((s) => {
      if (filterModulo !== 'todos' && s.modulo !== filterModulo) return false;
      if (filterTabla !== 'todas' && String(s.tabla_o_nivel) !== filterTabla) return false;
      return true;
    });

    const sourceLabel =
      fuente === 'supabase'
        ? '☁️ Conectado a Supabase'
        : fuente === 'offline_local'
          ? '📴 Sin internet (datos locales)'
          : '💾 Modo local (configura Supabase en config.js)';

    const playersHtml =
      jugadores.length === 0
        ? `<div class="admin-empty">Aún no hay exploradores registrados.</div>`
        : jugadores
            .map((j) => {
              const av = getAvatarMeta(j.avatar);
              const susSesiones = sesionesPorJugador.get(j.id) || [];
              const tablas = [...new Set(susSesiones.map((s) => `×${s.tabla_o_nivel}`))].sort();
              return `
                <article class="admin-row">
                  <div class="admin-row__main">
                    <span class="admin-row__avatar">${av.emoji}</span>
                    <div>
                      <div class="admin-row__title">${escapeHtml(j.nombre)}</div>
                      <div class="admin-row__meta">
                        Tablas: ${tablas.length > 0 ? tablas.join(', ') : 'Sin sesiones aún'}
                      </div>
                      <div class="admin-row__meta">Última vez: ${formatearFecha(j.ultima_actividad || j.creado_en)}</div>
                    </div>
                  </div>
                  <div class="admin-row__right">${susSesiones.length} jugadas</div>
                </article>
              `;
            })
            .join('');

    const sessionsHtml =
      filteredSessions.length === 0
        ? `<div class="admin-empty">No hay sesiones para este filtro.</div>`
        : filteredSessions
            .slice(0, 40)
            .map((s) => {
              const av = getAvatarMeta(s.avatar_jugador);
              const modoLabel = s.modo === 'aprende' ? '🔭 Aprende' : '🚀 Desafío';
              return `
                <article class="admin-row">
                  <div class="admin-row__main">
                    <span class="admin-row__avatar">${av.emoji}</span>
                    <div>
                      <div class="admin-row__title">
                        ${escapeHtml(s.nombre_jugador)} · Tabla ×${escapeHtml(s.tabla_o_nivel)}
                      </div>
                      <div class="admin-row__meta">
                        ${modoLabel} · ${escapeHtml(s.modulo)} · ${formatearFecha(s.creado_en)}
                      </div>
                    </div>
                  </div>
                  <div class="admin-row__right">
                    <div>✅ ${s.aciertos} / ❌ ${s.errores}</div>
                    <div>${s.estrellas > 0 ? '⭐'.repeat(s.estrellas) : '—'}</div>
                  </div>
                </article>
              `;
            })
            .join('');

    container.innerHTML = `
      <main class="view">
        <header class="top-bar">
          <button type="button" id="btn-admin-exit" class="icon-btn" aria-label="Salir">⬅️</button>
          <span class="stat-badge">📊 Panel AstroMate</span>
          <button type="button" id="btn-refresh" class="icon-btn" aria-label="Actualizar datos">🔄</button>
        </header>

        <section class="admin-banner">
          <span>${sourceLabel}</span>
          <span>Cola pendiente: <strong>${pendientes}</strong></span>
        </section>

        ${
          pendientes > 0
            ? `<button type="button" id="btn-sync-now" class="btn btn--nebula">☁️ Reintentar sincronización (${pendientes})</button>`
            : ''
        }

        <section class="admin-kpis">
          <div class="admin-kpi">
            <div class="admin-kpi__value">${jugadores.length}</div>
            <div class="admin-kpi__label">Niños únicos</div>
          </div>
          <div class="admin-kpi">
            <div class="admin-kpi__value">${sesiones.length}</div>
            <div class="admin-kpi__label">Sesiones</div>
          </div>
          <div class="admin-kpi">
            <div class="admin-kpi__value">${precision}%</div>
            <div class="admin-kpi__label">Precisión</div>
          </div>
        </section>

        <section class="section-header">
          <h2 style="font-size: 1.15rem;">👨‍🚀 Exploradores registrados (${jugadores.length})</h2>
        </section>
        <section class="admin-list">${playersHtml}</section>

        <section class="section-header" style="margin-top: 6px;">
          <h2 style="font-size: 1.15rem;">📝 Sesiones recientes</h2>
        </section>

        <div class="admin-filter-row">
          <select id="filter-modulo" class="admin-select" aria-label="Filtrar por módulo">
            <option value="todos" ${filterModulo === 'todos' ? 'selected' : ''}>Todos los módulos</option>
            <option value="multiplicaciones" ${filterModulo === 'multiplicaciones' ? 'selected' : ''}>Multiplicaciones</option>
            <option value="sumas" ${filterModulo === 'sumas' ? 'selected' : ''}>Sumas</option>
            <option value="restas" ${filterModulo === 'restas' ? 'selected' : ''}>Restas</option>
            <option value="divisiones" ${filterModulo === 'divisiones' ? 'selected' : ''}>Divisiones</option>
            <option value="fracciones" ${filterModulo === 'fracciones' ? 'selected' : ''}>Fracciones</option>
          </select>

          <select id="filter-tabla" class="admin-select" aria-label="Filtrar por tabla">
            <option value="todas" ${filterTabla === 'todas' ? 'selected' : ''}>Todas las tablas</option>
            ${Array.from({ length: 11 }, (_, i) => `<option value="${i}" ${filterTabla === String(i) ? 'selected' : ''}>Tabla del ${i}</option>`).join('')}
          </select>
        </div>

        <section class="admin-list">${sessionsHtml}</section>
      </main>
    `;

    container.querySelector('#btn-admin-exit').addEventListener('click', () => {
      audioEngine.playClick();
      router.navigate(store.getActivePlayer() ? '#mundos' : '#onboarding');
    });

    container.querySelector('#btn-refresh').addEventListener('click', () => {
      audioEngine.playClick();
      loadDashboard();
    });

    const syncBtn = container.querySelector('#btn-sync-now');
    if (syncBtn) {
      syncBtn.addEventListener('click', async () => {
        audioEngine.playClick();
        const res = await dbService.procesarColaPendiente();
        showToast(
          res.enviados > 0
            ? `✅ ${res.enviados} evento(s) sincronizados`
            : 'Sin conexión o Supabase sin configurar'
        );
        loadDashboard();
      });
    }

    container.querySelector('#filter-modulo').addEventListener('change', (e) => {
      filterModulo = e.target.value;
      renderDashboard();
    });

    container.querySelector('#filter-tabla').addEventListener('change', (e) => {
      filterTabla = e.target.value;
      renderDashboard();
    });
  }

  window.addEventListener('keydown', onKeyDown);
  renderPinScreen();

  return () => {
    window.removeEventListener('keydown', onKeyDown);
  };
}
