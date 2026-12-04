export class HashRouter {
  constructor({ routes, fallback }) {
    this.routes = routes.map(({ path, handler }) => ({ ...HashRouter.compile(path), handler }));
    this.fallback = fallback;
    this.current = null;
    this.onHashChange = () => this.resolve();
  }

  static compile(path) {
    const keys = [];
    const pattern = path.replace(/:(\w+)/g, (_, key) => {
      keys.push(key);
      return '([^/]+)';
    });
    return { path, keys, regex: new RegExp(`^${pattern}/?$`) };
  }

  static href(path, query = {}) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, value);
      }
    });
    const qs = params.toString();
    return `#${path}${qs ? `?${qs}` : ''}`;
  }

  static parse(hash = window.location.hash) {
    const [path, qs = ''] = hash.replace(/^#/, '').split('?');
    return { path: path || '/', query: Object.fromEntries(new URLSearchParams(qs)) };
  }

  start() {
    window.addEventListener('hashchange', this.onHashChange);
    this.resolve();
    return this;
  }

  stop() {
    window.removeEventListener('hashchange', this.onHashChange);
  }

  navigate(path, query = {}, { replace = false } = {}) {
    const href = HashRouter.href(path, query);
    if (href === window.location.hash) {
      return;
    }
    if (replace) {
      window.history.replaceState(window.history.state, '', href);
      this.resolve();
    } else {
      window.location.hash = href;
    }
  }

  resolve() {
    const { hash } = window.location;
    if (hash && !hash.startsWith('#/')) {
      return;
    }
    const { path, query } = HashRouter.parse(hash);
    for (const route of this.routes) {
      const match = route.regex.exec(path);
      if (match) {
        const params = Object.fromEntries(route.keys.map((key, i) => [key, decodeURIComponent(match[i + 1])]));
        const previous = this.current;
        this.current = { path, query, params, route: route.path };
        route.handler({ params, query, previous });
        return;
      }
    }
    this.navigate(this.fallback, {}, { replace: true });
  }
}
