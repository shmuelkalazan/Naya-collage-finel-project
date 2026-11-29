import 'dotenv/config';

// Central place for all environment settings.
// Values come from server/.env (see .env.example).
export const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
};

if (!config.jwtSecret) {
  throw new Error('JWT_SECRET is missing. Add it to server/.env (see .env.example).');
}
