import { qs, qsa } from './core/dom.js';
import { TransactionDialog } from './views/TransactionDialog.js';
import { initDashboardPage } from './pages/dashboard.js';
import { initAssetsPage } from './pages/assets.js';
import { initDetailsPage } from './pages/details.js';
import { initProfilePage } from './pages/profile.js';

const MD_QUERY = '(min-width: 768px)';

function initMenu() {
  const toggle = qs('.header__menu-toggle');
  const nav = document.getElementById('main-nav');
  if (!toggle || !nav) {
    return;
  }

  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('nav--open', open);
  };

  toggle.addEventListener('click', () => {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('nav--open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  window.matchMedia(MD_QUERY).addEventListener('change', (event) => {
    if (event.matches) {
      setOpen(false);
    }
  });
}

function initSkipLink() {
  const link = qs('.skip-link');
  const main = qs('#main-content');
  link?.addEventListener('click', (event) => {
    event.preventDefault();
    main.focus();
  });
}

const PAGES = {
  'page--dashboard': initDashboardPage,
  'page--assets': initAssetsPage,
  'page--details': initDetailsPage,
  'page--profile': initProfilePage,
};

function init() {
  initMenu();
  initSkipLink();

  const dialogElement = qs('#transaction-dialog');
  const transactionDialog = dialogElement ? new TransactionDialog(dialogElement) : null;
  qsa('[data-open-transaction]').forEach((button) => {
    button.addEventListener('click', () => transactionDialog?.open({ opener: button }));
  });

  const page = Object.keys(PAGES).find((name) => document.body.classList.contains(name));
  PAGES[page]?.({ transactionDialog });
}

init();
