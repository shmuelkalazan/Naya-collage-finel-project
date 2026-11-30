import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  useTestDatabase,
  api,
  createUser,
  createClass,
  createLesson,
  loginAs,
  PASSWORD,
} from './helpers.js';
import User from '../src/models/User.js';
import Class from '../src/models/Class.js';
import Grade from '../src/models/Grade.js';
import Attendance from '../src/models/Attendance.js';
import Lead from '../src/models/Lead.js';

useTestDatabase();

let admin;
beforeEach(async () => {
  admin = await loginAs(await createUser({ role: 'admin' }));
});

describe('registrations', () => {
  it('approving sets the role the admin chose', async () => {
    const pending = await createUser({ status: 'pending' });
    const res = await admin
      .patch(`/api/admin/users/${pending._id}/approve`)
      .send({ role: 'lecturer' })
      .expect(200);
    assert.equal(res.body.user.role, 'lecturer');
    assert.equal(res.body.user.status, 'active');
  });

  it('approving needs a valid role, and only works once', async () => {
    const pending = await createUser({ status: 'pending' });
    await admin.patch(`/api/admin/users/${pending._id}/approve`).send({}).expect(400);
    await admin.patch(`/api/admin/users/${pending._id}/approve`).send({ role: 'admin' }).expect(400);
    await admin.patch(`/api/admin/users/${pending._id}/approve`).send({ role: 'student' }).expect(200);
    await admin.patch(`/api/admin/users/${pending._id}/approve`).send({ role: 'student' }).expect(400);
  });

  it('rejecting deletes a pending registration', async () => {
    const pending = await createUser({ status: 'pending' });
    await admin.delete(`/api/admin/users/${pending._id}`).expect(200);
    assert.equal(await User.exists({ _id: pending._id }), null);
  });
});

describe('users', () => {
  it('a user created by the admin can log in right away', async () => {
    await admin
      .post('/api/admin/users')
      .send({ name: 'New Student', email: 'new@test.dev', password: PASSWORD, role: 'student' })
      .expect(201);
    await api().post('/api/auth/login').send({ email: 'new@test.dev', password: PASSWORD }).expect(200);
  });

  it('changing the password works, and an empty one keeps the old password', async () => {
    const user = await createUser();
    await admin.patch(`/api/admin/users/${user._id}`).send({ name: 'Renamed', password: '' }).expect(200);
    await api().post('/api/auth/login').send({ email: user.email, password: PASSWORD }).expect(200);

    await admin.patch(`/api/admin/users/${user._id}`).send({ password: 'brand-new-pass' }).expect(200);
    await api().post('/api/auth/login').send({ email: user.email, password: 'brand-new-pass' }).expect(200);
    await api().post('/api/auth/login').send({ email: user.email, password: PASSWORD }).expect(401);
  });

  it('filters by role and status', async () => {
    await createUser({ role: 'student' });
    await createUser({ role: 'student', status: 'inactive' });
    await createUser({ role: 'lecturer' });

    const res = await admin.get('/api/admin/users?role=student&status=inactive').expect(200);
    assert.equal(res.body.users.length, 1);
    assert.equal(res.body.users[0].status, 'inactive');
    await admin.get('/api/admin/users?status=deleted').expect(400);
  });
});

describe('deactivate instead of delete', () => {
  it('deactivating keeps the class membership, grades and attendance', async () => {
    const student = await createUser();
    const cls = await createClass({ students: [student] });
    const exam = await createLesson(cls, { type: 'exam' });
    await Grade.create({ lesson: exam._id, student: student._id, score: 70 });
    await Attendance.create({ lesson: exam._id, student: student._id, status: 'present' });

    await admin.patch(`/api/admin/users/${student._id}/deactivate`).expect(200);

    assert.equal((await User.findById(student._id)).status, 'inactive');
    assert.equal((await Class.findById(cls._id)).students.length, 1);
    assert.equal(await Grade.countDocuments({ student: student._id }), 1);
    assert.equal(await Attendance.countDocuments({ student: student._id }), 1);
  });

  it('reactivating lets the user log in again with everything back', async () => {
    const student = await createUser({ status: 'inactive' });
    await api().post('/api/auth/login').send({ email: student.email, password: PASSWORD }).expect(403);

    await admin.patch(`/api/admin/users/${student._id}/reactivate`).expect(200);
    await api().post('/api/auth/login').send({ email: student.email, password: PASSWORD }).expect(200);
  });

  it('only moves between the expected statuses', async () => {
    const active = await createUser();
    const pending = await createUser({ status: 'pending' });
    await admin.patch(`/api/admin/users/${active._id}/reactivate`).expect(400);
    await admin.patch(`/api/admin/users/${pending._id}/deactivate`).expect(400);
    await admin.patch(`/api/admin/users/${active._id}/deactivate`).expect(200);
    await admin.patch(`/api/admin/users/${active._id}/deactivate`).expect(400);
  });

  it('an approved user can not be deleted', async () => {
    for (const status of ['active', 'inactive']) {
      const user = await createUser({ status });
      const res = await admin.delete(`/api/admin/users/${user._id}`).expect(400);
      assert.match(res.body.error, /Deactivate them instead/);
    }
  });
});

