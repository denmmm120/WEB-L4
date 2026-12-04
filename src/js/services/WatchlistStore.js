import { watchlistService } from './ItemService.js';

export class WatchlistStore {
  constructor(service = watchlistService) {
    this.service = service;
    this.entries = new Map();
    this.pending = new Set();
    this.listeners = new Set();
    this.loaded = null;
  }

  load({ force = false } = {}) {
    if (!this.loaded || force) {
      this.loaded = this.service.list({}, { force }).then(({ items }) => {
        this.entries = new Map(items.map((entry) => [entry.assetId, entry]));
        this.#notify();
        return this.ids();
      }).catch((error) => {
        this.loaded = null;
        throw error;
      });
    }
    return this.loaded;
  }

  ids() {
    return [...this.entries.keys()];
  }

  has(assetId) {
    return this.entries.has(assetId);
  }

  isPending(assetId) {
    return this.pending.has(assetId);
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async toggle(assetId) {
    if (this.pending.has(assetId)) {
      return this.has(assetId);
    }
    const previous = this.entries.get(assetId);
    this.pending.add(assetId);

    if (previous) {
      this.entries.delete(assetId);
    } else {
      this.entries.set(assetId, { id: null, assetId });
    }
    this.#notify(assetId);

    try {
      if (previous) {
        await this.service.remove(previous.id);
      } else {
        const created = await this.service.create({ assetId, addedAt: new Date().toISOString() });
        this.entries.set(assetId, created);
      }
      return !previous;
    } catch (error) {
      if (previous) {
        this.entries.set(assetId, previous);
      } else {
        this.entries.delete(assetId);
      }
      throw error;
    } finally {
      this.pending.delete(assetId);
      this.#notify(assetId);
    }
  }

  #notify(assetId) {
    this.listeners.forEach((listener) => listener(assetId));
  }
}

export const watchlist = new WatchlistStore();
