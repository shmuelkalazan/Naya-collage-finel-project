import mongoose from 'mongoose';
import { config } from './env.js';

// Connect to MongoDB once at startup. Mongoose keeps the connection open
// and reuses it for every model, so you never need to connect again.
export async function connectDB() {
  if (!config.mongoUri) {
    throw new Error('MONGO_URI is missing. Add it to server/.env (see .env.example).');
  }

  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
  mongoose.connection.on('error', (err) => console.error('MongoDB error:', err.message));

  await mongoose.connect(config.mongoUri);
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

export async function disconnectDB() {
  await mongoose.connection.close();
}