describe('classes', () => {
  it('only an active lecturer or student can be added', async () => {
    const inactiveLecturer = await createUser({ role: 'lecturer', status: 'inactive' });
    const inactiveStudent = await createUser({ status: 'inactive' });
    const lecturerAsStudent = await createUser({ role: 'lecturer' });
    const cls = await createClass();

    await admin.post('/api/admin/classes').send({ name: 'New', lecturer: inactiveLecturer._id }).expect(400);
    await admin.patch(`/api/admin/classes/${cls._id}`).send({ lecturer: inactiveLecturer._id }).expect(400);
    await admin.post(`/api/admin/classes/${cls._id}/students`).send({ studentId: inactiveStudent._id }).expect(400);
    await admin.post(`/api/admin/classes/${cls._id}/students`).send({ studentId: lecturerAsStudent._id }).expect(400);
  });

  it('adding the same student twice keeps one copy', async () => {
    const student = await createUser();
    const cls = await createClass();
    await admin.post(`/api/admin/classes/${cls._id}/students`).send({ studentId: student._id }).expect(200);
    const res = await admin.post(`/api/admin/classes/${cls._id}/students`).send({ studentId: student._id }).expect(200);
    assert.equal(res.body.class.students.length, 1);
  });

  it('class names are unique', async () => {
    await admin.post('/api/admin/classes').send({ name: 'Web A' }).expect(201);
    await admin.post('/api/admin/classes').send({ name: 'Web A' }).expect(409);
  });

  it('an archived class is frozen, except for renaming, until it is restored', async () => {
    const student = await createUser();
    const lecturer = await createUser({ role: 'lecturer' });
    const cls = await createClass({ students: [student] });

    await admin.post(`/api/admin/classes/${cls._id}/archive`).expect(200);
    await admin.post(`/api/admin/classes/${cls._id}/students`).send({ studentId: (await createUser())._id }).expect(400);
    await admin.delete(`/api/admin/classes/${cls._id}/students/${student._id}`).expect(400);
    await admin.patch(`/api/admin/classes/${cls._id}`).send({ lecturer: lecturer._id }).expect(400);
    await admin.patch(`/api/admin/classes/${cls._id}`).send({ name: 'Web A (2025)' }).expect(200);

    const restored = await admin.post(`/api/admin/classes/${cls._id}/restore`).expect(200);
    assert.equal(restored.body.class.archivedAt, null);
    await admin.patch(`/api/admin/classes/${cls._id}`).send({ lecturer: lecturer._id }).expect(200);
  });

  it('a class with lessons can not be deleted, an empty one can', async () => {
    const withLessons = await createClass();
    await createLesson(withLessons);
    const empty = await createClass();

    const res = await admin.delete(`/api/admin/classes/${withLessons._id}`).expect(400);
    assert.match(res.body.error, /Archive it instead/);
    await admin.delete(`/api/admin/classes/${empty._id}`).expect(200);
    assert.equal(await Class.countDocuments(), 1);
  });
});

