// How the production server serves the built React app (see middleware/serveClient.js).
// Uses a small fake build in a temporary folder, so `npm run build` isn't needed.
import './env.js';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import { serveClient } from '../src/middleware/serveClient.js';
import { notFound } from '../src/middleware/notFound.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const INDEX_HTML = '<!doctype html><div id="root"></div>';

let dir;
let app;

before(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'naya-client-'));
  fs.mkdirSync(path.join(dir, 'assets'));
  fs.writeFileSync(path.join(dir, 'index.html'), INDEX_HTML);
  fs.writeFileSync(path.join(dir, 'assets', 'index-abc123.js'), 'console.log("app")');
  fs.writeFileSync(path.join(dir, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');

  // Wired like the real app: the API, then the client, then 404 and errors
  app = express();
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use(serveClient(dir));
  app.use(notFound);
  app.use(errorHandler);
});

after(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('serving the React app in production', () => {
  it('every page URL gets index.html, which is never cached', async () => {
    for (const url of ['/', '/login', '/admin/users', '/student/grades']) {
      const res = await request(app).get(url).expect(200);
      assert.match(res.headers['content-type'], /text\/html/);
      assert.equal(res.headers['cache-control'], 'no-cache');
      assert.equal(res.text, INDEX_HTML);
    }
  });

  it('hashed assets are cached for a year', async () => {
    const res = await request(app).get('/assets/index-abc123.js').expect(200);
    assert.match(res.headers['cache-control'], /max-age=31536000/);
    assert.match(res.headers['cache-control'], /immutable/);
  });

  it('other files of the build are served too', async () => {
    await request(app).get('/favicon.svg').expect(200);
  });

  it('a missing asset is a 404 that does not show where the files are on the server', async () => {
    const res = await request(app).get('/assets/index-old999.js').expect(404);
    assert.deepEqual(res.body, { error: 'Not found' });
    assert.ok(!res.text.includes(dir));
  });

  it('the API still works, and an unknown API URL gets the JSON 404, not index.html', async () => {
    await request(app).get('/api/health').expect(200, { status: 'ok' });
    for (const url of ['/api', '/api/nope']) {
      const res = await request(app).get(url).expect(404);
      assert.deepEqual(res.body, { error: `Not found: GET ${url}` });
    }
  });

  it('without a build there is nothing to serve, so the server runs the API only', () => {
    const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'naya-empty-'));
    try {
      assert.equal(serveClient(empty), null);
    } finally {
      fs.rmSync(empty, { recursive: true, force: true });
    }
  });
});
