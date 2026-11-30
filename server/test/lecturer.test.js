import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { useTestDatabase, createUser, createLesson, loginAs, classWithLecturer } from './helpers.js';
import Attendance from '../src/models/Attendance.js';
import Grade from '../src/models/Grade.js';
import Class from '../src/models/Class.js';
import User from '../src/models/User.js';

useTestDatabase();

const NEW_LESSON = { title: 'HTML', type: 'lesson', date: '2026-02-01', startTime: '09:00', endTime: '12:00' };

describe('lessons', () => {
  it('creates a lesson and validates date and times', async () => {
    const { lecturer, cls } = await classWithLecturer();
    const agent = await loginAs(lecturer);
    const url = `/api/lecturer/classes/${cls._id}/lessons`;

    await agent.post(url).send(NEW_LESSON).expect(201);
    const endBeforeStart = await agent.post(url).send({ ...NEW_LESSON, endTime: '08:00' }).expect(400);
    assert.equal(endBeforeStart.body.error, 'End time must be after the start time');
    await agent.post(url).send({ ...NEW_LESSON, date: '01/02/2026' }).expect(400);
    // The right shape, but not a real day
    for (const date of ['2026-02-31', '2026-13-01', '2026-00-10', '2025-02-29']) {
      const res = await agent.post(url).send({ ...NEW_LESSON, date }).expect(400);
      assert.equal(res.body.error, 'Date must be a real day, like 2026-11-29');
    }
    await agent.post(url).send({ ...NEW_LESSON, date: '2028-02-29' }).expect(201); // leap year
    await agent.post(url).send({ ...NEW_LESSON, type: 'party' }).expect(400);
  });

  it('remembers what the lesson was before an edit', async () => {
    const { lecturer, cls } = await classWithLecturer();
    const lesson = await createLesson(cls, { title: 'Old title' });
    const agent = await loginAs(lecturer);

    const res = await agent.patch(`/api/lecturer/lessons/${lesson._id}`).send({ title: 'New title' }).expect(200);
    assert.equal(res.body.lesson.title, 'New title');
    assert.equal(res.body.lesson.previous.title, 'Old title');
    assert.ok(res.body.lesson.editedAt);
  });

  it('saving without changes does not count as an edit', async () => {
    const { lecturer, cls } = await classWithLecturer();
    const lesson = await createLesson(cls);
    const agent = await loginAs(lecturer);

    const res = await agent.patch(`/api/lecturer/lessons/${lesson._id}`).send({ title: lesson.title }).expect(200);
    assert.equal(res.body.lesson.editedAt, null);
    assert.equal(res.body.lesson.previous, null);
  });

  it('a cancelled lesson is frozen until it is restored, and keeps its records', async () => {
    const { lecturer, students, cls } = await classWithLecturer();
    const lesson = await createLesson(cls);
    await Attendance.create({ lesson: lesson._id, student: students[0]._id, status: 'present' });
    const agent = await loginAs(lecturer);
    const records = { records: [{ student: students[0]._id, status: 'late' }] };

    await agent.post(`/api/lecturer/lessons/${lesson._id}/cancel`).expect(200);
    await agent.patch(`/api/lecturer/lessons/${lesson._id}`).send({ title: 'X' }).expect(400);
    await agent.put(`/api/lecturer/lessons/${lesson._id}/attendance`).send(records).expect(400);
    assert.equal(await Attendance.countDocuments({ lesson: lesson._id }), 1, 'records are kept');

    await agent.post(`/api/lecturer/lessons/${lesson._id}/restore`).expect(200);
    await agent.put(`/api/lecturer/lessons/${lesson._id}/attendance`).send(records).expect(200);
  });
});

describe('attendance', () => {
  it('saves, updates and removes marks', async () => {
    const { lecturer, students, cls } = await classWithLecturer();
    const lesson = await createLesson(cls);
    const agent = await loginAs(lecturer);
    const url = `/api/lecturer/lessons/${lesson._id}/attendance`;
    const [a, b] = students;

    let res = await agent
      .put(url)
      .send({ records: [{ student: a._id, status: 'present' }, { student: b._id, status: 'absent' }] })
      .expect(200);
    const statusOf = (body, s) => body.students.find((x) => x._id === String(s._id)).status;
    assert.equal(statusOf(res.body, a), 'present');
    assert.equal(statusOf(res.body, b), 'absent');

    // Update one, remove the other (null = not marked)
    res = await agent
      .put(url)
      .send({ records: [{ student: a._id, status: 'late' }, { student: b._id, status: null }] })
      .expect(200);
    assert.equal(statusOf(res.body, a), 'late');
    assert.equal(statusOf(res.body, b), null);
    assert.equal(await Attendance.countDocuments(), 1, 'one record per student, no duplicates');
  });

  it('rejects an invalid status without saving any of the records', async () => {
    const { lecturer, students, cls } = await classWithLecturer();
    const lesson = await createLesson(cls);
    const agent = await loginAs(lecturer);

    await agent
      .put(`/api/lecturer/lessons/${lesson._id}/attendance`)
      .send({ records: [{ student: students[0]._id, status: 'present' }, { student: students[1]._id, status: 'sleeping' }] })
      .expect(400);
    assert.equal(await Attendance.countDocuments(), 0);
  });

  it('rejects a body without a records list', async () => {
    const { lecturer, cls } = await classWithLecturer();
    const lesson = await createLesson(cls);
    const agent = await loginAs(lecturer);
    await agent.put(`/api/lecturer/lessons/${lesson._id}/attendance`).send({ records: 'all present' }).expect(400);
  });
});