describe('leads (Contact Us)', () => {
  it('anyone can send a message, but can not mark it handled', async () => {
    await api()
      .post('/api/leads')
      .send({ name: 'Visitor', email: 'visitor@test.dev', message: 'Hi', handled: true })
      .expect(201);
    assert.equal((await Lead.findOne()).handled, false);
  });

  it('the admin marks leads handled with a real boolean', async () => {
    const lead = await Lead.create({ name: 'Visitor', email: 'visitor@test.dev', message: 'Hi' });
    await admin.patch(`/api/admin/leads/${lead._id}`).send({ handled: 'yes' }).expect(400);
    const res = await admin.patch(`/api/admin/leads/${lead._id}`).send({ handled: true }).expect(200);
    assert.equal(res.body.lead.handled, true);
  });

  it('a message needs a valid name, email and text', async () => {
    const valid = { name: 'Visitor', email: 'visitor@test.dev', message: 'Hi' };
    await api().post('/api/leads').send({ ...valid, email: 'not-an-email' }).expect(400);
    await api().post('/api/leads').send({ ...valid, message: '' }).expect(400);
    await api().post('/api/leads').send({ ...valid, name: 'V' }).expect(400);
    assert.equal(await Lead.countDocuments(), 0);
  });

  it('lists unhandled messages first, newest first', async () => {
    // Straight into the collection, so each one gets the date we choose
    await Lead.collection.insertMany([
      { name: 'Old', email: 'a@test.dev', message: 'Hi', handled: false, createdAt: new Date('2026-01-01') },
      { name: 'Handled', email: 'b@test.dev', message: 'Hi', handled: true, createdAt: new Date('2026-03-01') },
      { name: 'New', email: 'c@test.dev', message: 'Hi', handled: false, createdAt: new Date('2026-02-01') },
    ]);
    const res = await admin.get('/api/admin/leads').expect(200);
    assert.deepEqual(
      res.body.leads.map((l) => l.name),
      ['New', 'Old', 'Handled']
    );
  });

  it('the admin deletes a lead, and a lead that is gone is 404', async () => {
    const lead = await Lead.create({ name: 'Visitor', email: 'visitor@test.dev', message: 'Hi' });
    await admin.delete(`/api/admin/leads/${lead._id}`).expect(200);
    assert.equal(await Lead.countDocuments(), 0);

    await admin.delete(`/api/admin/leads/${lead._id}`).expect(404);
    await admin.patch(`/api/admin/leads/${lead._id}`).send({ handled: true }).expect(404);
  });
});

describe('overview', () => {
  it('counts people and classes, and shows what needs attention', async () => {
    const lecturer = await createUser({ role: 'lecturer' });
    const inactiveLecturer = await createUser({ role: 'lecturer', status: 'inactive' });
    const student = await createUser();
    await createUser({ status: 'inactive' });
    await createUser({ status: 'pending' });
    await createUser({ status: 'pending' });
    await createClass({ lecturer, students: [student] });
    await createClass({ lecturer: inactiveLecturer }); // counts as having no lecturer
    await createClass(); // no lecturer
    await createClass({ archivedAt: new Date() });
    await Lead.create([
      { name: 'Open', email: 'a@test.dev', message: 'Hi' },
      { name: 'Done', email: 'b@test.dev', message: 'Hi', handled: true },
    ]);

    const res = await admin.get('/api/admin/overview').expect(200);
    assert.deepEqual(res.body.counts, {
      students: 1,
      lecturers: 1,
      deactivated: 2,
      classes: 3,
      archivedClasses: 1,
    });
    assert.deepEqual(res.body.attention, {
      pendingRegistrations: 2,
      unhandledLeads: 1,
      classesWithoutLecturer: 2,
    });
  });

  it("shows each active class's attendance and average", async () => {
    const lecturer = await createUser({ role: 'lecturer' });
    const [a, b] = [await createUser(), await createUser()];
    const cls = await createClass({ lecturer, students: [a, b] });
    const exam = await createLesson(cls, { type: 'exam' });
    await Attendance.create([
      { lesson: exam._id, student: a._id, status: 'present' },
      { lesson: exam._id, student: b._id, status: 'absent' },
    ]);
    await Grade.create([
      { lesson: exam._id, student: a._id, score: 80 },
      { lesson: exam._id, student: b._id, score: 70 },
    ]);

    const [row] = (await admin.get('/api/admin/overview').expect(200)).body.classes;
    assert.equal(row.name, cls.name);
    assert.equal(row.lecturer.name, lecturer.name);
    assert.equal(row.studentCount, 2);
    assert.equal(row.lessonCount, 1);
    assert.equal(row.attendanceRate, 50);
    assert.equal(row.average, 75);
  });
});
