/**
 * Efectos visuales ligeros en DOM/CSS (confeti y notificaciones toast).
 */

const CONFETTI_COLORS = ['#FFD166', '#FF7B54', '#2EC4B6', '#5B7CFA', '#FF6B8B', '#FFFFFF'];

/**
 * Lanza una lluvia de confeti colorida y limpia automáticamente los nodos al terminar.
 */
export function launchConfetti(count = 42) {
  const layer = document.getElementById('effects-layer');
  if (!layer) return;

  const fragment = document.createDocumentFragment();
  const created = [];

  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';

    const size = 8 + Math.random() * 7;
    const left = Math.random() * 100;
    const delay = Math.random() * 0.45;
    const duration = 1.7 + Math.random() * 1.1;
    const drift = `${Math.round((Math.random() - 0.5) * 120)}px`;
    const spin = `${Math.round(320 + Math.random() * 540)}deg`;

    piece.style.left = `${left}%`;
    piece.style.width = `${size}px`;
    piece.style.height = `${size * (0.6 + Math.random() * 0.8)}px`;
    piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    piece.style.animationDelay = `${delay}s`;
    piece.style.setProperty('--dur', `${duration}s`);
    piece.style.setProperty('--drift', drift);
    piece.style.setProperty('--spin', spin);

    fragment.appendChild(piece);
    created.push(piece);
  }

  layer.appendChild(fragment);

  window.setTimeout(() => {
    created.forEach((node) => node.remove());
  }, 3400);
}

/**
 * Muestra un aviso discreto temporal en la parte inferior de la pantalla.
 */
export function showToast(message, durationMs = 2200) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.role = 'status';
  toast.textContent = message;
  document.body.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, durationMs);
}
