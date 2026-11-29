import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { useTestDatabase, api, createUser, loginAs, PASSWORD } from './helpers.js';
import User from '../src/models/User.js';

useTestDatabase();

describe('POST /api/auth/register', () => {
  it('creates a pending student and ignores role/status sent by the client', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Eve', email: 'Eve@Test.dev', password: PASSWORD, role: 'admin', status: 'active' })
      .expect(201);

    assert.match(res.body.message, /approves/);
    assert.equal(res.headers['set-cookie'], undefined, 'registering must not log in');

    const user = await User.findOne({ email: 'eve@test.dev' });
    assert.equal(user.role, 'student');
    assert.equal(user.status, 'pending');
  });

  it('stores a bcrypt hash, never the plain password', async () => {
    await api().post('/api/auth/register').send({ name: 'Eve', email: 'eve@test.dev', password: PASSWORD });
    const user = await User.findOne({ email: 'eve@test.dev' }).select('+password');
    assert.notEqual(user.password, PASSWORD);
    assert.match(user.password, /^\$2[aby]\$/);
  });

  it('rejects a password shorter than 8 characters', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Eve', email: 'eve@test.dev', password: '1234567' })
      .expect(400);
    assert.equal(res.body.error, 'Password must be at least 8 characters');
  });

  it('rejects an email that is already registered', async () => {
    const existing = await createUser();
    await api()
      .post('/api/auth/register')
      .send({ name: 'Eve', email: existing.email, password: PASSWORD })
      .expect(409);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in an active user with an httpOnly cookie and no password in the response', async () => {
    const user = await createUser();
    const res = await api()
      .post('/api/auth/login')
      .send({ email: user.email.toUpperCase(), password: PASSWORD })
      .expect(200);

    assert.equal(res.body.user.email, user.email);
    assert.equal(res.body.user.password, undefined);

    const cookie = res.headers['set-cookie'][0];
    assert.match(cookie, /^token=/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const user = await createUser();
    const wrongPassword = await api()
      .post('/api/auth/login')
      .send({ email: user.email, password: 'not-the-password' })
      .expect(401);
    const unknownEmail = await api()
      .post('/api/auth/login')
      .send({ email: 'nobody@test.dev', password: PASSWORD })
      .expect(401);
    assert.equal(wrongPassword.body.error, unknownEmail.body.error);
  });

  it('blocks a pending user', async () => {
    const user = await createUser({ status: 'pending' });
    const res = await api().post('/api/auth/login').send({ email: user.email, password: PASSWORD }).expect(403);
    assert.match(res.body.error, /waiting for admin approval/);
  });

  it('blocks a deactivated user', async () => {
    const user = await createUser({ status: 'inactive' });
    const res = await api().post('/api/auth/login').send({ email: user.email, password: PASSWORD }).expect(403);
    assert.match(res.body.error, /deactivated/);
  });

  it('answers 400 (not 500) when email or password are not strings', async () => {
    const user = await createUser();
    await api().post('/api/auth/login').send({ email: user.email, password: 12345678 }).expect(400);
    await api().post('/api/auth/login').send({ email: { $ne: null }, password: PASSWORD }).expect(400);
    await api().post('/api/auth/login').send({}).expect(400);
  });
});

describe('session cookie', () => {
  it('GET /me returns the logged-in user', async () => {
    const user = await createUser({ role: 'lecturer' });
    const agent = await loginAs(user);
    const res = await agent.get('/api/auth/me').expect(200);
    assert.equal(res.body.user._id, String(user._id));
    assert.equal(res.body.user.role, 'lecturer');
  });

  it('GET /me without a cookie is 401', async () => {
    await api().get('/api/auth/me').expect(401);
  });

  it('a forged or tampered token is 401', async () => {
    await api().get('/api/auth/me').set('Cookie', 'token=not-a-real-token').expect(401);
  });

  it('logout clears the cookie', async () => {
    const agent = await loginAs(await createUser());
    await agent.post('/api/auth/logout').expect(200);
    await agent.get('/api/auth/me').expect(401);
  });

  it('a user deactivated during their session is locked out on the next request', async () => {
    const user = await createUser();
    const agent = await loginAs(user);
    await agent.get('/api/auth/me').expect(200);

    await User.updateOne({ _id: user._id }, { status: 'inactive' });
    const res = await agent.get('/api/auth/me').expect(403);
    assert.match(res.body.error, /deactivated/);
  });

  it('a role change takes effect right away (the role is read from the database)', async () => {
    const user = await createUser({ role: 'lecturer' });
    const agent = await loginAs(user);
    await agent.get('/api/lecturer/classes').expect(200);

    await User.updateOne({ _id: user._id }, { role: 'student' });
    await agent.get('/api/lecturer/classes').expect(403);
  });
});
