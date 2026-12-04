import { http } from '../api/http.js';
import { endpoints } from '../api/endpoints.js';
import { cache as defaultCache } from '../core/cache.js';

export class ItemService {
  constructor(resource, { client = http, cache = defaultCache } = {}) {
    this.resource = resource;
    this.client = client;
    this.cache = cache;
    this.lastFromCache = false;
  }

  static key(path, params = {}) {
    const query = new URLSearchParams();
    Object.keys(params).sort().forEach((name) => {
      [].concat(params[name]).forEach((value) => query.append(name, value));
    });
    const qs = query.toString();
    return qs ? `${path}?${qs}` : path;
  }

  async #cachedGet(path, params, { force = false } = {}) {
    const key = ItemService.key(path, params);
    const hit = force ? undefined : this.cache.get(key);
    if (hit !== undefined) {
      this.lastFromCache = true;
      return hit;
    }
    const response = await this.client.get(path, { params });
    const value = {
      data: response.data,
      total: Number(response.headers['x-total-count'] ?? (Array.isArray(response.data) ? response.data.length : 1)),
    };
    this.cache.set(key, value);
    this.lastFromCache = false;
    return value;
  }

  async list(params = {}, options) {
    const { data, total } = await this.#cachedGet(this.resource, params, options);
    return { items: data, total };
  }

  async get(id, options) {
    const { data } = await this.#cachedGet(`${this.resource}/${encodeURIComponent(id)}`, {}, options);
    return data;
  }

  async create(item) {
    const { data } = await this.client.post(this.resource, item);
    this.invalidate();
    return data;
  }

  async update(id, patch) {
    const { data } = await this.client.patch(`${this.resource}/${encodeURIComponent(id)}`, patch);
    this.invalidate();
    return data;
  }

  async remove(id) {
    await this.client.delete(`${this.resource}/${encodeURIComponent(id)}`);
    this.invalidate();
  }

  invalidate() {
    this.cache.invalidate(this.resource);
  }
}

export const assetService = new ItemService(endpoints.assets);
export const transactionService = new ItemService(endpoints.transactions);
export const watchlistService = new ItemService(endpoints.watchlist);
