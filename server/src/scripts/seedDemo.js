// Fills the database with demo data, so every role can be tried right away:
// one admin, one lecturer, a class of students with lessons, an exam,
// attendance, grades, a pending registration and a lead.
//
// Usage (from the project root):
//   npm run seed-demo --prefix server
//
// All demo users have the password "demo1234":
//   admin@naya.demo  |  lecturer@naya.demo  |  student@naya.demo
//
// Safe to run twice: if the demo class already exists, nothing is changed.
import User from '../models/User.js';
import Class from '../models/Class.js';
import Lesson from '../models/Lesson.js';
import Attendance from '../models/Attendance.js';
import Grade from '../models/Grade.js';
import Lead from '../models/Lead.js';
import { config } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';

const PASSWORD = 'demo1234';
const CLASS_NAME = 'Fullstack Demo';

const USERS = {
  admin: { name: 'Demo Admin', email: 'admin@naya.demo', role: 'admin' },
  lecturer: { name: 'Lior Levi', email: 'lecturer@naya.demo', role: 'lecturer' },
  student: { name: 'Dana Cohen', email: 'student@naya.demo', role: 'student' },
  noa: { name: 'Noa Mizrahi', email: 'noa@naya.demo', role: 'student' },
  yossi: { name: 'Yossi Peretz', email: 'yossi@naya.demo', role: 'student' },
  maya: { name: 'Maya Biton', email: 'maya@naya.demo', role: 'student' },
};

// "YYYY-MM-DD" for today + `offset` days (local time, like the lesson form)
function day(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Create the user if their email isn't taken yet, otherwise use the existing one
async function ensureUser({ name, email, role }) {
  const existing = await User.findOne({ email });
  if (existing) return existing;
  return User.create({ name, email, role, password: PASSWORD, status: 'active' });
}

async function main() {
  if (config.nodeEnv === 'production') {
    throw new Error('Refusing to add demo data to a production database');
  }

  await connectDB();
  try {
    if (await Class.exists({ name: CLASS_NAME })) {
      console.log(`Demo data already exists (class "${CLASS_NAME}"). Nothing changed.`);
      return;
    }

    const users = {};
    for (const [key, data] of Object.entries(USERS)) {
      users[key] = await ensureUser(data);
    }
    const students = [users.student, users.noa, users.yossi, users.maya];

    const cls = await Class.create({
      name: CLASS_NAME,
      lecturer: users.lecturer._id,
      students: students.map((s) => s._id),
    });

    const lesson = (title, offset, type = 'lesson', startTime = '09:00', endTime = '12:00') =>
      Lesson.create({ class: cls._id, title, type, date: day(offset), startTime, endTime });

    const html = await lesson('HTML & CSS basics', -14);
    const js = await lesson('JavaScript fundamentals', -7);
    const jsExam = await lesson('JavaScript exam', -3, 'exam', '09:00', '11:00');
    await lesson('Intro to React', 2);
    await lesson('React hooks', 7);
    await lesson('React exam', 14, 'exam', '09:00', '11:00');

    // Attendance for the lessons that already happened
    const attendance = {
      [html._id]: ['present', 'present', 'late', 'present'],
      [js._id]: ['present', 'absent', 'present', 'present'],
      [jsExam._id]: ['present', 'present', 'present', 'late'],
    };
    for (const [lessonId, statuses] of Object.entries(attendance)) {
      await Attendance.insertMany(
        students.map((s, i) => ({ lesson: lessonId, student: s._id, status: statuses[i] }))
      );
    }

    // Grades for the exam that already happened
    const scores = [92, 78, 85.5, 67];
    await Grade.insertMany(
      students.map((s, i) => ({ lesson: jsExam._id, student: s._id, score: scores[i] }))
    );

    // Something for the admin to handle
    if (!(await User.exists({ email: 'amit@naya.demo' }))) {
      await User.create({
        name: 'Amit Shalom',
        email: 'amit@naya.demo',
        password: PASSWORD,
        role: 'student',
        status: 'pending',
      });
    }
    await Lead.create({
      name: 'Rona Azulay',
      email: 'rona@example.com',
      message: 'Hi, when does the next Fullstack course start, and is there an evening option?',
    });

    console.log('Demo data created. Log in with password "demo1234" as:');
    console.log('  admin@naya.demo  |  lecturer@naya.demo  |  student@naya.demo');
  } finally {
    await disconnectDB();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
