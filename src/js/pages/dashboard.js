import { h, qs } from '../core/dom.js';
import { formatAmount, formatDate, formatPercent, formatPrice, formatSignedUsd, trendOf } from '../core/format.js';
import { assetService, transactionService } from '../services/ItemService.js';
import { watchlist } from '../services/WatchlistStore.js';
import { coinLogo, sparkline } from '../components/coin.js';
import { ListView } from '../views/ListView.js';
import { StatusView } from '../views/StatusView.js';

const assetHref = (id) => `./assets.html#/item/${encodeURIComponent(id)}`;

async function assetsById(ids) {
  if (!ids.length) {
    return new Map();
  }
  const { items } = await assetService.list({ id: [...new Set(ids)].sort() });
  return new Map(items.map((asset) => [asset.id, asset]));
}

function cryptoCard(asset) {
  const trend = trendOf(asset.change24h);
  return h('article', { class: 'crypto-card' },
    h('header', { class: 'crypto-card__header' },
      coinLogo(asset, { size: 32, cls: 'crypto-card__logo' }),
      h('div', { class: 'crypto-card__meta' },
        h('h3', { class: 'crypto-card__title' }, h('a', { href: assetHref(asset.id), class: 'crypto-card__link' }, asset.name)),
        h('p', { class: 'crypto-card__ticker' }, asset.symbol))),
    sparkline(asset.history['1D'], trend, 'crypto-card__sparkline'),
    h('div', { class: 'crypto-card__body' },
      h('p', { class: 'crypto-card__price' }, h('data', { value: asset.price }, formatPrice(asset.price))),
      h('p', { class: `crypto-card__change crypto-card__change--${trend}` },
        h('span', { class: 'visually-hidden' }, '24h change: '), formatPercent(asset.change24h))));
}

function activityItem(tx, asset) {
  const buy = tx.type !== 'sell';
  const name = asset?.name ?? tx.assetId.toUpperCase();
  return h('li', { class: 'activity-item' },
    h('span', { class: `activity-item__icon activity-item__icon--${buy ? 'buy' : 'sell'}`, 'aria-hidden': 'true' }, buy ? '↓' : '↑'),
    h('div', { class: 'activity-item__details' },
      h('p', { class: 'activity-item__title' },
        h('strong', {}, `${buy ? 'Bought' : 'Sold'} `, h('a', { href: assetHref(tx.assetId), class: 'activity-item__link' }, name))),
      h('time', { class: 'activity-item__time', datetime: tx.date }, formatDate(tx.date))),
    h('div', { class: 'activity-item__values' },
      h('p', { class: `activity-item__crypto activity-item__crypto--${buy ? 'positive' : 'negative'}` },
        `${buy ? '+' : '-'}${formatAmount(tx.amount, asset?.symbol)}`),
      h('p', { class: 'activity-item__fiat' }, formatSignedUsd((buy ? 1 : -1) * tx.amount * tx.price))));
}

function portfolio(transactions, assets) {
  const holdings = new Map();
  transactions.forEach((tx) => {
    holdings.set(tx.assetId, (holdings.get(tx.assetId) ?? 0) + (tx.type === 'sell' ? -tx.amount : tx.amount));
  });
  let total = 0;
  let previous = 0;
  holdings.forEach((amount, id) => {
    const asset = assets.get(id);
    if (asset && amount > 0) {
      total += amount * asset.price;
      previous += (amount * asset.price) / (1 + asset.change24h / 100);
    }
  });
  return { total, change: total - previous, percent: previous ? ((total - previous) / previous) * 100 : 0 };
}

export function initDashboardPage() {
  const summary = qs('.portfolio-summary');
  const amount = qs('[data-portfolio-total]');
  const change = qs('[data-portfolio-change]');
  const summaryStatus = new StatusView(qs('[data-portfolio-status]'));

  const cards = new ListView({
    root: qs('[data-watchlist-grid]'),
    status: qs('[data-watchlist-status]'),
    renderItem: ({ asset }) => cryptoCard(asset),
    renderSkeleton: () => h('div', { class: 'crypto-card crypto-card--skeleton', 'aria-hidden': 'true' },
      h('span', { class: 'skeleton' }), h('span', { class: 'skeleton' })),
    emptyMessage: 'Your watchlist is empty. Star coins on the Assets page to follow them here.',
  });

  const activity = new ListView({
    root: qs('[data-activity-list]'),
    status: qs('[data-activity-status]'),
    renderItem: ({ tx, asset }) => activityItem(tx, asset),
    emptyMessage: 'No transactions yet.',
  });

  async function loadWatchlist({ force = false } = {}) {
    cards.loading(3);
    try {
      const ids = await watchlist.load({ force });
      const assets = await assetsById(ids);
      cards.render(ids.filter((id) => assets.has(id)).map((id) => ({ asset: assets.get(id) })));
    } catch (error) {
      cards.error(error, () => loadWatchlist({ force: true }));
    }
  }

  async function loadPortfolio() {
    activity.loading(3);
    summary.setAttribute('aria-busy', 'true');
    summaryStatus.loading('Calculating your balance…');
    try {
      const { items: transactions } = await transactionService.list({ _sort: 'date', _order: 'desc' });
      const assets = await assetsById(transactions.map((tx) => tx.assetId));

      const { total, change: diff, percent } = portfolio(transactions, assets);
      amount.value = total.toFixed(2);
      amount.textContent = formatPrice(total);
      change.className = `portfolio-summary__change portfolio-summary__change--${trendOf(diff)}`;
      change.firstChild.textContent = `${formatSignedUsd(diff)} (${formatPercent(percent)}) `;
      summaryStatus.clear();

      activity.render(transactions.slice(0, 5).map((tx) => ({ tx, asset: assets.get(tx.assetId) })));
    } catch (error) {
      amount.textContent = '—';
      summaryStatus.error(error, loadPortfolio);
      activity.error(error, loadPortfolio);
    } finally {
      summary.removeAttribute('aria-busy');
    }
  }

  document.addEventListener('transactions:changed', loadPortfolio);
  loadWatchlist();
  loadPortfolio();
}
