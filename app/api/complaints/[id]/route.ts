import { NextResponse } from "next/server";
import { getDb, newId, now, rowToComplaint } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

const EDITABLE = ["title", "description", "category", "severity", "status", "imageUrl"];

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const row = getDb().prepare("SELECT * FROM complaints WHERE id = ?").get(id);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ complaint: rowToComplaint(row) });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json();
  const db = getDb();
  const existing: any = db.prepare("SELECT * FROM complaints WHERE id = ?").get(id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const fields = EDITABLE.filter((k) => body[k] !== undefined);
  if (fields.length) {
    const set = fields.map((k) => `${k} = ?`).join(", ");
    db.prepare(`UPDATE complaints SET ${set}, updatedAt = ? WHERE id = ?`)
      .run(...fields.map((k) => body[k]), now(), id);
  }

  // Let the citizen know when the status changes
  if (body.status && body.status !== existing.status) {
    db.prepare("INSERT INTO notifications (id, userId, complaintId, message, read, createdAt) VALUES (?, ?, ?, ?, 0, ?)")
      .run(newId("n"), existing.userId, id, `Your complaint "${existing.title}" is now ${body.status}`, now());
  }
  return NextResponse.json({ success: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const db = getDb();
  db.prepare("DELETE FROM notifications WHERE complaintId = ?").run(id);
  db.prepare("DELETE FROM complaints WHERE id = ?").run(id);
  return NextResponse.json({ success: true });
}
