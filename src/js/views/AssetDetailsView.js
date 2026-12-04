import { h, svg } from '../core/dom.js';
import {
  formatAmount, formatCompact, formatDate, formatPercent, formatPrice, formatSignedUsd, trendOf,
} from '../core/format.js';
import { assetService, transactionService } from '../services/ItemService.js';
import { watchlist } from '../services/WatchlistStore.js';
import { chartPoints, coinLogo, watchButton } from '../components/coin.js';
import { StatusView } from './StatusView.js';
import { ListView } from './ListView.js';

export const TIMEFRAMES = ['1D', '1W', '1M', '1Y', 'ALL'];
const TIMEFRAME_NAMES = { '1D': 'the last 24 hours', '1W': 'the last week', '1M': 'the last month', '1Y': 'the last year', ALL: 'all time' };
const CATEGORY_NAMES = { 'layer-1': 'Layer 1', defi: 'DeFi', nft: 'NFT / Metaverse' };

export const holdingsOf = (transactions) => transactions.reduce((sum, tx) => sum + (tx.type === 'sell' ? -tx.amount : tx.amount), 0);

export class AssetDetailsView {
  constructor(root, { backHref, onTimeframe, openTransactionForm }) {
    this.root = root;
    this.backHref = backHref;
    this.onTimeframe = onTimeframe;
    this.openTransactionForm = openTransactionForm;
    this.asset = null;
    this.requestId = 0;

    document.addEventListener('transactions:changed', (event) => {
      if (this.asset && event.detail?.assetId === this.asset.id && this.root.isConnected && !this.root.hidden) {
        this.#loadHistory();
      }
    });
  }

  async show(id, { timeframe = '1D' } = {}) {
    const tf = TIMEFRAMES.includes(timeframe) ? timeframe : '1D';
    if (this.asset?.id === id && this.root.childElementCount) {
      this.#renderChart(tf);
      return;
    }

    const requestId = ++this.requestId;
    const status = new StatusView(h('div'));
    this.root.setAttribute('aria-busy', 'true');
    this.root.replaceChildren(this.#backLink(), status.root);
    status.loading('Loading asset…');

    try {
      const [asset] = await Promise.all([assetService.get(id), watchlist.load().catch(() => [])]);
      if (requestId !== this.requestId) {
        return;
      }
      this.asset = asset;
      this.root.removeAttribute('aria-busy');
      this.#render(tf);
      document.title = `CryptoTrack — ${asset.name} (${asset.symbol}) Details`;
      this.#loadHistory();
    } catch (error) {
      if (requestId !== this.requestId) {
        return;
      }
      this.asset = null;
      this.root.removeAttribute('aria-busy');
      document.title = `CryptoTrack — ${error.isNotFound ? 'Asset not found' : 'Error'}`;
      status.error(
        error.isNotFound ? new Error(`We couldn't find an asset with the id "${id}".`) : error,
        error.isNotFound ? null : () => this.show(id, { timeframe: tf }),
      );
    }
  }

  focus() {
    (this.root.querySelector('.asset-hero__title') ?? this.root).focus({ preventScroll: false });
  }

  #backLink() {
    return h('a', { href: this.backHref(), class: 'back-link' }, h('span', { 'aria-hidden': 'true' }, '← '), 'Back to all assets');
  }

  #render(tf) {
    const asset = this.asset;
    const trend = trendOf(asset.change24h);

    const hero = h('header', { class: 'asset-hero' },
      h('div', { class: 'asset-hero__title-wrap' },
        coinLogo(asset, { size: 64, cls: 'asset-hero__logo', alt: `${asset.name} logo` }),
        h('div', { class: 'asset-hero__heading' },
          h('h1', { class: 'asset-hero__title', tabindex: '-1' }, asset.name, ' ', h('span', { class: 'asset-hero__symbol' }, `(${asset.symbol})`)),
          h('p', { class: 'asset-hero__tags' },
            h('span', { class: 'badge badge--muted' }, `Rank #${asset.rank}`),
            h('span', { class: 'badge badge--muted' }, CATEGORY_NAMES[asset.category] ?? asset.category)))),
      h('div', { class: 'asset-hero__price-wrap' },
        h('p', { class: 'asset-hero__price' }, h('data', { value: asset.price }, formatPrice(asset.price))),
        h('p', { class: `asset-hero__change asset-hero__change--${trend}` },
          h('span', { class: 'visually-hidden' }, '24h change: '), formatPercent(asset.change24h))),
      h('div', { class: 'asset-hero__actions' },
        h('button', {
          type: 'button',
          class: 'btn btn--primary',
          on: { click: (event) => this.openTransactionForm({ assetId: asset.id, opener: event.currentTarget }) },
        }, 'Add Transaction'),
        watchButton(asset, { variant: 'text', cls: 'btn btn--outline' })),
    );

    this.chart = h('section', { class: 'asset-chart', 'aria-labelledby': 'chart-title' });
    this.holdingsValue = h('dd', { class: 'market-stats__value' }, '—');
    const stat = (label, value) => h('div', { class: 'market-stats__row' },
      h('dt', { class: 'market-stats__label' }, label),
      value instanceof Node ? value : h('dd', { class: 'market-stats__value' }, value));

