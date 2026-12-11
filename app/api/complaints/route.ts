import { NextResponse } from "next/server";
import { getDb, newId, now, rowToComplaint } from "@/lib/db";
import { analyzeComplaint, distanceMeters } from "@/lib/triage";

// GET /api/complaints              -> all
// GET /api/complaints?userId=x     -> one citizen's complaints
// GET /api/complaints?assignedTo=x&active=1 -> officer's open tasks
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

// POST /api/complaints  -> create (AI triage + duplicate check happen here)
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

  // The citizen's chosen category wins; AI fills in when they chose "Other"
  const category = body.category && body.category !== "Other" ? body.category : ai.category;
  // Keep whichever severity is higher: the citizen's choice or the AI's
  const rank: Record<string, number> = { Low: 1, Medium: 2, High: 3 };
  const severity = (rank[body.severity] || 0) >= rank[ai.severity] ? body.severity : ai.severity;

  // Duplicate detection: same category, still open, within 150 metres
  const open: any[] = db
    .prepare("SELECT latitude, longitude FROM complaints WHERE category = ? AND status != 'Resolved' AND status != 'Rejected'")
    .all(category);
  const isDuplicate = open.some((c) => distanceMeters(latitude, longitude, c.latitude, c.longitude) < 150);

  const id = newId("c");
  const t = now();
  db.prepare(`
    INSERT INTO complaints (id, title, description, category, severity, status, imageUrl, userId,
      department, recommendedOfficer, priorityScore, isDuplicate, latitude, longitude,
      aiCategory, aiSeverity, aiConfidence, aiSummary, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, 'Pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, title, description, category, severity, imageUrl || null, userId,
    ai.department, "Field Officer", ai.priorityScore, isDuplicate ? 1 : 0, latitude, longitude,
    ai.category, ai.severity, ai.confidence, ai.summary, t, t
  );

  // Tell every admin there is a new complaint
  const admins: any[] = db.prepare("SELECT uid FROM users WHERE role = 'admin'").all();
  const notify = db.prepare("INSERT INTO notifications (id, userId, complaintId, message, read, createdAt) VALUES (?, ?, ?, ?, 0, ?)");
  for (const a of admins) notify.run(newId("n"), a.uid, id, `New ${severity} complaint: ${title}`, t);

  return NextResponse.json({ id, isDuplicate, ai }, { status: 201 });
}
