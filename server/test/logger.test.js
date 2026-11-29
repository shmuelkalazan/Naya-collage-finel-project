// What the server writes to its log. The app is built with a logger whose lines
// are collected in an array, so the tests can read them.
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { useTestDatabase, createUser, PASSWORD } from './helpers.js';
import { createApp } from '../src/app.js';
import { createLogger } from '../src/utils/logger.js';
import { requestLogger } from '../src/middleware/requestLogger.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { httpError } from '../src/utils/httpError.js';

useTestDatabase();

// A logger that keeps every line (as an object) instead of printing it
function captureLogs() {
  const lines = [];
  const logger = createLogger({ level: 'debug', pretty: false }, { write: (line) => lines.push(JSON.parse(line)) });
  return { lines, logger };
}

// The request line is written when the response finishes - give it a moment
const settle = () => new Promise((resolve) => setImmediate(resolve));

const LEVEL = { info: 30, warn: 40, error: 50 };

let lines;
let app;
beforeEach(() => {
  const captured = captureLogs();
  lines = captured.lines;
  app = createApp({ logger: captured.logger });
});

const requestLines = () => lines.filter((l) => l.res);

async function logIn(user, agent = request.agent(app)) {
  await agent.post('/api/auth/login').send({ email: user.email, password: PASSWORD }).expect(200);
  return agent;
}

describe('request log', () => {
  it('writes one line per request, with an id the client also gets', async () => {
    const res = await request(app).get('/api/auth/me').expect(401);
    await settle();

    const [line] = requestLines();
    assert.equal(requestLines().length, 1);
    assert.equal(line.msg.startsWith('GET /api/auth/me 401'), true);
    assert.deepEqual(line.req, { method: 'GET', url: '/api/auth/me' });
    assert.equal(line.res.statusCode, 401);
    assert.equal(typeof line.responseTime, 'number');
    assert.equal(line.reqId, res.headers['x-request-id']);
  });

  it('reuses a valid incoming X-Request-Id and replaces an invalid one', async () => {
    await request(app).get('/api/auth/me').set('X-Request-Id', 'proxy-123');
    await request(app).get('/api/auth/me').set('X-Request-Id', '<script>alert(1)</script>');
    await settle();

    const [first, second] = requestLines();
    assert.equal(first.reqId, 'proxy-123');
    assert.match(second.reqId, /^[0-9a-f-]{36}$/, 'a fresh id instead of the bad one');
  });

  it('says which user made a logged-in request', async () => {
    const user = await createUser({ role: 'lecturer' });
    const agent = await logIn(user);
    await agent.get('/api/lecturer/classes').expect(200);
    await settle();

    const line = requestLines().find((l) => l.req.url === '/api/lecturer/classes');
    assert.equal(line.userId, String(user._id));
    assert.equal(line.role, 'lecturer');
    assert.equal(line.level, LEVEL.info);
  });

  it('logs 4xx answers as warnings', async () => {
    await request(app).get('/api/admin/users').expect(401);
    await settle();
    assert.equal(requestLines()[0].level, LEVEL.warn);
  });

  it('skips health checks', async () => {
    await request(app).get('/api/health');
    await settle();
    assert.equal(requestLines().length, 0);
  });
});

describe('secrets never reach the log', () => {
  it('no password, cookie or token in any line', async () => {
    const user = await createUser();
    const agent = await logIn(user);
    await agent.get('/api/auth/me').expect(200);
    await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: PASSWORD, newPassword: 'brand-new-password' })
      .expect(200);
    await request(app).post('/api/auth/login').send({ email: user.email, password: 'a-wrong-guess' });
    await settle();

    const everything = JSON.stringify(lines);
    for (const secret of [PASSWORD, 'brand-new-password', 'a-wrong-guess', 'token=', 'cookie']) {
      assert.equal(everything.toLowerCase().includes(secret.toLowerCase()), false, `the log contains "${secret}"`);
    }
  });

  it('a value passed as `password` by mistake is hidden', () => {
    const captured = captureLogs();
    captured.logger.info({ password: 'oops', user: { password: 'oops' } }, 'careless line');
    assert.equal(captured.lines[0].password, '[hidden]');
    assert.equal(captured.lines[0].user.password, '[hidden]');
  });
});

describe('audit events', () => {
  it('a failed login is a warning with the email, so password guessing can be spotted', async () => {
    const user = await createUser();
    await request(app).post('/api/auth/login').send({ email: user.email.toUpperCase(), password: 'wrong-password' });
    await settle();

    const line = lines.find((l) => l.event === 'auth.login_failed');
    assert.equal(line.level, LEVEL.warn);
    assert.equal(line.email, user.email);
    assert.equal(line.reason, 'Invalid email or password');
  });

  it('an admin action says who did it and to whom', async () => {
    const admin = await createUser({ role: 'admin' });
    const student = await createUser();
    const agent = await logIn(admin);
    await agent.patch(`/api/admin/users/${student._id}/deactivate`).expect(200);
    await settle();

    const line = lines.find((l) => l.event === 'user.deactivated');
    assert.equal(line.userId, String(admin._id), 'the admin');
    assert.equal(line.targetUserId, String(student._id), 'the student');
    assert.ok(line.reqId, 'can be matched to its request line');
  });

  it('reaching a rate limit is logged', async () => {
    const send = () => request(app).post('/api/leads').send({ name: 'Spam', email: 'spam@test.dev', message: 'x' });
    for (let i = 0; i < 6; i++) await send();
    await settle();

    const line = lines.find((l) => l.msg === 'Rate limit reached');
    assert.equal(line.limiter, 'contact');
    assert.equal(line.level, LEVEL.warn);
  });
});

describe('server errors', () => {
  // A tiny app with a route that crashes, wired like the real one
  function crashingApp(logger) {
    const crashApp = express();
    crashApp.use(requestLogger(logger));
    crashApp.get('/boom', () => {
      throw new Error('database exploded');
    });
    crashApp.get('/expected', () => {
      throw httpError('Not allowed', 403);
    });
    crashApp.use(errorHandler);
    return crashApp;
  }

  it('a crash is logged as an error with its stack trace', async () => {
    const captured = captureLogs();
    await request(crashingApp(captured.logger)).get('/boom').expect(500);
    await settle();

    const [line] = captured.lines.filter((l) => l.res);
    assert.equal(line.level, LEVEL.error);
    assert.equal(line.err.message, 'database exploded');
    assert.match(line.err.stack, /database exploded/);
  });

  it('an expected error (4xx) has no stack trace in the log', async () => {
    const captured = captureLogs();
    await request(crashingApp(captured.logger)).get('/expected').expect(403);
    await settle();

    const [line] = captured.lines.filter((l) => l.res);
    assert.equal(line.level, LEVEL.warn);
    assert.equal(line.err, undefined);
  });
});
