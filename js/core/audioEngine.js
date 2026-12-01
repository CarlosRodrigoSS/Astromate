/**
 * Motor de Audio Sintetizado (Web Audio API nativa)
 * Cero archivos MP3 externos: respuesta inmediata y amigable para niños.
 */
import { APP_CONFIG } from '../services/config.js';

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = this._loadMutePreference();
    this._bindUnlockGesture();
  }

  _loadMutePreference() {
    try {
      return localStorage.getItem(APP_CONFIG.STORAGE_KEYS.AUDIO_MUTED) === 'true';
    } catch {
      return false;
    }
  }

  _saveMutePreference() {
    try {
      localStorage.setItem(APP_CONFIG.STORAGE_KEYS.AUDIO_MUTED, String(this.muted));
    } catch {
      // Ignorar si almacenamiento privado bloquea escritura
    }
  }

  /**
   * iOS Safari y navegadores móviles requieren un gesto del usuario
   * para crear o reanudar el AudioContext.
   */
  _bindUnlockGesture() {
    const unlock = () => {
      this._ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    this._saveMutePreference();
    if (!this.muted) {
      this.playClick();
    }
    return this.muted;
  }

  /**
   * Reproducción básica de una nota con envolvente suave (sin clics bruscos).
   */
  _playTone({ freq, startOffset = 0, duration = 0.14, type = 'sine', volume = 0.14, slideTo = null }) {
    if (this.muted) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Sonido suave de botón tipo burbuja */
  playClick() {
    this._playTone({
      freq: 520,
      slideTo: 660,
      duration: 0.065,
      type: 'sine',
      volume: 0.1,
    });
  }

  /** Sonido alegre al acertar (arpegio ascendente Do-Mi-Sol) */
  playCorrect() {
    this._playTone({ freq: 523.25, startOffset: 0, duration: 0.11, type: 'triangle', volume: 0.15 });
    this._playTone({ freq: 659.25, startOffset: 0.07, duration: 0.12, type: 'triangle', volume: 0.15 });
    this._playTone({ freq: 783.99, startOffset: 0.14, duration: 0.2, type: 'sine', volume: 0.16 });
  }

  /** Destello adicional cuando lleva una buena racha */
  playStreak() {
    this._playTone({ freq: 587.33, startOffset: 0, duration: 0.09, type: 'triangle', volume: 0.14 });
    this._playTone({ freq: 783.99, startOffset: 0.06, duration: 0.1, type: 'triangle', volume: 0.15 });
    this._playTone({ freq: 1046.5, startOffset: 0.13, duration: 0.24, type: 'sine', volume: 0.17 });
  }

  /** Sonido suave y amigable al equivocarse (nada frustrante ni estridente) */
  playWrong() {
    this._playTone({ freq: 340, slideTo: 300, startOffset: 0, duration: 0.14, type: 'sine', volume: 0.12 });
    this._playTone({ freq: 290, slideTo: 255, startOffset: 0.12, duration: 0.18, type: 'sine', volume: 0.11 });
  }

  /** Fanfarria corta de celebración al completar una sesión */
  playCelebration() {
    const notes = [
      { freq: 523.25, t: 0, d: 0.12 },
      { freq: 659.25, t: 0.1, d: 0.12 },
      { freq: 783.99, t: 0.2, d: 0.14 },
      { freq: 1046.5, t: 0.32, d: 0.35 },
    ];
    notes.forEach((n) => {
      this._playTone({
        freq: n.freq,
        startOffset: n.t,
        duration: n.d,
        type: 'triangle',
        volume: 0.16,
      });
    });
  }
}

export const audioEngine = new AudioEngine();