    const stats = h('aside', { class: 'market-stats', 'aria-labelledby': 'market-stats-title' },
      h('h2', { id: 'market-stats-title', class: 'section-title' }, 'Market Stats'),
      h('dl', { class: 'market-stats__list' },
        stat('Market Cap', formatCompact(asset.marketCap)),
        stat('24h Trading Vol', formatCompact(asset.volume24h)),
        stat('24h High / Low', `${formatPrice(asset.high24h)} / ${formatPrice(asset.low24h)}`),
        stat('All-Time High', formatPrice(asset.ath)),
        stat('Your Holdings', this.holdingsValue)));

    this.historyList = h('ul', { class: 'history-list' });
    this.historyStatus = h('div');
    const history = h('section', { class: 'transaction-history', 'aria-labelledby': 'history-title' },
      h('div', { class: 'transaction-history__header' },
        h('h2', { id: 'history-title', class: 'section-title' }, `${asset.name} Transaction History`),
        h('button', {
          type: 'button',
          class: 'btn btn--outline btn--small',
          on: { click: (event) => this.openTransactionForm({ assetId: asset.id, opener: event.currentTarget }) },
        }, '+ Add')),
      this.historyList,
      this.historyStatus);

    this.history = new ListView({
      root: this.historyList,
      status: this.historyStatus,
      renderItem: (tx) => this.#renderTransaction(tx),
      emptyMessage: `You have no ${asset.symbol} transactions yet.`,
    });

    this.root.replaceChildren(
      this.#backLink(),
      h('article', { class: 'asset' },
        hero,
        h('p', { class: 'asset__description' }, asset.description),
        h('div', { class: 'asset__layout' }, this.chart, stats),
        history),
    );
    this.#renderChart(tf);
  }

  #renderChart(tf) {
    const { asset } = this;
    const values = asset.history?.[tf] ?? [];
    if (values.length < 2) {
      this.chart.replaceChildren(h('p', {}, 'No chart data.'));
      return;
    }
    const first = values[0];
    const last = values[values.length - 1];
    const trend = trendOf(last - first);
    const change = ((last - first) / first) * 100;

    const buttons = TIMEFRAMES.map((key) => h('button', {
      type: 'button',
      class: ['timeframe-group__btn', key === tf && 'timeframe-group__btn--active'],
      'aria-pressed': String(key === tf),
      on: { click: () => this.onTimeframe(key) },
    }, key === 'ALL' ? 'All' : key));

    this.chart.replaceChildren(
      h('div', { class: 'asset-chart__header' },
        h('h2', { id: 'chart-title', class: 'section-title asset-chart__title' }, 'Price chart'),
        h('p', { class: `asset-chart__change asset-chart__change--${trend}` }, `${formatPercent(change)} · ${TIMEFRAME_NAMES[tf]}`)),
      h('div', { class: 'timeframe-group', role: 'group', 'aria-label': 'Chart timeframe' }, buttons),
      h('figure', { class: 'asset-chart__figure' },
        svg('svg', {
          viewBox: '0 0 500 150',
          width: 500,
          height: 150,
          class: 'asset-chart__svg',
          role: 'img',
          'aria-labelledby': 'chart-caption',
          focusable: 'false',
          preserveAspectRatio: 'none',
        }, svg('polyline', {
          class: `asset-chart__line asset-chart__line--${trend}`,
          points: chartPoints(values, 500, 150, 8),
          fill: 'none',
          'stroke-width': 3,
          'stroke-linejoin': 'round',
          'vector-effect': 'non-scaling-stroke',
        })),
        h('figcaption', { id: 'chart-caption', class: 'visually-hidden' },
          `${asset.name} price over ${TIMEFRAME_NAMES[tf]}, from ${formatPrice(first)} to ${formatPrice(last)}.`)),
    );
  }

  async #loadHistory() {
    const { asset } = this;
    this.history.loading();
    try {
      const { items } = await transactionService.list({ assetId: asset.id, _sort: 'date', _order: 'desc' });
      if (asset !== this.asset) {
        return;
      }
      this.history.render(items);
      const holdings = holdingsOf(items);
      this.holdingsValue.textContent = holdings
        ? `${formatAmount(holdings, asset.symbol)} · ${formatPrice(holdings * asset.price)}`
        : '—';
    } catch (error) {
      this.history.error(error, () => this.#loadHistory());
    }
  }

  #renderTransaction(tx) {
    const { asset } = this;
    const buy = tx.type !== 'sell';
    const sign = buy ? 1 : -1;
    return h('li', { class: 'history-item' },
      h('div', { class: 'history-item__amount' },
        h('p', { class: `history-item__crypto history-item__crypto--${buy ? 'positive' : 'negative'}` },
          `${buy ? '+' : '-'}${formatAmount(tx.amount, asset.symbol)}`),
        h('p', { class: 'history-item__fiat' }, formatSignedUsd(sign * tx.amount * tx.price))),
      h('span', { class: `history-item__icon history-item__icon--${buy ? 'buy' : 'sell'}`, 'aria-hidden': 'true' }, buy ? '↓' : '↑'),
      h('div', { class: 'history-item__details' },
        h('p', { class: 'history-item__type' },
          h('strong', {}, `${buy ? 'Bought' : 'Sold'} ${asset.name}`),
          h('span', { class: 'history-item__meta' }, ` · ${formatPrice(tx.price)} · ${tx.wallet}`)),
        tx.note ? h('p', { class: 'history-item__note' }, tx.note) : null,
        h('time', { class: 'history-item__time', datetime: tx.date }, formatDate(tx.date))),
    );
  }
}
