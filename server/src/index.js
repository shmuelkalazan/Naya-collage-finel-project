import app from './app.js';
import { config } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { logger } from './utils/logger.js';

// A bug outside any request (Express catches the ones inside requests): log it and stop.
// The host restarts the server, which is safer than running on in an unknown state.
function crash(err, kind) {
  logger.fatal({ err }, `${kind} - shutting down`);
  process.exit(1);
}
process.on('uncaughtException', (err) => crash(err, 'Uncaught exception'));
process.on('unhandledRejection', (err) => crash(err, 'Unhandled promise rejection'));

async function start() {
  try {
    await connectDB();
  } catch (err) {
    logger.fatal({ err }, 'Failed to connect to MongoDB');
    process.exit(1);
  }

  const server = app.listen(config.port, () => {
    logger.info({ port: config.port, env: config.nodeEnv }, `Server running on http://localhost:${config.port}`);
  });

  // Close the HTTP server and the DB connection cleanly on Ctrl+C / shutdown.
  const shutdown = async (signal) => {
    logger.info({ signal }, 'Shutting down');
    server.close();
    await disconnectDB();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
