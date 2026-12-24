import { waitUntil } from '@vercel/functions';
import Logger from './logger.js';

// Runs work after the response. Vercel suspends an instance once it has
// responded unless told to wait; elsewhere waitUntil does nothing.
export const runInBackground = (label, work) => {
  waitUntil(work().catch((error) => Logger.error(`${label} failed: ${error.message}`)));
};
