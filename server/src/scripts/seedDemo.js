// Fills the database with demo data, so every role can be tried right away.
//
//   3 admins, 4 lecturers, 4 classes, 50 students,
//   14 lessons per class (past + upcoming), 5 exams, a few of them edited or cancelled,
//   attendance for every lesson that already happened, grades for past exams,
//   3 pending registrations, 2 deactivated students (who keep their records) and 10 leads.
//
// Usage (from the project root):
//   npm run seed-demo --prefix server              -> add the demo data
//   npm run seed-demo --prefix server -- --reset   -> delete the demo data and add it again
//
// Every demo user has the password "demo1234", for example:
//   admin1@naya.demo  |  lecturer1@naya.demo  |  student1@naya.demo
//
// Demo data is recognised by emails ending in "@naya.demo" and the class names below,
// so --reset never touches real users or classes.
import { parseArgs } from 'node:util';
import User from '../models/User.js';
import Class from '../models/Class.js';
import Lesson from '../models/Lesson.js';
import Attendance from '../models/Attendance.js';
import Grade from '../models/Grade.js';
import Lead from '../models/Lead.js';
import { config } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { deleteLessons } from '../utils/cleanup.js';

// ---------------- Settings - change the numbers here ----------------

const PASSWORD = 'demo1234';
const DEMO_EMAIL = /@naya\.demo$/;

const ADMIN_COUNT = 3;
const STUDENT_COUNT = 50;
// The last students are deactivated after their grades and attendance are created,
// so the admin's "Deactivated" list isn't empty (they are hidden from lecturers)
const INACTIVE_STUDENT_COUNT = 2;
const LESSONS_PER_CLASS = 14; // one every 4 days: about 10 in the past, 4 upcoming

// One lecturer per class
const CLASSES = [
  {
    name: 'Fullstack Web A',
    lecturer: 'Lior Levi',
    time: ['09:00', '12:00'],
    topics: [
      'HTML basics', 'CSS layout', 'Flexbox & Grid', 'JavaScript basics',
      'Functions & scope', 'Arrays & objects', 'DOM & events', 'Async JavaScript',
      'Fetch & REST APIs', 'Git & GitHub', 'Intro to React', 'React state & props',
      'React hooks', 'React Router',
    ],
  },
  {
    name: 'Data Science B',
    lecturer: 'Ruth Goldberg',
    time: ['17:30', '20:30'],
    topics: [
      'Python basics', 'Python data structures', 'NumPy', 'Pandas I',
      'Pandas II', 'Data cleaning', 'Visualization', 'Statistics basics',
      'Probability', 'SQL for analysts', 'Intro to machine learning', 'Regression',
      'Classification', 'Model evaluation',
    ],
  },
  {
    name: 'Cyber Security C',
    lecturer: 'Eitan Katz',
    time: ['09:00', '12:00'],
    topics: [
      'Networking basics', 'TCP/IP', 'Linux basics', 'Linux permissions',
      'Bash scripting', 'Cryptography', 'Web security', 'OWASP Top 10',
      'Network scanning', 'Firewalls', 'Incident response', 'Malware basics',
      'Forensics', 'Security policies',
    ],
  },
  {
    name: 'QA Automation D',
    lecturer: 'Michal Ben David',
    time: ['17:30', '20:30'],
    topics: [
      'Testing fundamentals', 'Test plans', 'Writing test cases', 'Bug reporting',
      'Agile & Scrum', 'Java basics', 'Java OOP', 'Selenium I',
      'Selenium II', 'Page Object Model', 'API testing', 'Postman',
      'CI basics', 'Test reports',
    ],
  },
];

// 5 exams in total. `day` is days from today: negative = already happened (gets grades).
const EXAMS = [
  { classIndex: 0, title: 'JavaScript exam', day: -20 },
  { classIndex: 1, title: 'Python & Pandas exam', day: -15 },
  { classIndex: 2, title: 'Networking & Linux exam', day: -8 },
  { classIndex: 3, title: 'Test design exam', day: 5 },
  { classIndex: 0, title: 'React exam', day: 10 },
];

