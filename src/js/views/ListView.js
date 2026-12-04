import { h } from '../core/dom.js';
import { StatusView } from './StatusView.js';

export class ListView {
  constructor({ root, status, renderItem, renderSkeleton, busyTarget, emptyMessage = 'Nothing found.' }) {
    this.root = root;
    this.status = new StatusView(status);
    this.renderItem = renderItem;
    this.renderSkeleton = renderSkeleton;
    this.busyTarget = busyTarget ?? root;
    this.emptyMessage = emptyMessage;
    this.status.clear();
  }

  loading(count = 5) {
    this.busyTarget.setAttribute('aria-busy', 'true');
    if (this.renderSkeleton) {
      this.root.replaceChildren(...Array.from({ length: count }, () => this.renderSkeleton()));
    }
    this.status.loading();
  }

  render(items, { emptyAction } = {}) {
    this.busyTarget.removeAttribute('aria-busy');
    this.root.replaceChildren(...items.map((item, index) => this.renderItem(item, index)));
    if (items.length === 0) {
      this.status.empty(this.emptyMessage, emptyAction);
    } else {
      this.status.clear();
    }
  }

  error(error, onRetry) {
    this.busyTarget.removeAttribute('aria-busy');
    this.root.replaceChildren();
    this.status.error(error, onRetry);
  }
}

export function skeletonRow(columns) {
  return h('tr', { class: 'skeleton-row', 'aria-hidden': 'true' },
    Array.from({ length: columns }, () => h('td', { class: 'assets-table__td' }, h('span', { class: 'skeleton' }))));
}
