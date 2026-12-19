# StudyDeck API

The backend for **StudyDeck**, my coursework tracker app. It's built with Node.js, Express 5, PostgreSQL and Prisma, following the MyTasksAPI approach from class.

- Users register and log in. Passwords are hashed with **bcrypt**, and login returns a **JWT**.
- Each user's coursework (assignments, quizzes, projects, exams) is stored in PostgreSQL.
- Every request body is validated with **Zod** on the server.
- Users can only see and change **their own** coursework.

The mobile app is in a separate repository: **StudyDeck** (`https://github.com/jinanmokdad/StudyDeck`).

## Requirements

- Node.js 22.6 or newer (Node 24 recommended, as in class). The npm scripts use `--experimental-strip-types`, so Node can load the generated Prisma Client (`.ts` files) on Node 22.
- A PostgreSQL database. I used **Supabase**, as in class.

## Setup

```bash
npm install
cp .env.example .env        # Windows PowerShell: copy .env.example .env
```

Open `.env` and fill in:

| Variable | What to put |
|---|---|
| `DATABASE_URL` | Supabase → your project → **Connect** → **Session pooler** connection string (port **5432**), with your database password in it. If the password has special characters, URL-encode them. |
| `JWT_SECRET` | A long random string. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | How long a login lasts, e.g. `12h` |
| `PORT` | `3000` |

`.env` is in `.gitignore`, so the real credentials never go to GitHub.

## Prepare the database and generate the Prisma Client

```bash
npx prisma db push      # creates the User and Coursework tables from prisma/schema.prisma
npx prisma generate     # generates the Prisma Client into ./generated/prisma
```

The same commands are available as `npm run db:push` and `npm run db:generate`. Run `npx prisma generate` again whenever `schema.prisma` changes. The `generated/` folder is not committed.

## Create test accounts (optional)

```bash
npm run seed
```

This creates two accounts with sample coursework:

| Email | Password |
|---|---|
| `student@studydeck.com` | `study2026` |
| `maya@studydeck.com` | `study2026` |

Running it again resets only these two accounts. You can also create accounts from the app's **Create account** screen.

## Start the API

```bash
npm run dev     # restarts automatically when a file changes
# or
npm start
```

The API runs on `http://localhost:3000` and listens on all network interfaces, so a phone on the same Wi-Fi can reach it at `http://<your computer's IP>:3000`. Open `http://localhost:3000/` in a browser to check: it answers `{"message":"StudyDeck API is running!"}`.

## API endpoints

All responses are JSON. Errors always look like `{ "error": "message" }`; validation errors also include `"details": { "field": "message" }`.

| Method | Path | Auth | What it does | Success |
|---|---|---|---|---|
| `GET` | `/` | No | Health check | 200 |
| `POST` | `/users` | No | Register `{ name, email, password }` | 201 user (no password) |
| `POST` | `/auth` | No | Log in `{ email, password }` | 200 `{ token, user }` |
| `GET` | `/users/me` | **Bearer token** | The logged-in user's profile | 200 |
| `GET` | `/coursework` | **Bearer token** | The logged-in user's coursework, earliest due date first. Optional `?search=` (title or course) and `?status=TODO\|IN_PROGRESS\|DONE` | 200 array |
| `GET` | `/coursework/:id` | **Bearer token** | One item, if it's yours | 200 |
| `POST` | `/coursework` | **Bearer token** | Create `{ title, course, type, dueDate, weight, status?, notes? }` | 201 |
| `PATCH` | `/coursework/:id` | **Bearer token** | Update any of those fields (at least one), if it's yours | 200 |
| `DELETE` | `/coursework/:id` | **Bearer token** | Delete, if it's yours | 204 |

Protected routes need the header `Authorization: Bearer <token>`.

**Field rules (Zod, `lib/coursework.js`):**
- `title` and `course`: required, 1–80 characters
- `type`: `ASSIGNMENT`, `QUIZ`, `PROJECT` or `EXAM`
- `dueDate`: a real date in `YYYY-MM-DD` format
- `weight`: a number from 0 to 100
- `status`: `TODO` (default), `IN_PROGRESS` or `DONE`
- `notes`: up to 300 characters
- Unknown fields (for example `userId`) are rejected.

**Status codes used:**

| Code | When |
|---|---|
| 400 | Invalid input, invalid JSON, invalid ID |
| 401 | Missing, invalid or expired token; wrong email or password |
| 403 | The coursework belongs to another user |
| 404 | The coursework or route doesn't exist |
| 409 | Email already registered, or the same title already exists in that course for this user |
| 500 | Unexpected error (logged on the server; no details are sent to the client) |

## How permissions work

1. `middleware/auth.js` (`requireAuth`) runs before every `/coursework` route. It reads the `Authorization: Bearer <token>` header, verifies the JWT with `JWT_SECRET` (signature and expiry), loads the user from the database and puts it in `req.user`.
2. `GET /coursework` only returns rows `where: { userId: req.user.id }`.
3. `POST /coursework` takes the owner from `req.user.id`, never from the request body.
4. `GET`, `PATCH` and `DELETE /coursework/:id` call `findOwnedCoursework()` in `routes/coursework.js`. It answers **404** if the item doesn't exist and **403** if `item.userId !== req.user.id`. Changing the ID in the URL is therefore not enough to touch someone else's data.

To see it in action (with the API running and the seed accounts created):

```bash
npm run demo:ownership
```

It logs in as both seed users, and Maya tries to read, edit and delete one of Jinan's items. Each attempt gets `403`, and a request without a token gets `401`.

## Database

`prisma/schema.prisma` has two models: **User** (unique `email`, `passwordHash`) and **Coursework**. Each Coursework has a required `userId` that references `User.id`: one user has many coursework items, and deleting a user deletes their coursework (`onDelete: Cascade`). `@@unique([userId, title, course])` stops one user from adding the same item twice. `type` and `status` are enums, and `dueDate` is a `DATE` column.

![Database diagram](docs/database-diagram.png)

## Project structure

```
server.js                Express app: middleware, routes, error handler
routes/
  users.js               POST /users (register), GET /users/me
  auth.js                POST /auth (login → JWT)
  coursework.js          CRUD with ownership checks
middleware/
  auth.js                requireAuth: verifies the Bearer token
  validation.js          validate(schema): Zod check of req.body
  errorHandler.js        JSON errors (400, 404, 409, 413, 500)
lib/
  prismaClient.js        shared Prisma Client (pg adapter)
  tokens.js              createToken / verifyToken (JWT)
  coursework.js          Zod schemas + response format for coursework
prisma/
  schema.prisma          User and Coursework models
  seed.js                two test accounts
scripts/
  ownership-demo.js      shows the 403 for another user's item
prisma.config.js         Prisma CLI config (reads DATABASE_URL)
.env.example             placeholders for the required settings
```

## Sharing

Include the source files, the `prisma` folder, `prisma.config.js`, `.env.example`, `package.json` and `package-lock.json`. Leave out `.env`, `node_modules`, `generated` and `.git`.
