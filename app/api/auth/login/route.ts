import { NextResponse } from "next/server";
import { getDb, publicUser, verifyPassword } from "@/lib/db";

export async function POST(req: Request) {
  const { email, password } = await req.json();
  const db = getDb();
  const row: any = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(String(email || "").trim().toLowerCase());

  if (!row || !verifyPassword(String(password || ""), row.passwordHash)) {
    return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
  }
  return NextResponse.json({ user: publicUser(row) });
}