describe('grades', () => {
  it('saves and removes grades for an exam', async () => {
    const { lecturer, students, cls } = await classWithLecturer();
    const exam = await createLesson(cls, { type: 'exam' });
    const agent = await loginAs(lecturer);
    const url = `/api/lecturer/lessons/${exam._id}/grades`;

    await agent.put(url).send({ records: [{ student: students[0]._id, score: 87.5 }] }).expect(200);
    assert.equal((await Grade.findOne({ student: students[0]._id })).score, 87.5);

    await agent.put(url).send({ records: [{ student: students[0]._id, score: null }] }).expect(200);
    assert.equal(await Grade.countDocuments(), 0);
  });

  it('only accepts numbers from 0 to 100', async () => {
    const { lecturer, students, cls } = await classWithLecturer();
    const exam = await createLesson(cls, { type: 'exam' });
    const agent = await loginAs(lecturer);
    const url = `/api/lecturer/lessons/${exam._id}/grades`;

    for (const score of [101, -1, '90', true]) {
      await agent.put(url).send({ records: [{ student: students[0]._id, score }] }).expect(400);
    }
    assert.equal(await Grade.countDocuments(), 0);
  });

  it('a regular lesson has no grades', async () => {
    const { lecturer, students, cls } = await classWithLecturer();
    const lesson = await createLesson(cls, { type: 'lesson' });
    const agent = await loginAs(lecturer);

    await agent.get(`/api/lecturer/lessons/${lesson._id}/grades`).expect(400);
    await agent
      .put(`/api/lecturer/lessons/${lesson._id}/grades`)
      .send({ records: [{ student: students[0]._id, score: 90 }] })
      .expect(400);
  });

  it('students do not see grades of a cancelled exam, or of an exam turned into a lesson', async () => {
    const { lecturer, students, cls } = await classWithLecturer();
    const exam = await createLesson(cls, { type: 'exam' });
    await Grade.create({ lesson: exam._id, student: students[0]._id, score: 80 });
    const lecturerAgent = await loginAs(lecturer);
    const studentAgent = await loginAs(students[0]);
    const visibleGrades = async () => (await studentAgent.get('/api/student/grades')).body.grades.length;

    assert.equal(await visibleGrades(), 1);

    await lecturerAgent.post(`/api/lecturer/lessons/${exam._id}/cancel`).expect(200);
    assert.equal(await visibleGrades(), 0);
    await lecturerAgent.post(`/api/lecturer/lessons/${exam._id}/restore`).expect(200);

    await lecturerAgent.patch(`/api/lecturer/lessons/${exam._id}`).send({ type: 'lesson' }).expect(200);
    assert.equal(await visibleGrades(), 0);
    await lecturerAgent.patch(`/api/lecturer/lessons/${exam._id}`).send({ type: 'exam' }).expect(200);
    assert.equal(await visibleGrades(), 1, 'the grade comes back when it is an exam again');
  });
});

