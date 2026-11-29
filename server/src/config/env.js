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
  // trace | debug | info | warn | error | fatal | silent
  logLevel: process.env.LOG_LEVEL,
};

// NODE_ENV has no default on purpose: forgetting it on a real server must not
// silently turn on development mode (non-secure cookies, stack traces in errors).
if (!NODE_ENVS.includes(config.nodeEnv)) {
  throw new Error(
    `NODE_ENV must be one of ${NODE_ENVS.join(', ')}. Add it to server/.env (see .env.example).`
  );
}

// Default log level: everything while developing, the important lines on a real server,
// nothing during the tests (so their output stays readable)
config.logLevel ??= { development: 'debug', production: 'info', test: 'silent' }[config.nodeEnv];

if (!config.jwtSecret) {
  throw new Error('JWT_SECRET is missing. Add it to server/.env (see .env.example).');
}

// Anyone who knows the secret can forge a login token for any user (even an admin),
// so a real server must not run with the example value or a short, guessable one.
if (
  config.nodeEnv === 'production' &&
  (config.jwtSecret.length < 32 || config.jwtSecret.startsWith('change-me'))
) {
  throw new Error(
    'JWT_SECRET is too weak for production. Use a random value of at least 32 characters (see .env.example).'
  );
}
