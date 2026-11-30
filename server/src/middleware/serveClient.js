import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

// The React app after `npm run build` (in the project root): <root>/dist
export const CLIENT_DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../dist');

// In production one server does everything: /api is the API, every other URL is the
// React app. The client then talks to the API on the same origin, so no CORS is needed.
// Returns null when there is no build yet, so the API still works on its own.
// `dir` is only passed by the tests, to serve a small fake build.
export function serveClient(dir = CLIENT_DIST) {
  const indexHtml = path.join(dir, 'index.html');
  if (!fs.existsSync(indexHtml)) return null;

  const router = express.Router();

  // Vite puts a hash in every asset's file name (index-CF25IHVe.js), so a file never
  // changes - browsers may keep it for a year. index.html is never cached, so a new
  // deploy is picked up on the next page load.
  router.use(
    '/assets',
    express.static(path.join(dir, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false })
  );
  router.use(express.static(dir, { index: false }));

  // React Router decides what to show for /admin, /student/grades, ... so every
  // page URL gets index.html. Unknown /api URLs still get the API's JSON 404.
  router.get(/^\/(?!api(\/|$)).*/, (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(indexHtml);
  });

  return router;
}
