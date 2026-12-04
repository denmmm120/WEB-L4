import { qs } from '../core/dom.js';
import { HashRouter } from '../core/router.js';
import { AssetsListView } from '../views/AssetsListView.js';
import { AssetDetailsView } from '../views/AssetDetailsView.js';

const LIST_TITLE = 'CryptoTrack — Assets';

export function initAssetsPage({ transactionDialog }) {
  const listRoot = qs('[data-view="list"]');
  const itemRoot = qs('[data-view="item"]');
  let lastListQuery = {};

  const router = new HashRouter({
    fallback: '/list',
    routes: [
      {
        path: '/list',
        handler: ({ query, previous }) => {
          lastListQuery = query;
          const fromItem = previous?.route === '/item/:id';
          showView('list');
          document.title = LIST_TITLE;
          list.show(query);
          if (fromItem) {
            list.title.focus();
          }
        },
      },
      {
        path: '/item/:id',
        handler: async ({ params, query, previous }) => {
          const sameItem = previous?.route === '/item/:id' && previous.params.id === params.id;
          showView('item');
          await details.show(params.id, { timeframe: query.tf });
          if (!sameItem) {
            window.scrollTo({ top: 0 });
            details.focus();
          }
        },
      },
    ],
  });

  const list = new AssetsListView(listRoot, {
    navigate: (query, options) => router.navigate('/list', query, options),
    itemHref: (asset) => HashRouter.href(`/item/${asset.id}`),
  });

  const details = new AssetDetailsView(itemRoot, {
    backHref: () => HashRouter.href('/list', lastListQuery),
    onTimeframe: (tf) => router.navigate(`/item/${details.asset.id}`, { tf: tf === '1D' ? '' : tf }, { replace: true }),
    openTransactionForm: (options) => transactionDialog.open(options),
  });

  function showView(name) {
    listRoot.hidden = name !== 'list';
    itemRoot.hidden = name !== 'item';
  }

  router.start();
}
