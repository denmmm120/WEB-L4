import { h, qs, qsa, debounce } from '../core/dom.js';
import { formatCompact, formatPercent, formatPrice, trendOf } from '../core/format.js';
import { assetService } from '../services/ItemService.js';
import { watchlist } from '../services/WatchlistStore.js';
import { coinLogo, watchButton } from '../components/coin.js';
import { ListView, skeletonRow } from './ListView.js';
import { Paginator } from './Paginator.js';

export const PAGE_SIZE = 8;

const CATEGORIES = ['all', 'layer-1', 'defi', 'nft'];
const TRENDS = {
  all: {},
  gainers: { change24h_gte: 0 },
  losers: { change24h_lte: -0.01 },
};
const SORTS = ['marketCap:desc', 'marketCap:asc', 'price:desc', 'price:asc', 'change24h:desc', 'change24h:asc', 'volume24h:desc', 'name:asc', 'name:desc'];

export const DEFAULT_STATE = Object.freeze({ q: '', category: 'all', trend: 'all', sort: 'marketCap:desc', page: 1 });

export function readState(query = {}) {
  const page = Number.parseInt(query.page, 10);
  return {
    q: (query.q ?? '').trim().slice(0, 40),
    category: CATEGORIES.includes(query.category) ? query.category : DEFAULT_STATE.category,
    trend: query.trend in TRENDS ? query.trend : DEFAULT_STATE.trend,
    sort: SORTS.includes(query.sort) ? query.sort : DEFAULT_STATE.sort,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function toQuery(state) {
  return Object.fromEntries(Object.entries(state).filter(([key, value]) => value !== DEFAULT_STATE[key]));
}

function toApiParams({ q, category, trend, sort, page }) {
  const [field, order] = sort.split(':');
  return {
    _page: page,
    _limit: PAGE_SIZE,
    _sort: field,
    _order: order,
    ...(q && { search_like: q.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }),
    ...(category !== 'all' && { category }),
    ...TRENDS[trend],
  };
}

export class AssetsListView {
  constructor(root, { navigate, itemHref }) {
    this.root = root;
    this.navigate = navigate;
    this.itemHref = itemHref;
    this.state = { ...DEFAULT_STATE };
    this.requestId = 0;

    this.title = qs('[data-list-title]', root);
    this.search = qs('[data-list-search]', root);
    this.searchInput = qs('input[name="q"]', this.search);
    this.filterButtons = qsa('[data-filter]', root);
    this.trendSelect = qs('[data-list-trend]', root);
    this.sortSelect = qs('[data-list-sort]', root);
    this.summary = qs('[data-list-summary]', root);
    this.resetButton = qs('[data-list-reset]', root);
    this.table = qs('.assets-table', root);

    this.list = new ListView({
      root: qs('[data-list-body]', root),
      status: qs('[data-list-status]', root),
      busyTarget: this.table,
      renderItem: (asset) => this.renderRow(asset),
      renderSkeleton: () => skeletonRow(7),
      emptyMessage: 'No assets match your search and filters.',
    });
    this.paginator = new Paginator(qs('[data-list-pagination]', root), {
      label: 'Assets pages',
      onChange: (page) => {
        this.update({ page });
        this.title.focus({ preventScroll: true });
        this.root.scrollIntoView({ block: 'start', behavior: 'smooth' });
      },
    });

    this.#bindControls();
  }

  #bindControls() {
    const runSearch = debounce(() => this.update({ q: this.searchInput.value.trim(), page: 1 }, { replace: true }), 350);
    this.searchInput.addEventListener('input', runSearch);
    this.search.addEventListener('submit', (event) => {
      event.preventDefault();
      this.update({ q: this.searchInput.value.trim(), page: 1 });
    });

    this.filterButtons.forEach((button) => {
      button.addEventListener('click', () => this.update({ category: button.dataset.filter, page: 1 }));
    });
    this.trendSelect.addEventListener('change', () => this.update({ trend: this.trendSelect.value, page: 1 }));
    this.sortSelect.addEventListener('change', () => this.update({ sort: this.sortSelect.value, page: 1 }));
    this.resetButton.addEventListener('click', () => {
      this.update({ ...DEFAULT_STATE });
      this.searchInput.focus();
    });
  }

  update(patch, { replace = false } = {}) {
    this.navigate(toQuery({ ...this.state, ...patch }), { replace });
  }

  #syncControls() {
    const { q, category, trend, sort } = this.state;
    if (document.activeElement !== this.searchInput) {
      this.searchInput.value = q;
    }
    this.filterButtons.forEach((button) => {
      const active = button.dataset.filter === category;
      button.classList.toggle('filter-group__btn--active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    this.trendSelect.value = trend;
    this.sortSelect.value = sort;
    const [field, order] = sort.split(':');
    qsa('th[data-sort-field]', this.table).forEach((th) => {
      th.setAttribute('aria-sort', th.dataset.sortField === field ? (order === 'asc' ? 'ascending' : 'descending') : 'none');
    });
    this.resetButton.hidden = Object.keys(toQuery({ ...this.state, page: 1 })).length === 0;
  }

  async show(query) {
    this.state = readState(query);
    this.#syncControls();
    const requestId = ++this.requestId;

    this.summary.textContent = 'Loading assets…';
    this.list.loading(PAGE_SIZE);
    try {
      const [{ items, total }] = await Promise.all([
        assetService.list(toApiParams(this.state)),
        watchlist.load().catch(() => []),
      ]);
      if (requestId !== this.requestId) {
        return;
      }
      const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
      if (this.state.page > totalPages) {
        this.update({ page: totalPages }, { replace: true });
        return;
      }
      this.list.render(items, {
        emptyAction: h('button', {
          type: 'button',
          class: 'btn btn--outline btn--small',
          on: { click: () => this.resetButton.click() },
        }, 'Reset filters'),
      });
      this.paginator.render({ page: this.state.page, limit: PAGE_SIZE, total });
      this.#renderSummary(items.length, total, assetService.lastFromCache);
    } catch (error) {
      if (requestId !== this.requestId) {
        return;
      }
      this.summary.textContent = '';
      this.paginator.render({ page: 1, limit: PAGE_SIZE, total: 0 });
      this.list.error(error, () => this.show(query));
    }
  }

  #renderSummary(count, total, fromCache) {
    if (total === 0) {
      this.summary.textContent = 'No results';
      return;
    }
    const from = (this.state.page - 1) * PAGE_SIZE + 1;
    const to = from + count - 1;
    this.summary.replaceChildren(
      `Showing ${from}–${to} of ${total} ${total === 1 ? 'asset' : 'assets'}`,
      fromCache ? h('span', { class: 'badge badge--muted assets-summary__badge', title: 'Loaded from the local cache' }, 'cached') : '',
    );
  }

  renderRow(asset) {
    const trend = trendOf(asset.change24h);
    return h('tr', { class: 'assets-table__row', dataset: { category: asset.category } },
      h('td', { class: 'assets-table__td' }, asset.rank),
      h('th', { scope: 'row', class: 'assets-table__td assets-table__asset' },
        coinLogo(asset, { size: 32, cls: 'assets-table__logo' }),
        h('a', { href: this.itemHref(asset), class: 'assets-table__link' }, `${asset.name} (${asset.symbol})`)),
      h('td', { class: 'assets-table__td' }, h('data', { value: asset.price }, formatPrice(asset.price))),
      h('td', { class: `assets-table__td assets-table__change assets-table__change--${trend}` }, formatPercent(asset.change24h)),
      h('td', { class: 'assets-table__td' }, formatCompact(asset.volume24h)),
      h('td', { class: 'assets-table__td' }, formatCompact(asset.marketCap)),
      h('td', { class: 'assets-table__td' }, watchButton(asset)),
    );
  }
}
