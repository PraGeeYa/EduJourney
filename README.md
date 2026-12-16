# EduJourney – Smart Classroom & Student Development System

*One Teacher. Three Years. Every Child's Journey.*

A private, teacher-only web app for one class teacher who manages the same students from **Grade 3 → Grade 4 → Grade 5**.

**Tech stack:** React 18 + Vite + Tailwind CSS (frontend) · Node.js + Express (backend) · MongoDB Atlas + Mongoose (database)

---

## 1. What you need to install (one time)

| Software | Download | Notes |
|---|---|---|
| **Node.js 20 or newer (LTS)** | https://nodejs.org | Tick "Add to PATH" during setup |
| **MongoDB Atlas** (free cloud database) | https://cloud.mongodb.com | Or install MongoDB Community Server locally |
| **VS Code** | https://code.visualstudio.com | Open this folder in VS Code |

Check in a VS Code terminal (**Terminal → New Terminal**):

```bash
node -v
npm -v
```

## 2. First-time setup

Open the folder `E:\Smart classroom` in VS Code, then in the terminal:

```bash
# 1) Install all packages (root + backend + frontend)
npm run install:all
```

**2) Connect MongoDB** – open `backend/.env` and check this line:

```
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/edujourney_db?retryWrites=true&w=majority&appName=Cluster0
```

- The word after `.net/` is the **database name**. Keep `edujourney_db` so this app never mixes with your other projects' data.
- In MongoDB Atlas → **Network Access**, add your current IP address (or `0.0.0.0/0` while developing).
- In Atlas → **Database Access**, the user must have *read and write* permission.
- If the password has special characters like `@ : / ? #`, write them URL-encoded (e.g. `@` → `%40`).

While you are in `backend/.env`, also note (or change):

- `TEACHER_EMAIL` / `TEACHER_PASSWORD` – your first login
- `RECOVERY_KEY` – used on the **Forgot password** page. Keep it secret and safe.
- `START_YEAR` / `START_GRADE` – the first academic year (e.g. 2027, Grade 3)

```bash
# 3) Create the collections, indexes, teacher account and first academic year
npm run db:setup

# 4) (Optional) Add 35 FICTIONAL demo students to explore the system
npm run db:demo
```

> Tip: try the demo data first. When you are ready to enter real students, run
> `npm run db:reset` (type `YES`) to delete everything and start with an empty database.

## 3. Run the website

```bash
npm run dev
```

- Website: **http://localhost:5173**
- API: http://localhost:5000

Log in with the `TEACHER_EMAIL` and `TEACHER_PASSWORD` from `backend/.env`
(default: `teacher@edujourney.lk` / `Teacher@123`). **Change the password in Settings after your first login.**

### Register your own teacher account

On the login page click **Create a teacher account**. Enter your name, email and a password
(8+ characters, letters and numbers) and the **admin secret key** (`ADMIN_SECRET_KEY` in `backend/.env`).
You are logged in straight away. The admin key stops anyone else who opens the site from creating an account.
All teacher accounts see the same classroom.

### Run as a single app (production mode)

```bash
npm run build     # builds the React app into frontend/dist
npm start         # serves everything from http://localhost:5000
```

---

## 4. Features

The whole website opens in **Sinhala**. The **සිං / EN** button at the top (and on the login page) switches to English.
To change any Sinhala word, edit `frontend/src/i18n/translations.js`.

