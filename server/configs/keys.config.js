const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const SERVER_ROOT = path.resolve(__dirname, '..');

function normalizeKey(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw.replace(/\\n/g, '\n').trim();
}

let cachedPublicKey = null;
let cachedPrivateKey = null;

function getPublicKey() {
  if (cachedPublicKey) return cachedPublicKey;
  const envKey = normalizeKey(process.env.PUBLIC_KEY);
  if (envKey) {
    try {
      crypto.createPublicKey(envKey);
      cachedPublicKey = envKey;
      return cachedPublicKey;
    } catch (_) {
      console.warn('[auth] PUBLIC_KEY in .env is not a valid PEM key; falling back to server/public.pem');
    }
  }
  const pemPath = path.join(SERVER_ROOT, 'public.pem');
  if (fs.existsSync(pemPath)) {
    const fileKey = fs.readFileSync(pemPath, 'utf8');
    crypto.createPublicKey(fileKey);
    cachedPublicKey = fileKey;
    return cachedPublicKey;
  }
  throw new Error('No valid RSA public key found (checked PUBLIC_KEY env and server/public.pem).');
}

function getPrivateKey() {
  if (cachedPrivateKey) return cachedPrivateKey;
  const envKey = normalizeKey(process.env.PRIVATE_KEY);
  if (envKey) {
    try {
      crypto.createPrivateKey(envKey);
      cachedPrivateKey = envKey;
      return cachedPrivateKey;
    } catch (_) {
      console.warn('[auth] PRIVATE_KEY in .env is not a valid PEM key; falling back to server/private.pem');
    }
  }
  const pemPath = path.join(SERVER_ROOT, 'private.pem');
  if (fs.existsSync(pemPath)) {
    const fileKey = fs.readFileSync(pemPath, 'utf8');
    crypto.createPrivateKey(fileKey);
    cachedPrivateKey = fileKey;
    return cachedPrivateKey;
  }
  throw new Error('No valid RSA private key found (checked PRIVATE_KEY env and server/private.pem).');
}

module.exports = {
  getPublicKey,
  getPrivateKey,
};
