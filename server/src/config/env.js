import 'dotenv/config';

const NODE_ENVS = ['development', 'production', 'test'];

// Central place for all environment settings.
// Values come from server/.env (see .env.example).
export const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Number of reverse proxies in front of the server (0 = none, e.g. locally)
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
};

// NODE_ENV has no default on purpose: forgetting it on a real server must not
// silently turn on development mode (non-secure cookies, stack traces in errors).
if (!NODE_ENVS.includes(config.nodeEnv)) {
  throw new Error(
    `NODE_ENV must be one of ${NODE_ENVS.join(', ')}. Add it to server/.env (see .env.example).`
  );
}

if (!config.jwtSecret) {
  throw new Error('JWT_SECRET is missing. Add it to server/.env (see .env.example).');
}
