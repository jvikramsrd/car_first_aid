// Always the same origin, which the session cookie relies on: Vite (dev), nginx
// (Docker) and Vercel all route /api to the backend.
export const API_URL = '/api';

export const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || fallback;
