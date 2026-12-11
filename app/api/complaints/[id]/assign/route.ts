import { NextResponse } from "next/server";
import { getDb, newId, now } from "@/lib/db";

// POST /api/complaints/:id/assign  { officerId }   (empty officerId = unassign)
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { officerId } = await req.json();
  const db = getDb();

  const complaint: any = db.prepare("SELECT * FROM complaints WHERE id = ?").get(id);
  if (!complaint) return NextResponse.json({ error: "Complaint not found" }, { status: 404 });

  if (!officerId) {
    db.prepare("UPDATE complaints SET assignedTo = NULL, assignedToName = NULL, status = 'Pending', updatedAt = ? WHERE id = ?")
      .run(now(), id);
    return NextResponse.json({ success: true });
  }

  const officer: any = db.prepare("SELECT * FROM users WHERE uid = ? AND role = 'officer'").get(officerId);
  if (!officer) return NextResponse.json({ error: "Officer not found" }, { status: 404 });

  const t = now();
  db.prepare("UPDATE complaints SET assignedTo = ?, assignedToName = ?, status = 'Assigned', updatedAt = ? WHERE id = ?")
    .run(officer.uid, officer.fullName, t, id);

  const notify = db.prepare("INSERT INTO notifications (id, userId, complaintId, message, read, createdAt) VALUES (?, ?, ?, ?, 0, ?)");
  notify.run(newId("n"), officer.uid, id, `New task assigned: ${complaint.title}`, t);
  notify.run(newId("n"), complaint.userId, id, `Your complaint "${complaint.title}" was assigned to ${officer.fullName}`, t);

  return NextResponse.json({ success: true, assignedTo: officer.uid, assignedToName: officer.fullName });
}
