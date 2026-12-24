import crypto from 'node:crypto';

export const createToken = () => crypto.randomBytes(32).toString('base64url');

export const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
