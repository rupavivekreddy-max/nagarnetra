import { NextResponse } from "next/server";
import { getDb, publicUser } from "@/lib/db";

// GET /api/users?role=officer
export async function GET(req: Request) {
  const role = new URL(req.url).searchParams.get("role");
  const db = getDb();
  const rows = role
    ? db.prepare("SELECT * FROM users WHERE role = ? ORDER BY fullName").all(role)
    : db.prepare("SELECT * FROM users ORDER BY fullName").all();
  return NextResponse.json({ users: rows.map(publicUser) });
}
