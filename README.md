# Naya College

A college management system: admins manage people and classes, lecturers schedule lessons and
record attendance and grades, and students follow their schedule, grades and attendance.

**Stack:** React 19 + React Router + Vite · Node.js + Express 5 · MongoDB + Mongoose · JWT in an httpOnly cookie

---

## What each role can do

| Role | Features |
|---|---|
| **Visitor** | Home, About, Contact Us form (saved as a *lead*), register (the account waits for approval) |
| **Admin** | Overview (counts, what needs attention, how each class is doing) · approve registrations and choose the role · add, edit, deactivate and reactivate students and lecturers · create classes, assign a lecturer, add and remove students, archive · handle leads |
| **Lecturer** | My classes · schedule lessons and exams, edit them (the change history is kept), cancel and restore · take attendance · give exam grades · class report (attendance % and average per student) |
| **Student** | Schedule (upcoming / past, with cancelled and edited lessons marked) · my grades with an average · my attendance with a percentage |
| **Everyone logged in** | My profile: change name and password |

---

## Getting started

**You need:** Node.js 22 or newer, and MongoDB (installed locally, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster).

```bash
# 1. Install the client and the server
npm run install:all

# 2. Settings: copy the example and fill in MONGO_URI and JWT_SECRET
cp server/.env.example server/.env

# 3. Create the first admin
npm run create-admin --prefix server -- --name "Admin" --email admin@naya.com --password "a-strong-password"

# 4. (Optional) fill the database with demo data
npm run seed-demo --prefix server

# 5. Run the client (http://localhost:3000) and the server (http://localhost:5000) together
npm run dev
```

### Demo data

`seed-demo` creates 3 admins, 4 lecturers, 4 classes, 50 students (2 of them deactivated),
lessons and exams in the past and the future (some edited or cancelled), attendance, grades,
3 pending registrations and 10 leads. Every demo user's password is **`demo1234`**:

| Role | Log in as |
|---|---|
| Admin | `admin1@naya.demo` |
| Lecturer | `lecturer1@naya.demo` … `lecturer4@naya.demo` |
| Student | `student1@naya.demo` … `student48@naya.demo` |

Demo data is recognised by its `@naya.demo` emails and class names, so
`npm run seed-demo --prefix server -- --reset` replaces it without touching real data.
It only runs when `NODE_ENV=development`.

---

## Scripts

Run from the project root.

| Command | What it does |
|---|---|
| `npm run dev` | Client and server together, both reload on every change |
| `npm test` | API tests (an in-memory MongoDB is started for them, no setup needed) |
| `npm run lint` | ESLint on the client, the server and the tests |
| `npm run build` | Builds the client into `dist/` |
| `npm start` | Starts the server. With `NODE_ENV=production` it also serves `dist/` |
| `npm run create-admin --prefix server -- --email … --password …` | Creates an admin, or makes an existing user an admin |
| `npm run seed-demo --prefix server [-- --reset]` | Adds (or replaces) the demo data |

---

## Project structure

```
├── src/                      React client
│   ├── api/client.js         fetch wrapper: JSON, cookie, errors
│   ├── context/              AuthContext - the logged-in user
│   ├── hooks/                useFetch (GET + loading/error), useAction (POST/PATCH/DELETE + busy/error)
│   ├── components/           Header, ProtectedRoute, TabsLayout, LessonStatus
│   ├── pages/<Area>/<Page>/  Page.jsx (what it looks like) + usePage.js (its state and logic)
│   └── utils/                formatting, validation and report helpers
├── server/
│   ├── src/
│   │   ├── routes/           URL -> controller, plus the login/role guard for each area
│   │   ├── controllers/      HTTP only: read the request, call a service, send the answer, log the action
│   │   ├── services/         the rules and the database work (no req / res)
│   │   ├── models/           Mongoose schemas: User, Class, Lesson, Attendance, Grade, Lead
│   │   ├── middleware/       auth, request logging, rate limits, errors, serving the client in production
│   │   ├── utils/            logger, token cookie, errors
│   │   └── scripts/          create-admin, seed-demo
│   └── test/                 API tests (node:test + supertest + mongodb-memory-server)
└── .github/workflows/ci.yml  lint + build + tests on every push and pull request
```

