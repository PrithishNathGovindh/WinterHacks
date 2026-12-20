const crypto = require('crypto');
const jsonwebtoken = require('jsonwebtoken');
const { getPrivateKey } = require('../configs/keys.config');

// Creating a hash from pswd and salt
const createHash = (pswd, salt) => {
  return crypto
    .pbkdf2Sync(pswd, salt, 10000, 64, 'sha512')
    .toString('hex');
};

// Converting plain-text based pswd into a unique hash and salt
const createPassword = pswd => {
  const salt = crypto.randomBytes(32).toString('hex');
  const hash = createHash(pswd, salt);

  return {
    salt,
    hash
  };
};

// Checking plain-text pswd against an existing hash
const checkPassword = (pswd, hash, salt) => {
  if (!pswd || !hash || !salt) return false;
  const derived = createHash(pswd, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(derived, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

// Creating a JWT for authenticated routes
const issueJWT = (user, expiry = '1d') => {
  const { _id } = user;
  const expiresIn = expiry;
  const PRIV_KEY = getPrivateKey();

  const payload = {
    id: _id.toString()
  };

  const signedToken = jsonwebtoken.sign(payload, PRIV_KEY, { expiresIn, algorithm: 'RS256' });

  return {
    token: 'Bearer ' + signedToken,
    expires: expiresIn
  };
};

module.exports = {
  createPassword,
  checkPassword,
  issueJWT
};