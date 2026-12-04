import { h, svg, qsa } from '../core/dom.js';
import { watchlist } from '../services/WatchlistStore.js';
import { Toast } from './Toast.js';

const LOGO_SIZES = [32, 64, 128];

export function coinLogo(asset, { size = 32, cls = '', alt = '' } = {}) {
  if (asset.logo) {
    const x2 = LOGO_SIZES.find((s) => s >= size * 2) ?? 128;
    const src = (ext, s) => `./images/${asset.logo}-${s}.${ext}`;
    return h('picture', { class: cls },
      h('source', { type: 'image/webp', srcset: `${src('webp', size)} 1x, ${src('webp', x2)} 2x` }),
      h('img', {
        src: src('png', size),
        srcset: `${src('png', size)} 1x, ${src('png', x2)} 2x`,
        width: size,
        height: size,
        alt,
        loading: 'lazy',
        decoding: 'async',
      }));
  }
  const hue = [...asset.id].reduce((sum, ch) => sum + ch.charCodeAt(0) * 37, 0) % 360;
  return h('span', {
    class: [cls, 'coin-fallback'],
    style: { '--coin-hue': hue },
    role: alt ? 'img' : undefined,
    'aria-label': alt || undefined,
    'aria-hidden': alt ? undefined : 'true',
  }, asset.symbol.slice(0, 3));
}

export function chartPoints(values, width, height, padding = 2) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = width / Math.max(1, values.length - 1);
  return values
    .map((v, i) => `${(i * step).toFixed(1)},${(padding + (1 - (v - min) / span) * (height - padding * 2)).toFixed(1)}`)
    .join(' ');
}

export function sparkline(values, trend, cls) {
  return svg('svg', {
    class: [cls, `${cls}--${trend}`],
    viewBox: '0 0 70 24',
    width: 70,
    height: 24,
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
    focusable: 'false',
  }, svg('polyline', {
    class: `${cls}-line`,
    points: chartPoints(values, 70, 24),
    fill: 'none',
    'stroke-width': 2,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  }));
}

function syncWatchButton(button) {
  const { assetId } = button.dataset;
  button.setAttribute('aria-pressed', String(watchlist.has(assetId)));
  button.classList.toggle('watch-toggle--pending', watchlist.isPending(assetId));
}

export function watchButton(asset, { variant = 'icon', cls = '' } = {}) {
  const button = h('button', {
    type: 'button',
    class: ['watch-toggle', `watch-toggle--${variant}`, cls],
    dataset: { assetId: asset.id },
    'aria-label': variant === 'icon' ? `Watch ${asset.name}` : undefined,
    on: {
      click: async () => {
        try {
          const added = await watchlist.toggle(asset.id);
          Toast.success(`${asset.name} ${added ? 'added to' : 'removed from'} your watchlist.`);
        } catch (error) {
          Toast.error(`Couldn't update the watchlist: ${error.message} The change was undone.`);
        }
      },
    },
  },
  h('span', { class: 'watch-toggle__icon', 'aria-hidden': 'true' }),
  variant === 'text' ? h('span', { class: 'watch-toggle__text' }, 'Watchlist') : null);
  syncWatchButton(button);
  return button;
}

watchlist.subscribe((assetId) => {
  const selector = assetId ? `.watch-toggle[data-asset-id="${CSS.escape(assetId)}"]` : '.watch-toggle';
  qsa(selector).forEach(syncWatchButton);
});