---

## How it works

### Layers

```
Browser ── /api/... ──> route ──> requireAuth ──> requireRole ──> controller ──> service ──> model ──> MongoDB
                                  (cookie -> user)  (area's role)   (HTTP)        (rules)     (schema)
```

| Layer | Its job | Example |
|---|---|---|
| **route** | Which URL goes to which controller, and the guard for the whole area | `router.patch('/users/:id/deactivate', deactivateUser)` |
| **controller** | Read `req` (params, body, query, the user), call one service function, choose the status code and the JSON, set cookies, log the action | `const user = await userService.deactivateUser(req.params.id)` → `res.json({ user })` |
| **service** | The rules and the database work. Takes plain values, never `req` / `res`, so scripts and tests can call it directly. Breaks a rule → throws `httpError(message, status)` | "only an active user can be deactivated" |
| **model** | The shape of the data and its validation (Mongoose schema) | name 2-50 characters, password hashed before saving |

One service per area: `authService`, `userService`, `classService`, `leadService`, `overviewService`
(admin), `lecturerService`, `studentService`, plus `statsService` (the report numbers, shared by the
lecturer report and the admin overview). Express 5 sends any error a service throws to the error
handler, so controllers don't need `try / catch`.

### Requests and permissions

- **Every area has one guard** at the top of its router: `/api/admin` is admins only,
  `/api/lecturer` lecturers only, `/api/student` students only.
- **Ownership is checked in the service.** A lecturer only reaches classes where they are the
  lecturer (anything else is a 404), and attendance or grades can only be saved for active students
  of that class. Students only ever get data for `req.user`.
- The client's `ProtectedRoute` only decides what to *show*. The server checks every request again.

### Login

- `POST /api/auth/login` puts a signed JWT in an **httpOnly, SameSite=Lax** cookie (also `Secure` in
  production). JavaScript can't read it, so an XSS bug can't steal it, and it isn't sent on
  cross-site POSTs.
- `requireAuth` **loads the user from the database on every request**, so deactivating a user or
  changing their role takes effect at once. It also rejects tokens issued before the user's last
  password change, so changing a password (or an admin resetting it) logs out the user's other devices.
- New registrations are **pending** until an admin approves them and chooses the role.
  Nobody can set their own role or status.

### Nothing that matters is ever deleted

| Instead of deleting… | …it is | Effect |
|---|---|---|
| a lesson | **cancelled** (`cancelledAt`) | Stays in the schedule marked *Cancelled*; its attendance and grades stop counting. Can be restored. |
| a student / lecturer | **deactivated** (`status: inactive`) | Can't log in, hidden from rosters; classes, grades and attendance are kept. Can be reactivated. |
| a class | **archived** (`archivedAt`) | Hidden from its lecturer and the schedule; students still see its grades. Can be restored. |

Real deletes are only possible where nothing is lost: rejecting a pending registration, a class
with no lessons yet, and leads. Because of this, no admin action needs a multi-step delete (or a
transaction).

Edited lessons keep their previous values (`previous`, `editedAt`), so students see
"Edited - was Sun 15/11 09:00–12:00".

### Data model

```
User ──< Class.students         Class ──< Lesson ──< Attendance (one per student per lesson)
User ──  Class.lecturer                          └──< Grade      (one per student per exam)
Lead (Contact Us messages, on their own)
```

Lesson dates and times are stored as plain text (`"2026-11-29"`, `"09:30"`), so they never move
because of time zones, and they still sort correctly.

### Logging