describe('deactivated students and archived classes', () => {
  it('a deactivated student is hidden from the lecturer and can not be marked', async () => {
    const { lecturer, students, cls } = await classWithLecturer();
    const [active, gone] = students;
    await User.updateOne({ _id: gone._id }, { status: 'inactive' });
    const lesson = await createLesson(cls);
    const agent = await loginAs(lecturer);

    const classes = (await agent.get('/api/lecturer/classes').expect(200)).body.classes;
    assert.equal(classes[0].studentCount, 1);

    const sheet = (await agent.get(`/api/lecturer/lessons/${lesson._id}/attendance`).expect(200)).body;
    assert.deepEqual(sheet.students.map((s) => s._id), [String(active._id)]);

    await agent
      .put(`/api/lecturer/lessons/${lesson._id}/attendance`)
      .send({ records: [{ student: gone._id, status: 'present' }] })
      .expect(400);

    // Reading the class never drops the hidden student from it
    assert.equal((await Class.findById(cls._id)).students.length, 2);
  });

  it('an archived class disappears for the lecturer and from the schedule, but grades stay', async () => {
    const { lecturer, students, cls } = await classWithLecturer();
    const exam = await createLesson(cls, { type: 'exam' });
    await Grade.create({ lesson: exam._id, student: students[0]._id, score: 95 });
    await Class.updateOne({ _id: cls._id }, { archivedAt: new Date() });

    const lecturerAgent = await loginAs(lecturer);
    assert.deepEqual((await lecturerAgent.get('/api/lecturer/classes')).body.classes, []);
    await lecturerAgent.get(`/api/lecturer/classes/${cls._id}`).expect(404);
    await lecturerAgent.get(`/api/lecturer/lessons/${exam._id}/grades`).expect(404);

    const studentAgent = await loginAs(students[0]);
    assert.deepEqual((await studentAgent.get('/api/student/lessons')).body.lessons, []);
    const grades = (await studentAgent.get('/api/student/grades')).body.grades;
    assert.deepEqual(grades.map((g) => g.score), [95]);
  });

  it('a lecturer of an unrelated class is not affected', async () => {
    const lecturer = await createUser({ role: 'lecturer' });
    const agent = await loginAs(lecturer);
    assert.deepEqual((await agent.get('/api/lecturer/classes').expect(200)).body.classes, []);
  });
});

describe('class report', () => {
  it("shows each active student's attendance and exam average", async () => {
    const { lecturer, students, cls } = await classWithLecturer();
    const [good, weak] = students;
    const gone = await createUser({ status: 'inactive' });
    await Class.updateOne({ _id: cls._id }, { $push: { students: gone._id } });

    const l1 = await createLesson(cls);
    const l2 = await createLesson(cls);
    const exam1 = await createLesson(cls, { type: 'exam' });
    const exam2 = await createLesson(cls, { type: 'exam' });
    const cancelledExam = await createLesson(cls, { type: 'exam', cancelledAt: new Date() });
    await Attendance.create([
      { lesson: l1._id, student: good._id, status: 'present' },
      { lesson: l2._id, student: good._id, status: 'late' }, // late still counts as attending
      { lesson: l1._id, student: weak._id, status: 'absent' },
      { lesson: l2._id, student: weak._id, status: 'present' },
      { lesson: cancelledExam._id, student: weak._id, status: 'absent' }, // cancelled: ignored
      { lesson: l1._id, student: gone._id, status: 'absent' }, // deactivated: not in the report
    ]);
    await Grade.create([
      { lesson: exam1._id, student: good._id, score: 90 },
      { lesson: exam2._id, student: good._id, score: 95 },
      { lesson: exam1._id, student: weak._id, score: 60 },
      { lesson: cancelledExam._id, student: weak._id, score: 0 }, // cancelled: ignored
    ]);

    const agent = await loginAs(lecturer);
    const report = (await agent.get(`/api/lecturer/classes/${cls._id}/report`).expect(200)).body;

    assert.equal(report.lessonCount, 4, 'the cancelled exam does not count');
    assert.equal(report.examCount, 2);
    assert.equal(report.students.length, 2, 'the deactivated student is left out');

    const row = (s) => {
      const { _id, name, email, ...numbers } = report.students.find((r) => r._id === String(s._id));
      return numbers;
    };
    assert.deepEqual(row(good), {
      present: 1,
      late: 1,
      absent: 0,
      attendanceRate: 100,
      examsGraded: 2,
      average: 92.5,
    });
    assert.equal(row(weak).attendanceRate, 50);
    assert.equal(row(weak).average, 60);

    // 3 of 4 marked lessons attended; the average of the students' averages (92.5 and 60)
    assert.deepEqual(report.summary, { attendanceRate: 75, average: 76.3 });
  });

  it('a class with nothing recorded yet has empty values, not zeros', async () => {
    const { lecturer, cls } = await classWithLecturer();
    const agent = await loginAs(lecturer);
    const report = (await agent.get(`/api/lecturer/classes/${cls._id}/report`).expect(200)).body;
    assert.deepEqual(report.summary, { attendanceRate: null, average: null });
    assert.equal(report.students[0].attendanceRate, null);
    assert.equal(report.students[0].average, null);
  });

  it("is 404 for another lecturer's class", async () => {
    const me = await classWithLecturer();
    const other = await classWithLecturer();
    const agent = await loginAs(me.lecturer);
    await agent.get(`/api/lecturer/classes/${other.cls._id}/report`).expect(404);
  });
});
