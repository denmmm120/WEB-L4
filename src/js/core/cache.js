export class RequestCache {
  constructor({ ttl = 60_000, storageKey = 'cryptotrack:cache', maxEntries = 60 } = {}) {
    this.ttl = ttl;
    this.storageKey = storageKey;
    this.maxEntries = maxEntries;
    this.entries = new Map(this.#load());
  }

  get(key) {
    const entry = this.entries.get(key);
    if (!entry) {
      return undefined;
    }
    if (Date.now() - entry.time > this.ttl) {
      this.entries.delete(key);
      this.#save();
      return undefined;
    }
    return entry.value;
  }

  set(key, value) {
    this.entries.delete(key);
    this.entries.set(key, { time: Date.now(), value });
    while (this.entries.size > this.maxEntries) {
      this.entries.delete(this.entries.keys().next().value);
    }
    this.#save();
  }

  invalidate(prefix = '') {
    [...this.entries.keys()]
      .filter((key) => key.startsWith(prefix))
      .forEach((key) => this.entries.delete(key));
    this.#save();
  }

  #load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) ?? '[]');
      return Array.isArray(raw) ? raw.filter(([, entry]) => Date.now() - entry.time <= this.ttl) : [];
    } catch {
      return [];
    }
  }

  #save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify([...this.entries]));
    } catch {
      this.persistent = false;
    }
  }
}

export const cache = new RequestCache();
