import { h } from '../core/dom.js';

export class Toast {
  static #region;

  static #getRegion() {
    if (!Toast.#region) {
      Toast.#region = h('div', { class: 'toast-region', role: 'status', 'aria-live': 'polite' });
      document.body.append(Toast.#region);
    }
    return Toast.#region;
  }

  static show(message, { type = 'info', duration = 4000 } = {}) {
    const toast = h('p', { class: ['toast', `toast--${type}`] }, message);
    Toast.#getRegion().append(toast);
    setTimeout(() => {
      toast.classList.add('toast--leaving');
      toast.addEventListener('animationend', () => toast.remove(), { once: true });
      setTimeout(() => toast.remove(), 600);
    }, duration);
  }

  static success(message) {
    Toast.show(message, { type: 'success' });
  }

  static error(message) {
    Toast.show(message, { type: 'error', duration: 6000 });
  }
}
