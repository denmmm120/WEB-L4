import axios from 'axios';

export const API_URL = import.meta.env?.VITE_API_URL ?? 'http://localhost:5174';

export class ApiError extends Error {
  constructor(message, { status = 0, cause } = {}) {
    super(message, { cause });
    this.name = 'ApiError';
    this.status = status;
  }

  get isNotFound() {
    return this.status === 404;
  }
}

function toApiError(error) {
  if (axios.isCancel(error)) {
    return new ApiError('Request was cancelled.', { cause: error });
  }
  const status = error.response?.status ?? 0;
  if (status === 0) {
    const timeout = error.code === 'ECONNABORTED';
    return new ApiError(
      timeout
        ? 'The server took too long to respond. Please try again.'
        : `Can't reach the API at ${API_URL}. Make sure json-server is running (npm run api).`,
      { cause: error },
    );
  }
  if (status === 404) {
    return new ApiError('The requested item was not found.', { status, cause: error });
  }
  if (status >= 500) {
    return new ApiError('The server ran into a problem. Please try again later.', { status, cause: error });
  }
  return new ApiError(`Request failed with status ${status}.`, { status, cause: error });
}

export const http = axios.create({
  baseURL: API_URL,
  timeout: 8000,
  headers: { Accept: 'application/json' },
  paramsSerializer: { indexes: null },
});

http.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(toApiError(error)),
);
