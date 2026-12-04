import { h } from '../core/dom.js';

export class StatusView {
  constructor(root) {
    this.root = root;
    this.root.classList.add('status');
    this.root.setAttribute('role', 'status');
    this.root.setAttribute('aria-live', 'polite');
  }

  loading(message = 'Loading…') {
    this.#show('loading', h('span', { class: 'spinner', 'aria-hidden': 'true' }), h('span', {}, message));
  }

  error(error, onRetry) {
    const children = [
      h('span', { class: 'status__icon', 'aria-hidden': 'true' }, '!'),
      h('span', { class: 'status__text' }, error?.message ?? String(error)),
    ];
    if (onRetry) {
      children.push(h('button', {
        type: 'button',
        class: 'btn btn--outline btn--small status__retry',
        on: { click: onRetry },
      }, 'Try again'));
    }
    this.#show('error', ...children);
  }

  empty(message, action) {
    this.#show('empty', h('span', { class: 'status__text' }, message), action ?? null);
  }

  clear() {
    this.root.hidden = true;
    this.root.className = 'status';
    this.root.replaceChildren();
  }

  #show(type, ...children) {
    this.root.hidden = false;
    this.root.className = `status status--${type}`;
    this.root.replaceChildren(...children.filter(Boolean));
  }
}