// Lessons the lecturer changed after scheduling them, so the "Edited" label and the
// "Was: ..." note show up in the schedules. `lesson` is the lesson's number in its
// class (0 = first, lesson k is on day -40 + 4k + classIndex), or `exam` is an exam title.
// `change` holds the new values; the original ones are kept in `previous`.
const EDITED = [
  { classIndex: 0, lesson: 8, change: { moveDays: 1 } }, // past, moved a day
  { classIndex: 2, lesson: 3, change: { title: 'Linux users & permissions' } }, // past, renamed
  { classIndex: 1, lesson: 11, change: { startTime: '18:00', endTime: '21:00' } }, // upcoming, new hours
  { classIndex: 3, lesson: 10, change: { moveDays: 1, startTime: '16:00', endTime: '19:00' } }, // upcoming, new day and hours
  { classIndex: 0, exam: 'React exam', change: { moveDays: 1 } }, // upcoming exam, moved a day
  { classIndex: 0, lesson: 12, change: { startTime: '10:00', endTime: '13:00' } }, // edited and then cancelled (below)
];

// Lessons the lecturer cancelled. They stay in the schedule marked "Cancelled"
// and get no attendance.
const CANCELLED = [
  { classIndex: 0, lesson: 5 }, // past, same day as the JavaScript exam
  { classIndex: 1, lesson: 6 }, // past, same day as the Python & Pandas exam
  { classIndex: 3, lesson: 2 }, // past
  { classIndex: 2, lesson: 11 }, // upcoming
  { classIndex: 0, lesson: 12 }, // upcoming, was edited first
];

const ADMIN_NAMES = ['Sara Admin', 'Moshe Admin', 'Tamar Admin'];

const FIRST_NAMES = [
  'Noa', 'Yossi', 'Maya', 'Dana', 'Omer', 'Tamar', 'Itay', 'Shira', 'Daniel', 'Yael',
  'Ariel', 'Michal', 'Amit', 'Roni', 'Eden', 'Guy', 'Hila', 'Nadav', 'Lihi', 'Ido',
  'Adi', 'Tom', 'Gal', 'Ella', 'Yonatan', 'Neta', 'Ron', 'Shani', 'Eyal', 'Inbar',
];
const LAST_NAMES = [
  'Cohen', 'Levi', 'Mizrahi', 'Peretz', 'Biton', 'Dahan', 'Avraham', 'Friedman', 'Azulay',
  'Malka', 'Katz', 'Yosef', 'Amar', 'Ohana', 'Shapira', 'Golan', 'Hadad', 'Ben Ami',
];

const PENDING = [
  { name: 'Amit Shalom', email: 'amit.shalom@naya.demo' },
  { name: 'Rotem Sasson', email: 'rotem.sasson@naya.demo' },
  { name: 'Liel Navon', email: 'liel.navon@naya.demo' },
];

const LEADS = [
  { name: 'Rona Azulay', message: 'Hi, when does the next Fullstack course start? Is there an evening option?' },
  { name: 'Yuval Tal', message: 'I have a math degree - is Data Science a good fit for me?' },
  { name: 'Orly Weiss', message: 'Do you offer payment plans for the Cyber course?' },
  { name: 'Ben Carmi', message: 'Can I come to an open day before signing up?' },
  { name: 'Sivan Paz', message: 'Is the QA course suitable for people with no programming background?' },
  { name: 'Asaf Raz', message: 'How many hours a week should I plan for homework?' },
  { name: 'Keren Dror', message: 'Do graduates get help finding a job after the course?' },
  { name: 'Nir Elbaz', message: 'Is there a discount for soldiers after their service?' },
  { name: 'Hadas Levy', message: 'Can I switch from the morning class to the evening class later?' },
  { name: 'Matan Oz', message: 'Please call me back about the Cyber Security course, thanks!' },
];
// The first ones are still waiting for an answer, the rest were already handled
const UNHANDLED_LEADS = 6;

// ---------------- Helpers ----------------

