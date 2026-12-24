// The site's address, for links in emails. Requests must not decide it: a
// forged Host header would send reset links to someone else's site.
export const getAppUrl = () => {
  if (process.env.APP_URL) return process.env.APP_URL.trim().replace(/\/+$/, '');
  const host =
    process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
  if (host) return `https://${host}`;
  return process.env.NODE_ENV === 'production' ? null : 'http://localhost:5173';
};
