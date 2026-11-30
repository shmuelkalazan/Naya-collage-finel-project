import mongoose from 'mongoose';
import { config } from './env.js';
import { logger } from '../utils/logger.js';

// Connect to MongoDB once at startup. Mongoose keeps the connection open
// and reuses it for every model, so you never need to connect again.
export async function connectDB() {
  if (!config.mongoUri) {
    throw new Error('MONGO_URI is missing. Add it to server/.env (see .env.example).');
  }

  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));
  mongoose.connection.on('error', (err) => logger.error({ err }, 'MongoDB error'));

  await mongoose.connect(config.mongoUri);
  // Only the host and database name - the connection string holds the password
  logger.info({ host: mongoose.connection.host, db: mongoose.connection.name }, 'MongoDB connected');
}

export async function disconnectDB() {
  await mongoose.connection.close();
}
