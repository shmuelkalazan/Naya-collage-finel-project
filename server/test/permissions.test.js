// Who may call what. These are the most important tests: a bug here leaks data.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  useTestDatabase,
  api,
  createUser,
  createLesson,
  loginAs,
  classWithLecturer,
} from './helpers.js';
import Grade from '../src/models/Grade.js';
import Attendance from '../src/models/Attendance.js';

useTestDatabase();

// One GET route from each role's area
const AREAS = {
  admin: '/api/admin/users',
  lecturer: '/api/lecturer/classes',
  student: '/api/student/lessons',
};

describe('role guards', () => {
  for (const [area, path] of Object.entries(AREAS)) {
    it(`${area} area needs a login`, async () => {
      await api().get(path).expect(401);
    });
  }

  for (const role of ['admin', 'lecturer', 'student']) {
    for (const [area, path] of Object.entries(AREAS)) {
      const allowed = role === area;
      it(`${role} ${allowed ? 'can' : 'can not'} use the ${area} area`, async () => {
        const agent = await loginAs(await createUser({ role }));
        await agent.get(path).expect(allowed ? 200 : 403);
      });
    }
  }

  it('a lecturer can not reach admin write routes', async () => {
    const agent = await loginAs(await createUser({ role: 'lecturer' }));
    const student = await createUser();
    await agent.patch(`/api/admin/users/${student._id}/deactivate`).expect(403);
    await agent.post('/api/admin/classes').send({ name: 'Hacked' }).expect(403);
  });

  it('an invalid id is 400, not 500', async () => {
    const agent = await loginAs(await createUser({ role: 'admin' }));
    await agent.patch('/api/admin/users/not-an-id').send({ name: 'X' }).expect(400);
  });
});

describe('NoSQL injection', () => {
  it('a body with a MongoDB operator ($ne, $gt...) is rejected, at any depth', async () => {
    const student = await createUser();
    const res = await api()
      .post('/api/auth/login')
      .send({ email: student.email, password: { $ne: null } })
      .expect(400);
    assert.equal(res.body.error, 'Invalid request body');

    const admin = await loginAs(await createUser({ role: 'admin' }));
    const { cls } = await classWithLecturer();
    await admin.post(`/api/admin/classes/${cls._id}/students`).send({ studentId: { $ne: null } }).expect(400);

    const { lecturer, cls: lecturerClass, students } = await classWithLecturer();
    const lesson = await createLesson(lecturerClass);
    const lecturerAgent = await loginAs(lecturer);
    await lecturerAgent
      .put(`/api/lecturer/lessons/${lesson._id}/attendance`)
      .send({ records: [{ student: students[0]._id, status: { $gt: '' } }] })
      .expect(400);
  });

  it('a very deeply nested body is a 400, not a crash', async () => {
    let body = 'x';
    for (let i = 0; i < 5000; i += 1) body = [body];
    await api().post('/api/leads').send({ name: 'Eve', email: 'eve@test.dev', message: body }).expect(400);
  });
});