| Page | What the teacher can do |
|---|---|
| **මුල් පිටුව – Dashboard** | Students, present/absent today, class average, charts, quick actions, reminders (birthdays, missing marks, meetings), students who need support / improving / declining |
| **සිසුන් – Students** | Add, edit, search, archive; photo; Excel import/export. Each student's profile has tabs for marks, **skills, strengths & plans, behaviour, achievements**, portfolio, parent meetings and private notes |
| **පාඩම් සටහන් – Lesson Plans** | බහුතල පාඩම් සටහන in the same format as the paper book, live preview, copy to a new date, print one plan or a whole book with its cover |
| **විභාග සහ ලකුණු – Exams & Marks** | Exams per term, spreadsheet-style marks entry, totals, averages, ranks, Excel import/export, PDF result sheet |
| **පැමිණීම – Attendance** | Daily register, monthly summary, Excel register |
| **ශිෂ්‍යත්ව සූදානම – Scholarship** | Grade 5 practice papers (Paper I + II), ranks, cut-off, progress chart |
| **ප්‍රගති විශ්ලේෂණය – Progress** | Grade 3 → 5 trends, subject averages by grade, compare one student across the years |
| **දෙමාපිය තොරතුරු – Parents** | Guardian contact list (click to call), parent meeting records |
| **වාර්තා – Reports** | Report cards (PDF, in English), class result sheet, attendance register, student list |
| **Academic Years / Grade Promotion / Student Archive** | Move the batch Grade 3 → 4 → 5, keep every year's records, archive the batch at the end |
| **සැකසුම් – Settings** | School name, subjects, skills, pass mark, profile, password, language |
| **උපස්ථ – Backup & Restore** | One-click backup of all data and full restore |

## 5. Security

- Single teacher login, passwords hashed with bcrypt, JWT sessions (8 hours)
- Login rate limiting (20 attempts / 15 min)
- All API routes require login; photos and files are **not** public – served only to the logged-in teacher
- Student files stored in `backend/uploads` (private)
- Password recovery uses a secret `RECOVERY_KEY` (or `ADMIN_SECRET_KEY`) that only exists in the server's `.env`

**Backups:** download a backup every week from *Backup & Restore* (backups from the old PostgreSQL version can also be restored) and also copy the
`backend/uploads` folder (photos and portfolio files). Keep copies on a USB drive or cloud storage.
This app holds children's personal information – keep the computer password-protected.

## 6. Project structure

```
Smart classroom/
├── package.json              ← root scripts (install:all, dev, db:setup …)
├── backend/
│   ├── .env                  ← your settings (database, secrets)
│   ├── uploads/              ← private photos & files
│   └── src/
│       ├── server.js         ← Express app & routes
│       ├── models/index.js   ← all MongoDB collections (Mongoose schemas)
│       ├── db/
│       │   ├── connection.js ← connects using MONGO_URI
│       │   ├── setup.js      ← npm run db:setup
│       │   ├── seedDemo.js   ← npm run db:demo
│       │   └── reset.js      ← npm run db:reset
│       ├── middleware/       ← auth (JWT), error handling
│       ├── routes/           ← auth, students, exams, attendance, homework,
│       │                       scholarship, skills, dashboard, analytics,
│       │                       reports (PDF/Excel), years/promotion, system (settings, backup)
│       └── utils/            ← generic CRUD router, uploads, helpers
└── frontend/
    ├── index.html
    ├── tailwind.config.js
    ├── vite.config.js        ← proxies /api to the backend
    └── src/
        ├── App.jsx           ← routes
        ├── api/client.js     ← axios + auth token
        ├── context/          ← login state, academic year, settings, language
        ├── i18n/             ← English & Sinhala labels
        ├── components/       ← Layout (sidebar/topbar), UI kit, CrudPage
        └── pages/            ← one file per screen
```

## 7. Troubleshooting

| Problem | Fix |
|---|---|
| `bad auth : authentication failed` | Wrong username/password in `MONGO_URI` (Atlas → Database Access) |
| `Could not connect to any servers` / timeout | Your IP is not allowed – Atlas → Network Access → *Add current IP address* |
| `querySrv ENOTFOUND` | No internet, or the cluster address in `MONGO_URI` is wrong |
| `'concurrently' is not recognized` | Run `npm run install:all` first |
| Port 5000 or 5173 already in use | Change `PORT` in `backend/.env` (and the proxy in `frontend/vite.config.js`) |
| Forgot password | Use *Forgot password?* on the login page with your `RECOVERY_KEY` |
| Sinhala letters look wrong | Run `npm run install:all` again – the Sinhala font is installed with the frontend packages |

## 8. Ideas for later

- Deploy online (e.g. Render / Railway) with HTTPS – the database is already in the cloud (Atlas)
- Email password recovery
- Automatic scheduled backups
