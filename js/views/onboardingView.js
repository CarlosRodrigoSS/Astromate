/**
 * Vista de Onboarding sin fricción (cero contraseñas, soporte multi-jugador)
 */
import { APP_CONFIG, AVATARS, getAvatarMeta } from '../services/config.js';
import { store } from '../core/state.js';
import { router } from '../core/router.js';
import { audioEngine } from '../core/audioEngine.js';
import { dbService } from '../services/dbService.js';
import { showToast } from '../core/effects.js';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderOnboardingView(container) {
  const players = store.getPlayers();
  let mode = players.length > 0 ? 'select' : 'create';
  let selectedAvatar = AVATARS[0].id;
  let secretTapCount = 0;
  let secretTapTimer = null;

  function render() {
    const currentPlayers = store.getPlayers();
    const isMuted = audioEngine.isMuted();

    container.innerHTML = `
      <main class="view">
        <header class="top-bar">
          <div class="top-bar__left"></div>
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

        <section class="brand-hero">
          <button type="button" id="brand-logo-btn" class="brand-hero__logo" aria-label="AstroMate">
            <span class="brand-hero__icon anim-float" aria-hidden="true">🚀</span>
            <h1 class="brand-hero__title">${APP_CONFIG.APP_NAME}</h1>
          </button>
          <p class="brand-hero__subtitle">${APP_CONFIG.APP_SUBTITLE}</p>
        </section>

        <section class="card onboarding-card">
          ${mode === 'select' && currentPlayers.length > 0 ? renderSelectMode(currentPlayers) : renderCreateMode(currentPlayers.length > 0)}
        </section>
      </main>
    `;

    bindEvents();
  }

  function renderSelectMode(list) {
    const cardsHtml = list
      .map((player) => {
        const avatar = getAvatarMeta(player.avatar);
        const totalStars = store.getTotalStars(player);
        return `
          <button type="button" class="profile-card" data-player-id="${escapeHtml(player.id)}">
            <span class="profile-card__avatar" style="background: ${avatar.color};">${avatar.emoji}</span>
            <span class="profile-card__name">${escapeHtml(player.nombre)}</span>
            <span class="profile-card__stars">⭐ ${totalStars} estrellas</span>
          </button>
        `;
      })
      .join('');

    return `
      <h2 class="onboarding-card__heading">¿Quién va a jugar hoy?</h2>
      <div class="profiles-grid">${cardsHtml}</div>
      <button type="button" id="btn-show-create" class="btn btn--nebula">
        ➕ Nuevo explorador
      </button>
    `;
  }

  function renderCreateMode(hasExistingPlayers) {
    const avatarsHtml = AVATARS.map((av) => {
      const isSelected = av.id === selectedAvatar;
      return `
        <button
          type="button"
          class="avatar-option ${isSelected ? 'avatar-option--selected' : ''}"
          data-avatar-id="${av.id}"
          aria-pressed="${isSelected}"
        >
          <span class="avatar-option__emoji">${av.emoji}</span>
          <span class="avatar-option__label">${av.nombre}</span>
        </button>
      `;
    }).join('');

    return `
      <h2 class="onboarding-card__heading">¡Crea tu astronauta!</h2>
      <form id="create-player-form" class="onboarding-card" novalidate>
        <div class="name-field">
          <label class="name-field__label" for="player-name-input">Escribe tu nombre o apodo:</label>
          <input
            id="player-name-input"
            class="name-input"
            type="text"
            maxlength="18"
            autocomplete="off"
            placeholder="Ej. Sofi, Mateo..."
            required
          />
        </div>

        <div class="name-field">
          <span class="name-field__label">Elige tu compañero espacial:</span>
          <div class="avatar-grid">${avatarsHtml}</div>
        </div>

        <button type="submit" class="btn btn--primary">
          🚀 ¡A Despegar!
        </button>

        ${
          hasExistingPlayers
            ? `<button type="button" id="btn-back-select" class="btn btn--planet">⬅️ Volver a los jugadores</button>`
            : ''
        }
      </form>
    `;
  }

  function bindEvents() {
    const muteBtn = container.querySelector('#btn-mute');
    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        const muted = audioEngine.toggleMute();
        muteBtn.textContent = muted ? '🔇' : '🔊';
        muteBtn.classList.toggle('icon-btn--muted', muted);
      });
    }

    // Atajo discreto para padres: 5 toques rápidos en el logo abren #admin
    const logoBtn = container.querySelector('#brand-logo-btn');
    if (logoBtn) {
      logoBtn.addEventListener('click', () => {
        secretTapCount += 1;
        window.clearTimeout(secretTapTimer);
        if (secretTapCount >= 5) {
          secretTapCount = 0;
          router.navigate('#admin');
          return;
        }
        secretTapTimer = window.setTimeout(() => {
          secretTapCount = 0;
        }, 2200);
      });
    }

    // Selección de jugador existente (1 toque)
    container.querySelectorAll('[data-player-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioEngine.playClick();
        const player = store.setActivePlayer(btn.dataset.playerId);
        if (player) {
          dbService.registrarJugador(player);
          router.navigate('#mundos');
        }
      });
    });

    const showCreateBtn = container.querySelector('#btn-show-create');
    if (showCreateBtn) {
      showCreateBtn.addEventListener('click', () => {
        audioEngine.playClick();
        mode = 'create';
        render();
      });
    }

    const backSelectBtn = container.querySelector('#btn-back-select');
    if (backSelectBtn) {
      backSelectBtn.addEventListener('click', () => {
        audioEngine.playClick();
        mode = 'select';
        render();
      });
    }

    // Selección de avatar
    container.querySelectorAll('[data-avatar-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioEngine.playClick();
        selectedAvatar = btn.dataset.avatarId;
        container.querySelectorAll('[data-avatar-id]').forEach((other) => {
          const active = other.dataset.avatarId === selectedAvatar;
          other.classList.toggle('avatar-option--selected', active);
          other.setAttribute('aria-pressed', String(active));
        });
      });
    });

    // Envío del formulario
    const form = container.querySelector('#create-player-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = container.querySelector('#player-name-input');
        const nombre = input ? input.value.trim() : '';

        if (!nombre) {
          audioEngine.playWrong();
          if (input) {
            input.classList.add('anim-shake');
            input.focus();
            window.setTimeout(() => input.classList.remove('anim-shake'), 420);
          }
          showToast('¡Escribe tu nombre para despegar! 🚀');
          return;
        }

        audioEngine.playCorrect();
        const avatarMeta = getAvatarMeta(selectedAvatar);
        const newPlayer = store.createPlayer({
          nombre,
          avatar: avatarMeta.emoji,
        });
        dbService.registrarJugador(newPlayer);
        router.navigate('#mundos');
      });
    }
  }

  render();

  return () => {
    window.clearTimeout(secretTapTimer);
  };
}
