import { qs } from '../core/dom.js';
import { HashRouter } from '../core/router.js';
import { AssetDetailsView } from '../views/AssetDetailsView.js';

export function initDetailsPage({ transactionDialog }) {
  const root = qs('[data-view="item"]');

  const router = new HashRouter({
    fallback: '/item/btc',
    routes: [{
      path: '/item/:id',
      handler: ({ params, query, previous }) => {
        details.show(params.id, { timeframe: query.tf }).then(() => {
          if (previous && previous.params.id !== params.id) {
            details.focus();
          }
        });
      },
    }],
  });

  const details = new AssetDetailsView(root, {
    backHref: () => './assets.html#/list',
    onTimeframe: (tf) => router.navigate(`/item/${details.asset.id}`, { tf: tf === '1D' ? '' : tf }, { replace: true }),
    openTransactionForm: (options) => transactionDialog.open(options),
  });

  router.start();
}
