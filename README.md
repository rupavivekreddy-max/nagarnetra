# 👁️ NagarNetra — *The city's eyes, powered by citizens*

A crowdsourced civic issue reporting & resolution platform.
Citizens report problems (potholes, garbage, broken streetlights, leaks…) with a photo and GPS location,
smart triage sorts and prioritises them, admins dispatch them to field officers, and officers resolve them.

**No Firebase. No cloud account. No API keys.** It uses a built-in SQLite database that creates itself on first run.

---

## 🚀 Run it (3 commands)

You need **Node.js 20.9 or newer** (Node 22 LTS recommended). Check with `node -v`.

```bash
npm install
npm run dev
```

Open **http://localhost:3000**. That's it.

The first start creates `data/nagarnetra.db` and fills it with demo data.

### Demo accounts (password for all: `password123`)

| Role | Email | Lands on |
|---|---|---|
| Citizen | `citizen@nagarnetra.in` | Citizen dashboard |
| Admin | `admin@nagarnetra.in` | Command & Dispatch Center |
| Officer (Roads) | `officer@nagarnetra.in` | Officer task list |
| Officer (Sanitation) | `sanitation@nagarnetra.in` | Officer task list |
| Officer (Electrical) | `electrical@nagarnetra.in` | Officer task list |

The login page has one-click **demo buttons** for citizen, admin and officer.

### Reset the database

```bash
npm run reset-db     # deletes ./data — fresh demo data is created on next start
```

---

## 🎤 Demo flow for judges (2 minutes)

1. **Citizen** → *Report Issue* → type "Deep pothole near school, kids nearly had an accident", add a photo, submit.
   - The app auto-detects category **Pothole**, severity **High**, a priority score, and the department.
   - Because a pothole is already open within 150 m, it's flagged **⚠️ Duplicate**.
2. **Admin** → sees it at the top (sorted by priority) and on the live map → assigns it to *Ravi Teja (Roads)*.
3. **Officer** → gets a notification → *Mark In Progress* → *Mark Resolved*.
4. **Citizen** → status shows **Resolved** and they received notifications at each step.
5. **Admin → Analytics** → live charts by status, category and severity.

---

## ✨ Features

- **Three roles**: Citizen, Field Officer, Admin (role-based pages)
- **Report with photo + GPS** (photos are saved in `data/uploads`)
- **Smart triage (free, offline)**: keyword engine picks category, severity, priority score and department
  - Optional: put an `OPENAI_API_KEY` in `.env.local` to use GPT-4o-mini instead
- **Duplicate detection**: same category + still open + within 150 m
- **Officer dispatch** with automatic **notifications** to officer and citizen
- **Live map** (OpenStreetMap + Leaflet)
- **Analytics hub** with a JSON endpoint you can plug into Power BI / Excel
- **Light / Dark mode**
- **Secure passwords**: hashed with scrypt, never sent to the browser; public sign-up can't create admin accounts

---

## 🏗️ Architecture

```
 Browser (Next.js 16 + React 19 + Tailwind)
        │  fetch("/api/...")
        ▼
 Next.js API routes  (app/api/*)
        │  lib/triage.ts  → smart triage + duplicate check
        ▼
 SQLite (better-sqlite3)  →  data/nagarnetra.db
                              data/uploads/  (photos)
```

One app, one command — the frontend and backend run together.

### Database tables

| Table | Main columns |
|---|---|
| `users` | uid, fullName, email, passwordHash, role, department |
| `complaints` | id, title, description, category, severity, status, imageUrl, userId, assignedTo, assignedToName, priorityScore, isDuplicate, latitude, longitude, ai* fields, createdAt |
| `notifications` | id, userId, complaintId, message, read, createdAt |

Schema + demo data: [`lib/db.ts`](lib/db.ts). To look inside the database, open `data/nagarnetra.db`
with the free **DB Browser for SQLite** app or the **SQLite Viewer** VS Code extension.

### API

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create citizen/officer account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/users?role=officer` | List officers |
| GET | `/api/complaints` | All complaints (`?userId=` / `?assignedTo=&active=1` filters) |
| POST | `/api/complaints` | Create (runs triage + duplicate check) |
| GET / PATCH / DELETE | `/api/complaints/:id` | Read / update / delete one |
| POST | `/api/complaints/:id/assign` | Assign to officer (+ notifications) |
| GET | `/api/notifications?userId=` | A user's notifications |
| GET | `/api/analytics` | Live stats |
| POST | `/api/upload` | Upload a photo |
| GET | `/api/health` | Health check |

---

## 📁 Folder structure

```
nagarnetra/
├── app/
│   ├── api/                 # Backend (API routes)
│   ├── admin/               # Admin dashboard + analytics
│   ├── officer/             # Officer dashboard
│   ├── complaints/          # List, new, details, edit
│   ├── dashboard/           # Citizen dashboard
│   ├── login/ register/
│   └── page.tsx             # Landing page
├── components/              # Navbar, map, complaint cards/forms
├── config/app.ts            # ← App name lives here (change once, changes everywhere)
├── context/                 # Auth + theme
├── lib/
│   ├── db.ts                # SQLite setup, tables, demo data
│   └── triage.ts            # Smart triage + duplicate distance check
├── services/                # Browser → API helpers
└── data/                    # Created automatically (database + photos), not committed
```

---

## ☁️ Deploy (optional)

**Render (free):** push to GitHub → New → Blueprint → pick the repo (uses `render.yaml`).
On the free plan the database resets when the app restarts, and demo data is re-created automatically.
For a hackathon, running on your laptop with `npm run build && npm start` is the most reliable option.

---

## 🛠️ Troubleshooting

- **`better-sqlite3` install error on Windows** → use Node 22 LTS (it has ready-made binaries). Delete `node_modules` and run `npm install` again.
- **Map is blank** → the map tiles need internet. Everything else works offline.
- **Want fresh data** → `npm run reset-db`.
- **Log in shows nothing after a reset** → click *Sign Out* (the browser still remembers the old login).

---

## 📄 License

MIT