The server logs with [pino](https://getpino.io) (`server/src/utils/logger.js`), never `console.log`.
The CLI scripts (`create-admin`, `seed-demo`) are the exception: they print for a person.

- **One line per request**, written when it finishes: method, URL, status, duration, the logged-in
  user, and a request id. The id is also sent back as the `X-Request-Id` header, so a bug report
  can be matched to its log lines. 4xx answers are warnings, 5xx are errors with the stack trace.
  Health checks and static files are skipped.
- **Audit lines** for actions that matter, each with an `event` field and the user who did it:
  logins (also failed ones, with the email), registrations, password changes, every admin change
  to users and classes, cancelled lessons, saved attendance and grades, and rate-limit hits.
- **Never logged:** cookies, tokens, passwords, request bodies and headers. Fields named
  `password`, `token` and so on are also replaced with `[hidden]` if they ever get logged by mistake.
- **Format:** readable, colored lines in development, one JSON object per line in production
  (hosting log viewers can search them, e.g. `event = "user.deactivated"`), nothing during tests.
  Set the level with `LOG_LEVEL`.

```
[13:48:35] WARN: Login failed {"event":"auth.login_failed","email":"admin1@naya.demo","reason":"Invalid email or password"}
[13:48:36] INFO: Class archived {"userId":"6b0c…05af","role":"admin","event":"class.archived","classId":"6b0c…05ed"}
[13:48:36] INFO: POST /api/admin/classes/6b0c…05ed/archive 200 22ms {"userId":"6b0c…05af","role":"admin"}
```

In code: `logger.info({ classId }, 'Class archived')` (fields first, then the message), or
`req.log.info(...)` inside a request, which adds the request id and the user automatically.

### Security

- Passwords hashed with bcrypt and never returned by the API. At least 8 characters.
- Rate limits: 10 failed logins (or wrong current passwords) per 15 minutes, 10 registrations per
  hour, and 5 Contact Us messages per 15 minutes, per IP.
- `helmet` security headers (Content-Security-Policy, no framing, no MIME sniffing, HSTS).
- Only the allowed fields are taken from request bodies, so a client can't set `role`, `status`,
  `handled` or a lesson's `class`.
- In production the server refuses to start with a weak `JWT_SECRET`, hides internal error details,
  and refuses the demo seed.
- The same message for "no such email" and "wrong password".

---

## API

All responses are JSON. Errors look like `{ "error": "message" }`.

| Method | URL | Who | What |
|---|---|---|---|
| GET | `/api/health` | anyone | Server and database status |
| POST | `/api/auth/register` | anyone | `{ name, email, password }` - creates a pending account |
| POST | `/api/auth/login` | anyone | `{ email, password }` - sets the login cookie |
| POST | `/api/auth/logout` | anyone | Clears the cookie |
| GET / PATCH | `/api/auth/me` | logged in | My account / change my name `{ name }` |
| POST | `/api/auth/change-password` | logged in | `{ currentPassword, newPassword }` |
| POST | `/api/leads` | anyone | Contact Us `{ name, email, message }` |
| GET | `/api/admin/overview` | admin | Counts, what needs attention, per-class figures |
| GET / POST | `/api/admin/users` | admin | List (`?role=student\|lecturer&status=pending\|active\|inactive`) / create |
| PATCH | `/api/admin/users/:id` | admin | Edit name, email, password |
| PATCH | `/api/admin/users/:id/approve` | admin | Approve a registration `{ role }` |
| PATCH | `/api/admin/users/:id/deactivate` · `/reactivate` | admin | |
| DELETE | `/api/admin/users/:id` | admin | Reject a pending registration |
| GET / POST | `/api/admin/classes` | admin | List / create `{ name, lecturer? }` |
| PATCH / DELETE | `/api/admin/classes/:id` | admin | Rename or change lecturer / delete (only without lessons) |
| POST | `/api/admin/classes/:id/archive` · `/restore` | admin | |
| POST / DELETE | `/api/admin/classes/:id/students[/:studentId]` | admin | Add `{ studentId }` / remove a student |
| GET · PATCH · DELETE | `/api/admin/leads[/:id]` | admin | List / mark `{ handled }` / delete |
| GET | `/api/lecturer/classes[/:id]` | lecturer | My classes / one class with its students |
| GET | `/api/lecturer/classes/:id/report` | lecturer | Attendance and average per student |
| GET / POST | `/api/lecturer/classes/:id/lessons` | lecturer | List / schedule `{ title, type, date, startTime, endTime }` |
| PATCH | `/api/lecturer/lessons/:id` | lecturer | Edit a lesson |
| POST | `/api/lecturer/lessons/:id/cancel` · `/restore` | lecturer | |
| GET / PUT | `/api/lecturer/lessons/:id/attendance` | lecturer | `{ records: [{ student, status: present\|late\|absent\|null }] }` |
| GET / PUT | `/api/lecturer/lessons/:id/grades` | lecturer | Exams only, `{ records: [{ student, score: 0-100\|null }] }` |
| GET | `/api/student/lessons` · `/grades` · `/attendance` | student | My schedule, grades, attendance |

---

## Tests

```bash
npm test
```

The API tests start the Express app in memory and send it real HTTP requests (supertest). Every
test file gets its own in-memory MongoDB, emptied before each test, so the tests never touch a real
database. They cover:

- **Permissions:** every role against every area; a lecturer against another lecturer's class
  (every route); a student only seeing their own data; admins not being able to manage admins
- **Auth:** registration, login, the cookie flags, pending and deactivated users, forged tokens,
  sessions ending after a password change
- **Lecturer workflows:** lesson validation and history, cancel/restore, attendance and grade rules,
  the class report
- **Admin workflows:** approval, deactivate/reactivate, archive/restore, delete rules, overview
- **Rate limits** and **logging** (what is logged, and that secrets never are)

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs lint, the build and the tests on
every push to `main` / `dev` and on every pull request.

---

## Deployment

In production a single Node server serves both the API (`/api/...`) and the built React app
(every other URL), so the client and the API share one origin and no CORS setup is needed.

**Any Node host works.** Example with [Render](https://render.com) + MongoDB Atlas:

1. Create a free MongoDB Atlas cluster and a database user. Under *Network Access*, allow
   the host's IPs (or `0.0.0.0/0`). Copy the connection string.
2. Create a Render **Web Service** from the GitHub repository:
   - **Build command:** `npm ci --include=dev && npm ci --prefix server --omit=dev && npm run build`
   - **Start command:** `npm start`
3. Set the environment variables:

   | Variable | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGO_URI` | the Atlas connection string |
   | `JWT_SECRET` | 32+ random characters: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `TRUST_PROXY` | `1` (Render is a reverse proxy; the rate limits need the real visitor IP) |
   | `LOG_LEVEL` | optional, `info` by default |

   `PORT` is set by Render. `JWT_EXPIRES_IN` (default `7d`) is optional.
4. After the first deploy, create the admin from Render's *Shell*:
   `npm run create-admin --prefix server -- --email you@example.com --password "a-strong-password"`

`--include=dev` is needed because Vite (a dev dependency) builds the client, and with
`NODE_ENV=production` npm would otherwise skip it.

To try production mode on your own computer: `npm run build`, set `NODE_ENV=production` and a
strong `JWT_SECRET` in `server/.env`, then `npm start` and open http://localhost:5000.
Over plain `http://` the browser refuses the `Secure` login cookie, so login only works when
served over HTTPS (except on `localhost` in Chrome and Firefox).

---

## Known limitations and ideas

- No "forgot password" email: an admin resets the password from *Students & Lecturers*.
- Lists aren't paginated. Fine for a college of a few hundred people.
- The Contact Us page shows placeholder contact details.
- Rate-limit counters are kept in memory, so they reset when the server restarts and aren't shared
  between several server instances.
- Ideas: email notifications (approval, cancelled lessons), CSV export of grades, Hebrew / RTL.
