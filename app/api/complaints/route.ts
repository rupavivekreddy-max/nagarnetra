import { NextResponse } from "next/server";
import { getDb, newId, now, rowToComplaint } from "@/lib/db";
import { analyzeComplaint, distanceMeters, DEPARTMENTS } from "@/lib/triage";

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const where: string[] = [];
  const args: any[] = [];
  if (p.get("userId")) { where.push("userId = ?"); args.push(p.get("userId")); }
  if (p.get("assignedTo")) { where.push("assignedTo = ?"); args.push(p.get("assignedTo")); }
  if (p.get("active")) where.push("status IN ('Pending','Assigned','In Progress')");

  const sql = `SELECT * FROM complaints ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY createdAt DESC`;
  const rows = getDb().prepare(sql).all(...args);
  return NextResponse.json({ complaints: rows.map(rowToComplaint) });
}

export async function POST(req: Request) {
  const body = await req.json();
  const { title, description, userId, imageUrl } = body;
  const latitude = Number(body.location?.latitude);
  const longitude = Number(body.location?.longitude);

  if (!title || !description || !userId || Number.isNaN(latitude) || Number.isNaN(longitude)) {
    return NextResponse.json({ error: "Title, description, user and location are required." }, { status: 400 });
  }

  const db = getDb();
  const ai = await analyzeComplaint(title, description, imageUrl);

  const category = body.category && body.category !== "Other" ? body.category : ai.category;
  const rank: Record<string, number> = { Low: 1, Medium: 2, High: 3 };
  const severity = (rank[body.severity] || 0) >= rank[ai.severity] ? body.severity : ai.severity;

  const open: any[] = db
    .prepare("SELECT latitude, longitude FROM complaints WHERE category = ? AND status != 'Resolved' AND status != 'Rejected'")
    .all(category);
  const isDuplicate = open.some((c) => distanceMeters(latitude, longitude, c.latitude, c.longitude) < 150);

  const department = DEPARTMENTS[category] || ai.department;

  // Auto-dispatch: officer of the matching department, otherwise the least busy officer
  const officer: any =
    db.prepare(`
      SELECT u.uid, u.fullName FROM users u
      LEFT JOIN complaints c ON c.assignedTo = u.uid AND c.status IN ('Assigned','In Progress')
      WHERE u.role = 'officer' AND u.department = ?
      GROUP BY u.uid ORDER BY COUNT(c.id) ASC LIMIT 1`).get(department) ||
    db.prepare(`
      SELECT u.uid, u.fullName FROM users u
      LEFT JOIN complaints c ON c.assignedTo = u.uid AND c.status IN ('Assigned','In Progress')
      WHERE u.role = 'officer'
      GROUP BY u.uid ORDER BY COUNT(c.id) ASC LIMIT 1`).get();

  const id = newId("c");
  const t = now();
  db.prepare(`
    INSERT INTO complaints (id, title, description, category, severity, status, imageUrl, userId,
      assignedTo, assignedToName, department, recommendedOfficer, priorityScore, isDuplicate,
      latitude, longitude, aiCategory, aiSeverity, aiConfidence, aiSummary, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, title, description, category, severity, officer ? "Assigned" : "Pending", imageUrl || null, userId,
    officer?.uid || null, officer?.fullName || null, department, officer?.fullName || "Field Officer",
    ai.priorityScore, isDuplicate ? 1 : 0, latitude, longitude,
    ai.category, ai.severity, ai.confidence, ai.summary, t, t
  );

  const admins: any[] = db.prepare("SELECT uid FROM users WHERE role = 'admin'").all();
  const notify = db.prepare("INSERT INTO notifications (id, userId, complaintId, message, read, createdAt) VALUES (?, ?, ?, ?, 0, ?)");
  for (const a of admins) notify.run(newId("n"), a.uid, id, `New ${severity} complaint: ${title}`, t);
  if (officer) {
    notify.run(newId("n"), officer.uid, id, `New task assigned: ${title}`, t);
    notify.run(newId("n"), userId, id, `Your complaint "${title}" was sent to ${officer.fullName}`, t);
  }

  return NextResponse.json({ id, isDuplicate, ai, assignedTo: officer?.fullName || null }, { status: 201 });
}