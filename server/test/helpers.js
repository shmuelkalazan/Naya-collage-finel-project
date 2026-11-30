// Shared setup for the API tests.
//
// Every test file gets its own in-memory MongoDB (mongodb-memory-server), so the tests
// never touch a real database. Before each test the database is emptied and the rate
// limits are reset, so tests can't affect each other.
// Requests go straight to the Express app with supertest - no server is started.
import './env.js'; // must be first: sets NODE_ENV and JWT_SECRET before the app loads
import { before, after, beforeEach } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import app from '../src/app.js';
import { resetRateLimits } from '../src/middleware/rateLimit.js';
import User from '../src/models/User.js';
import Class from '../src/models/Class.js';
import Lesson from '../src/models/Lesson.js';

export const PASSWORD = 'password123';

// Call once at the top of a test file
export function useTestDatabase() {
  let mongod;

  before(async () => {
    // The test files run in parallel, so several databases start at once. On a busy
    // machine (or while antivirus scans mongod) that can take longer than the 10s default.
    mongod = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
    await mongoose.connect(mongod.getUri());
    // Build the unique indexes (e.g. email) before the first test relies on them
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  });

  beforeEach(async () => {
    resetRateLimits();
    const collections = Object.values(mongoose.connection.collections);
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });

  after(async () => {
    await mongoose.disconnect();
    await mongod?.stop();
  });
}

// A request without a login cookie
export function api() {
  return request(app);
}

// --- Test data ---

let counter = 0;

export function createUser({ role = 'student', status = 'active', ...fields } = {}) {
  counter += 1;
  return User.create({
    name: `${role} ${counter}`,
    email: `${role}${counter}@test.dev`,
    password: PASSWORD,
    role,
    status,
    ...fields,
  });
}

export function createClass({ lecturer = null, students = [], ...fields } = {}) {
  counter += 1;
  return Class.create({
    name: `Class ${counter}`,
    lecturer: lecturer?._id ?? null,
    students: students.map((s) => s._id),
    ...fields,
  });
}

export function createLesson(cls, fields = {}) {
  return Lesson.create({
    class: cls._id,
    title: 'Intro',
    type: 'lesson',
    date: '2026-01-10',
    startTime: '09:00',
    endTime: '12:00',
    ...fields,
  });
}

// A supertest agent that is logged in as `user` (it keeps the login cookie)
export async function loginAs(user) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email: user.email, password: PASSWORD }).expect(200);
  return agent;
}

// A lecturer with one class of two students: the usual starting point
export async function classWithLecturer() {
  const lecturer = await createUser({ role: 'lecturer' });
  const students = [await createUser(), await createUser()];
  const cls = await createClass({ lecturer, students });
  return { lecturer, students, cls };
}
