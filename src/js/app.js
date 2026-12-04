const MD_QUERY = '(min-width: 768px)';

function initMenu() {
  const toggle = document.querySelector('.header__menu-toggle');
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

initMenu();
