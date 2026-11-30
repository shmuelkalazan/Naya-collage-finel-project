import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config/env.js';
import routes from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { serveClient, CLIENT_DIST } from './middleware/serveClient.js';
import { requestLogger } from './middleware/requestLogger.js';
import { rejectOperators } from './middleware/rejectOperators.js';
import { logger as appLogger } from './utils/logger.js';

// Builds the Express app. `logger` is only passed by the tests, to read what gets logged.
export function createApp({ logger = appLogger } = {}) {
  const app = express();

  // Behind a reverse proxy (most hosting services), trust it so req.ip is the real
  // client IP - the rate limits depend on it. Set TRUST_PROXY=1 in server/.env there.
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);

  // --- Global middleware ---
  // First, so every request is logged (and has req.log), even one that fails right away
  app.use(requestLogger(logger));
  // Security headers (no sniffing, no framing, a strict Content-Security-Policy, ...).
  // "upgrade-insecure-requests" is turned off: every asset URL is relative, so on HTTPS it
  // changes nothing, and on http://localhost it would make the browser ask for https:// assets.
  app.use(
    helmet({
      contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
    })
  );
  // credentials: true lets the browser send/receive the login cookie
  app.use(cors({ origin: config.clientUrl, credentials: true }));
  // The client only ever sends JSON, so no other body formats are accepted
  app.use(express.json());
  app.use(rejectOperators); // no { "$ne": ... } tricks inside the JSON
  app.use(cookieParser()); // fills req.cookies

  // --- Routes ---
  app.use('/api', routes);

  // --- The React app (production only; in development Vite serves it on port 3000) ---
  if (config.nodeEnv === 'production') {
    const client = serveClient();
    if (client) app.use(client);
    else logger.warn({ dir: CLIENT_DIST }, 'No client build - serving the API only. Run "npm run build" first.');
  }

  // --- 404 + error handling (must be last) ---
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp();
