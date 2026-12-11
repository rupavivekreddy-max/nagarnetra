import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

// GET /api/notifications?userId=x
export async function GET(req: Request) {
  const userId = new URL(req.url).searchParams.get("userId");
  if (!userId) return NextResponse.json({ notifications: [] });
  const rows: any[] = getDb()
    .prepare("SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC LIMIT 20")
    .all(userId);
  return NextResponse.json({ notifications: rows.map((n) => ({ ...n, read: Boolean(n.read) })) });
}

// PATCH /api/notifications  { userId }  -> mark all as read
export async function PATCH(req: Request) {
  const { userId } = await req.json();
  getDb().prepare("UPDATE notifications SET read = 1 WHERE userId = ?").run(userId);
  return NextResponse.json({ success: true });
}
