// The counters are reset before each test (helpers.js), so each test starts from zero.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { useTestDatabase, api, createUser, PASSWORD } from './helpers.js';

useTestDatabase();

const failLogin = (email) => api().post('/api/auth/login').send({ email, password: 'wrong-password' });

describe('rate limits', () => {
  it('blocks login after 10 failed attempts, and correct logins do not count', async () => {
    const user = await createUser();

    for (let i = 0; i < 9; i++) await failLogin(user.email).expect(401);
    // Successful logins are not counted, so they never lock a real user out
    for (let i = 0; i < 5; i++) {
      await api().post('/api/auth/login').send({ email: user.email, password: PASSWORD }).expect(200);
    }
    await failLogin(user.email).expect(401); // the 10th failure is still answered

    const blocked = await failLogin(user.email).expect(429);
    assert.match(blocked.body.error, /Too many failed login attempts/);
    assert.ok(blocked.headers.ratelimit, 'tells the client when it can try again');

    // Once blocked, even the right password has to wait
    await api().post('/api/auth/login').send({ email: user.email, password: PASSWORD }).expect(429);
  });

  it('blocks the contact form after 5 messages', async () => {
    const send = () =>
      api().post('/api/leads').send({ name: 'Spammer', email: 'spam@test.dev', message: 'Buy now' });

    for (let i = 0; i < 5; i++) await send().expect(201);
    const blocked = await send().expect(429);
    assert.match(blocked.body.error, /Too many messages/);
  });
});
