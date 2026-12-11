/**
 * NagarNetra — built-in SQLite database (no cloud account, no keys).
 *
 * The database file is created automatically at  ./data/nagarnetra.db
 * the first time the app starts, and is filled with demo data.
 * To reset everything: stop the app, delete the "data" folder, start again.
 */
import Database from "better-sqlite3";
import crypto from "crypto";
import fs from "fs";
import path from "path";

export const DATA_DIR = path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "nagarnetra.db");

// Re-use one connection across hot reloads in dev
const globalForDb = globalThis as unknown as { __nnDb?: Database.Database };

export function getDb(): Database.Database {
  if (globalForDb.__nnDb) return globalForDb.__nnDb;

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const db = new Database(DB_FILE);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  createTables(db);
  seedIfEmpty(db);

  globalForDb.__nnDb = db;
  return db;
}

/* ------------------------------------------------------------------ */
/* Schema                                                              */
/* ------------------------------------------------------------------ */
function createTables(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      uid           TEXT PRIMARY KEY,
      fullName      TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      passwordHash  TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'citizen',   -- citizen | officer | admin
      department    TEXT,
      phone         TEXT,
      createdAt     TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id                  TEXT PRIMARY KEY,
      title               TEXT NOT NULL,
      description         TEXT NOT NULL,
      category            TEXT NOT NULL,
      severity            TEXT NOT NULL,
      status              TEXT NOT NULL DEFAULT 'Pending',
      imageUrl            TEXT,
      userId              TEXT NOT NULL,
      assignedTo          TEXT,          -- officer uid
      assignedToName      TEXT,          -- officer name (for display)
      department          TEXT,
      recommendedOfficer  TEXT,
      priorityScore       INTEGER,
      isDuplicate         INTEGER DEFAULT 0,
      latitude            REAL NOT NULL,
      longitude           REAL NOT NULL,
      aiCategory          TEXT,
      aiSeverity          TEXT,
      aiConfidence        REAL,
      aiSummary           TEXT,
      createdAt           TEXT NOT NULL,
      updatedAt           TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id           TEXT PRIMARY KEY,
      userId       TEXT NOT NULL,
      complaintId  TEXT,
      message      TEXT NOT NULL,
      read         INTEGER DEFAULT 0,
      createdAt    TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_complaints_user     ON complaints(userId);
    CREATE INDEX IF NOT EXISTS idx_complaints_assigned ON complaints(assignedTo);
    CREATE INDEX IF NOT EXISTS idx_notif_user          ON notifications(userId);
  `);
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
export const newId = (prefix: string) =>
  `${prefix}_${crypto.randomBytes(6).toString("hex")}`;

export const now = () => new Date().toISOString();

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(password, salt, 64);
  const real = Buffer.from(hash, "hex");
  return real.length === test.length && crypto.timingSafeEqual(real, test);
}

/** Never send passwordHash to the browser */
export function publicUser(row: any) {
  if (!row) return null;
  const { passwordHash, ...rest } = row;
  return rest;
}

/** Convert a DB row into the Complaint shape the UI expects */
export function rowToComplaint(row: any) {
  if (!row) return null;
  const { latitude, longitude, isDuplicate, ...rest } = row;
  return {
    ...rest,
    isDuplicate: Boolean(isDuplicate),
    location: { latitude, longitude },
  };
}

/* ------------------------------------------------------------------ */
/* Demo data — inserted only when the database is brand new            */
/* ------------------------------------------------------------------ */
function seedIfEmpty(db: Database.Database) {
  const count = db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number };
  if (count.n > 0) return;

  const pw = hashPassword("password123");
  const t = now();
  const addUser = db.prepare(
    `INSERT INTO users (uid, fullName, email, passwordHash, role, department, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  const users: [string, string, string, string, string | null][] = [
    ["u_citizen", "Demo Citizen", "citizen@nagarnetra.in", "citizen", null],
    ["u_admin", "City Administrator", "admin@nagarnetra.in", "admin", null],
    ["u_officer", "Ravi Teja (Roads)", "officer@nagarnetra.in", "officer", "Roads Department"],
    ["u_officer2", "Lakshmi Prasanna (Sanitation)", "sanitation@nagarnetra.in", "officer", "Sanitation Department"],
    ["u_officer3", "Suresh Varma (Electrical)", "electrical@nagarnetra.in", "officer", "Electrical Department"],
    ["u_officer4", "Anil Kumar (Water)", "water@nagarnetra.in", "officer", "Water Department"],
    ["u_officer5", "Priya Reddy (Drainage)", "drainage@nagarnetra.in", "officer", "Drainage Department"],
    ["u_officer6", "Kiran Rao (Traffic)", "traffic@nagarnetra.in", "officer", "Traffic Department"],
  ];

  const addComplaint = db.prepare(`
    INSERT INTO complaints (id, title, description, category, severity, status, userId,
      assignedTo, assignedToName, department, priorityScore, isDuplicate, latitude, longitude,
      aiCategory, aiSeverity, aiConfidence, aiSummary, createdAt, updatedAt)
    VALUES (@id, @title, @description, @category, @severity, @status, @userId,
      @assignedTo, @assignedToName, @department, @priorityScore, 0, @latitude, @longitude,
      @category, @severity, @aiConfidence, @aiSummary, @createdAt, @createdAt)
  `);

  const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();

  const complaints = [
    {
      id: "c_demo01", title: "Deep pothole on main road near bus stop",
      description: "Large pothole in the middle of the road causing two-wheelers to skid. Very dangerous at night.",
      category: "Pothole", severity: "High", status: "In Progress",
      assignedTo: "u_officer", assignedToName: "Ravi Teja (Roads)", department: "Roads Department",
      priorityScore: 92, latitude: 17.385, longitude: 78.4867, aiConfidence: 0.93,
      aiSummary: "Road hazard with high accident risk for two-wheelers.", createdAt: daysAgo(4),
    },
    {
      id: "c_demo02", title: "Garbage overflowing near market",
      description: "Garbage bin has not been cleared for five days. Bad smell and stray dogs around the area.",
      category: "Garbage", severity: "High", status: "Pending",
      assignedTo: null, assignedToName: null, department: "Sanitation Department",
      priorityScore: 85, latitude: 17.4399, longitude: 78.4983, aiConfidence: 0.9,
      aiSummary: "Uncollected waste creating a public-health risk.", createdAt: daysAgo(2),
    },
    {
      id: "c_demo03", title: "Streetlight not working in colony lane",
      description: "Streetlight pole number 14 has been off for a week. The lane is completely dark after 7pm.",
      category: "Streetlight", severity: "Medium", status: "Resolved",
      assignedTo: "u_officer3", assignedToName: "Suresh Varma (Electrical)", department: "Electrical Department",
      priorityScore: 60, latitude: 17.4239, longitude: 78.4738, aiConfidence: 0.88,
      aiSummary: "Broken streetlight reducing pedestrian safety at night.", createdAt: daysAgo(9),
    },
    {
      id: "c_demo04", title: "Drinking water pipe leaking",
      description: "Water pipeline is leaking continuously on the footpath and wasting a lot of drinking water.",
      category: "Water Leakage", severity: "Medium", status: "Assigned",
      assignedTo: "u_officer4", assignedToName: "Anil Kumar (Water)", department: "Water Department",
      priorityScore: 70, latitude: 17.4065, longitude: 78.4772, aiConfidence: 0.86,
      aiSummary: "Continuous water wastage from a damaged pipeline.", createdAt: daysAgo(1),
    },
    {
      id: "c_demo05", title: "Blocked drainage causing water logging",
      description: "Drain is blocked with plastic waste; road floods every time it rains.",
      category: "Drainage", severity: "High", status: "Pending",
      assignedTo: null, assignedToName: null, department: "Drainage Department",
      priorityScore: 80, latitude: 17.3616, longitude: 78.4747, aiConfidence: 0.89,
      aiSummary: "Blocked drain leading to flooding during rain.", createdAt: daysAgo(3),
    },
    {
      id: "c_demo06", title: "Traffic signal stuck on red",
      description: "Signal at the junction stays red on all sides, causing long traffic jams in the morning.",
      category: "Traffic Signal", severity: "Medium", status: "Pending",
      assignedTo: null, assignedToName: null, department: "Traffic Department",
      priorityScore: 65, latitude: 17.4126, longitude: 78.4482, aiConfidence: 0.84,
      aiSummary: "Faulty signal causing congestion at a busy junction.", createdAt: daysAgo(0.5),
    },
  ];

  const seed = db.transaction(() => {
    for (const [uid, name, email, role, dept] of users) addUser.run(uid, name, email, pw, role, dept, t);
    for (const c of complaints) addComplaint.run({ ...c, userId: "u_citizen" });
    db.prepare(
      `INSERT INTO notifications (id, userId, complaintId, message, read, createdAt) VALUES (?, ?, ?, ?, 0, ?)`
    ).run(newId("n"), "u_officer4", "c_demo04", "New task assigned: Drinking water pipe leaking", t);
  });
  seed();
  console.log("🗄️  NagarNetra database created with demo data at", DB_FILE);
}