describe('a lecturer only sees their own classes', () => {
  it('lists only their own classes', async () => {
    const mine = await classWithLecturer();
    await classWithLecturer(); // someone else's

    const agent = await loginAs(mine.lecturer);
    const res = await agent.get('/api/lecturer/classes').expect(200);
    assert.deepEqual(
      res.body.classes.map((c) => c._id),
      [String(mine.cls._id)]
    );
  });

  it("gets 404 for every route on another lecturer's class and lessons", async () => {
    const me = await classWithLecturer();
    const other = await classWithLecturer();
    const lesson = await createLesson(other.cls);
    const exam = await createLesson(other.cls, { type: 'exam' });
    const agent = await loginAs(me.lecturer);

    const records = { records: [{ student: other.students[0]._id, status: 'present' }] };
    await agent.get(`/api/lecturer/classes/${other.cls._id}`).expect(404);
    await agent.get(`/api/lecturer/classes/${other.cls._id}/lessons`).expect(404);
    await agent
      .post(`/api/lecturer/classes/${other.cls._id}/lessons`)
      .send({ title: 'X', date: '2026-01-01', startTime: '09:00', endTime: '10:00' })
      .expect(404);
    await agent.patch(`/api/lecturer/lessons/${lesson._id}`).send({ title: 'Hacked' }).expect(404);
    await agent.post(`/api/lecturer/lessons/${lesson._id}/cancel`).expect(404);
    await agent.post(`/api/lecturer/lessons/${lesson._id}/restore`).expect(404);
    await agent.get(`/api/lecturer/lessons/${lesson._id}/attendance`).expect(404);
    await agent.put(`/api/lecturer/lessons/${lesson._id}/attendance`).send(records).expect(404);
    await agent.get(`/api/lecturer/lessons/${exam._id}/grades`).expect(404);
    await agent
      .put(`/api/lecturer/lessons/${exam._id}/grades`)
      .send({ records: [{ student: other.students[0]._id, score: 100 }] })
      .expect(404);

    assert.equal(await Attendance.countDocuments(), 0);
    assert.equal(await Grade.countDocuments(), 0);
  });

  it("can not mark attendance for a student from another class", async () => {
    const me = await classWithLecturer();
    const other = await classWithLecturer();
    const lesson = await createLesson(me.cls);
    const agent = await loginAs(me.lecturer);

    const res = await agent
      .put(`/api/lecturer/lessons/${lesson._id}/attendance`)
      .send({ records: [{ student: other.students[0]._id, status: 'present' }] })
      .expect(400);
    assert.match(res.body.error, /not in this class/);
  });

  it('can not move a lesson into another class by sending "class"', async () => {
    const me = await classWithLecturer();
    const other = await classWithLecturer();
    const agent = await loginAs(me.lecturer);

    const res = await agent
      .post(`/api/lecturer/classes/${me.cls._id}/lessons`)
      .send({ title: 'X', date: '2026-01-01', startTime: '09:00', endTime: '10:00', class: other.cls._id })
      .expect(201);
    assert.equal(res.body.lesson.class, String(me.cls._id));
  });
});

describe('a student only sees their own data', () => {
  it('sees only their own grades and attendance, never a classmate\'s', async () => {
    const { cls, students } = await classWithLecturer();
    const [me, classmate] = students;
    const exam = await createLesson(cls, { type: 'exam', title: 'Final' });
    await Grade.create([
      { lesson: exam._id, student: me._id, score: 90 },
      { lesson: exam._id, student: classmate._id, score: 55 },
    ]);
    await Attendance.create([
      { lesson: exam._id, student: me._id, status: 'present' },
      { lesson: exam._id, student: classmate._id, status: 'absent' },
    ]);

    const agent = await loginAs(me);
    const grades = (await agent.get('/api/student/grades').expect(200)).body.grades;
    assert.deepEqual(grades.map((g) => g.score), [90]);
    const attendance = (await agent.get('/api/student/attendance').expect(200)).body.attendance;
    assert.deepEqual(attendance.map((a) => a.status), ['present']);
  });

  it("sees the schedule of their own classes only", async () => {
    const mine = await classWithLecturer();
    const other = await classWithLecturer();
    await createLesson(mine.cls, { title: 'Mine' });
    await createLesson(other.cls, { title: 'Not mine' });

    const agent = await loginAs(mine.students[0]);
    const res = await agent.get('/api/student/lessons').expect(200);
    assert.deepEqual(res.body.lessons.map((l) => l.title), ['Mine']);
  });
});

describe('admins can not manage other admins', () => {
  it('edit, deactivate and delete of an admin are 404', async () => {
    const otherAdmin = await createUser({ role: 'admin' });
    const agent = await loginAs(await createUser({ role: 'admin' }));

    await agent.patch(`/api/admin/users/${otherAdmin._id}`).send({ password: 'new-password' }).expect(404);
    await agent.patch(`/api/admin/users/${otherAdmin._id}/deactivate`).expect(404);
    await agent.delete(`/api/admin/users/${otherAdmin._id}`).expect(404);
  });

  it('can not create an admin', async () => {
    const agent = await loginAs(await createUser({ role: 'admin' }));
    await agent
      .post('/api/admin/users')
      .send({ name: 'New', email: 'new@test.dev', password: 'password123', role: 'admin' })
      .expect(400);
  });

  it('admins are not listed', async () => {
    const agent = await loginAs(await createUser({ role: 'admin' }));
    await createUser();
    const res = await agent.get('/api/admin/users').expect(200);
    assert.deepEqual(res.body.users.map((u) => u.role), ['student']);
  });
});