// Random numbers from a fixed seed, so the demo data is the same every time
function seededRandom(seed) {
  return function random() {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = seededRandom(2026);

// A number around `mean` (bell curve)
function around(mean, spread) {
  const u = 1 - random();
  const v = random();
  return mean + spread * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

// Date -> "YYYY-MM-DD" (local time, like the lesson form)
function toDateString(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// "YYYY-MM-DD" -> Date at 10:00 local time
function fromDateString(date) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, 10, 0);
}

// "YYYY-MM-DD" for today + `offset` days
function day(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toDateString(d);
}

// "2026-11-20" + 2 days -> "2026-11-22"
function shiftDate(date, days) {
  const d = fromDateString(date);
  d.setDate(d.getDate() + days);
  return toDateString(d);
}

// When the lecturer made a change: `daysBefore` days before the lesson,
// or before today if the lesson is still ahead (a change can't be in the future)
function changedAt(date, daysBefore) {
  const d = fromDateString(date < day(0) ? date : day(0));
  d.setDate(d.getDate() - daysBefore);
  return d;
}

// "17:30" + 120 minutes -> "19:30"
function addMinutes(time, minutes) {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

function emailFor(prefix, n) {
  return `${prefix}${n}@naya.demo`;
}

// Users are created one by one so the password gets hashed by the User model
async function createUsers(list) {
  const users = [];
  for (const data of list) {
    users.push(await User.create({ ...data, password: PASSWORD }));
  }
  return users;
}

// ---------------- Reset ----------------

async function deleteDemoData() {
  const userIds = await User.find({ email: DEMO_EMAIL }).distinct('_id');
  // "Fullstack Demo" is the class name used by an older version of this script
  const classNames = [...CLASSES.map((c) => c.name), 'Fullstack Demo'];
  const classIds = await Class.find({ name: { $in: classNames } }).distinct('_id');

  await deleteLessons({ class: { $in: classIds } });
  await Attendance.deleteMany({ student: { $in: userIds } });
  await Grade.deleteMany({ student: { $in: userIds } });
  await Class.deleteMany({ _id: { $in: classIds } });
  // Demo users that were added to real classes
  await Class.updateMany({}, { $pull: { students: { $in: userIds } } });
  await Class.updateMany({ lecturer: { $in: userIds } }, { $set: { lecturer: null } });
  await User.deleteMany({ _id: { $in: userIds } });
  await Lead.deleteMany({ email: DEMO_EMAIL });

  console.log(`Deleted old demo data (${userIds.length} users, ${classIds.length} classes).`);
}

// ---------------- Seed ----------------

async function seed() {
  // --- People ---
  const admins = await createUsers(
    ADMIN_NAMES.slice(0, ADMIN_COUNT).map((name, i) => ({
      name,
      email: emailFor('admin', i + 1),
      role: 'admin',
      status: 'active',
    }))
  );

  const lecturers = await createUsers(
    CLASSES.map((c, i) => ({
      name: c.lecturer,
      email: emailFor('lecturer', i + 1),
      role: 'lecturer',
      status: 'active',
    }))
  );

  const students = await createUsers(
    Array.from({ length: STUDENT_COUNT }, (_, i) => ({
      // Walk the two name lists at different speeds so names don't repeat
      name: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 7) % LAST_NAMES.length]}`,
      email: emailFor('student', i + 1),
      role: 'student',
      status: 'active',
    }))
  );

  await createUsers(PENDING.map((p) => ({ ...p, role: 'student', status: 'pending' })));

  // Each student gets a personal "level" so their grades and attendance look consistent
  const level = new Map(
    students.map((s) => [
      String(s._id),
      { grade: clamp(around(80, 9), 58, 97), absentChance: clamp(around(0.08, 0.05), 0.01, 0.3) },
    ])
  );

  // --- Classes: students spread evenly (13, 13, 12, 12) ---
  const classes = [];
  for (const [i, c] of CLASSES.entries()) {
    classes.push(
      await Class.create({
        name: c.name,
        lecturer: lecturers[i]._id,
        students: students.filter((_, s) => s % CLASSES.length === i).map((s) => s._id),
      })
    );
  }

  // --- Lessons: one every 4 days per class, classes on different days ---
  const lessonDocs = [];
  const lessonsOf = CLASSES.map(() => []); // lessonsOf[classIndex][k], to find them for edits
  for (const [i, c] of CLASSES.entries()) {
    for (let k = 0; k < LESSONS_PER_CLASS; k++) {
      lessonsOf[i].push({
        class: classes[i]._id,
        title: c.topics[k % c.topics.length],
        type: 'lesson',
        date: day(-40 + k * 4 + i),
        startTime: c.time[0],
        endTime: c.time[1],
      });
    }
    lessonDocs.push(...lessonsOf[i]);
  }
  for (const exam of EXAMS) {
    const c = CLASSES[exam.classIndex];
    lessonDocs.push({
      class: classes[exam.classIndex]._id,
      title: exam.title,
      type: 'exam',
      date: day(exam.day),
      startTime: c.time[0],
      endTime: addMinutes(c.time[0], 120),
    });
  }

  // --- Edited and cancelled lessons ---
  const findLesson = (spec) => {
    const doc = spec.exam
      ? lessonDocs.find((l) => l.type === 'exam' && l.title === spec.exam)
      : lessonsOf[spec.classIndex][spec.lesson];
    if (!doc) throw new Error(`Demo lesson not found: ${JSON.stringify(spec)}`);
    return doc;
  };

  for (const spec of EDITED) {
    const doc = findLesson(spec);
    const { moveDays = 0, ...fields } = spec.change;
    const { title, type, date, startTime, endTime } = doc;
    doc.previous = { title, type, date, startTime, endTime };
    Object.assign(doc, fields, { date: shiftDate(date, moveDays) });
    doc.editedAt = changedAt(date < doc.date ? date : doc.date, 3);
  }
  for (const spec of CANCELLED) {
    const doc = findLesson(spec);
    doc.cancelledAt = changedAt(doc.date, 1);
  }

  const lessons = await Lesson.insertMany(lessonDocs);

  // --- Attendance (past lessons and exams) and grades (past exams) ---
  const today = day(0);
  const attendanceDocs = [];
  const gradeDocs = [];

  for (const lesson of lessons) {
    if (lesson.date >= today) continue; // hasn't happened yet
    if (lesson.cancelledAt) continue; // didn't happen

    const cls = classes.find((c) => c._id.equals(lesson.class));
    for (const studentId of cls.students) {
      const me = level.get(String(studentId));

      // Everyone comes to exams; on regular days some are late or absent
      let status = 'present';
      const roll = random();
      if (lesson.type === 'lesson' && roll < me.absentChance) status = 'absent';
      else if (roll < me.absentChance + 0.1) status = 'late';
      attendanceDocs.push({ lesson: lesson._id, student: studentId, status });

      if (lesson.type === 'exam') {
        // Whole or half points, e.g. 84 or 84.5
        const score = clamp(Math.round(around(me.grade, 7) * 2) / 2, 45, 100);
        gradeDocs.push({ lesson: lesson._id, student: studentId, score });
      }
    }
  }
  await Attendance.insertMany(attendanceDocs);
  await Grade.insertMany(gradeDocs);

  // --- Deactivated students: they keep their classes, grades and attendance ---
  const inactiveIds = students.slice(-INACTIVE_STUDENT_COUNT).map((s) => s._id);
  await User.updateMany({ _id: { $in: inactiveIds } }, { $set: { status: 'inactive' } });

  // --- Leads from the Contact Us form ---
  await Lead.insertMany(
    LEADS.map((lead, i) => ({
      ...lead,
      email: `${lead.name.split(' ')[0].toLowerCase()}@naya.demo`,
      handled: i >= UNHANDLED_LEADS,
    }))
  );

  const examCount = lessons.filter((l) => l.type === 'exam').length;
  console.log('Demo data created:');
  console.log(`  ${admins.length} admins, ${lecturers.length} lecturers, ${students.length} students (${INACTIVE_STUDENT_COUNT} of them deactivated, +${PENDING.length} pending)`);
  console.log(`  ${classes.length} classes, ${lessons.length - examCount} lessons, ${examCount} exams`);
  console.log(`  ${EDITED.length} edited, ${CANCELLED.length} cancelled`);
  console.log(`  ${attendanceDocs.length} attendance records, ${gradeDocs.length} grades, ${LEADS.length} leads`);
  console.log(`Log in with password "${PASSWORD}", e.g. admin1@naya.demo | lecturer1@naya.demo | student1@naya.demo`);
}

async function main() {
  const { values } = parseArgs({ options: { reset: { type: 'boolean', default: false } } });

  // Demo users share a known password, so they must never reach a real database
  if (config.nodeEnv !== 'development') {
    throw new Error('Demo data can only be added when NODE_ENV=development');
  }

  await connectDB();
  try {
    if (values.reset) {
      await deleteDemoData();
    } else if (await User.exists({ email: DEMO_EMAIL })) {
      console.log('Demo data already exists. Nothing changed.');
      console.log('To delete it and create it again, run: npm run seed-demo --prefix server -- --reset');
      return;
    }
    await seed();
  } finally {
    await disconnectDB();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
