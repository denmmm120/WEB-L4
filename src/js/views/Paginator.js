import { h } from '../core/dom.js';

export class Paginator {
  constructor(root, { onChange, label = 'Pagination' }) {
    this.root = root;
    this.onChange = onChange;
    this.root.classList.add('pagination');
    this.root.setAttribute('aria-label', label);
  }

  static pages(current, total) {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages = new Set([1, total, current - 1, current, current + 1]);
    const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
    return sorted.flatMap((page, i) => (i > 0 && page - sorted[i - 1] > 1 ? ['gap', page] : [page]));
  }

  render({ page, limit, total }) {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    this.root.hidden = totalPages <= 1;
    if (this.root.hidden) {
      this.root.replaceChildren();
      return;
    }

    const button = (label, target, { current = false, ariaLabel, cls } = {}) => h('button', {
      type: 'button',
      class: ['pagination__btn', cls, current && 'pagination__btn--current'],
      'aria-label': ariaLabel,
      'aria-current': current ? 'page' : undefined,
      disabled: target < 1 || target > totalPages || undefined,
      on: { click: () => !current && this.onChange(target) },
    }, label);

    this.root.replaceChildren(h('ul', { class: 'pagination__list' },
      h('li', {}, button('‹ Prev', page - 1, { ariaLabel: 'Previous page', cls: 'pagination__btn--step' })),
      Paginator.pages(page, totalPages).map((p) => h('li', {},
        p === 'gap'
          ? h('span', { class: 'pagination__gap', 'aria-hidden': 'true' }, '…')
          : button(String(p), p, { current: p === page, ariaLabel: `Page ${p}` }))),
      h('li', {}, button('Next ›', page + 1, { ariaLabel: 'Next page', cls: 'pagination__btn--step' })),
    ));
  }
}
