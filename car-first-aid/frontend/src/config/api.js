// Same origin by default: Vite (dev), nginx (Docker) and Vercel all route /api
// to the backend. Set VITE_API_URL at build time if the API lives elsewhere.
export const API_URL = import.meta.env.VITE_API_URL || '/api';

export const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || fallback;
