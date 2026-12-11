import { NextResponse } from "next/server";
import { getDb, hashPassword, newId, now, publicUser } from "@/lib/db";

export async function POST(req: Request) {
  const { fullName, email, password, role } = await req.json();
  if (!fullName || !email || !password) {
    return NextResponse.json({ error: "Name, email and password are required." }, { status: 400 });
  }
  if (String(password).length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  }
  const db = getDb();
  const cleanEmail = String(email).trim().toLowerCase();
  if (db.prepare("SELECT uid FROM users WHERE email = ?").get(cleanEmail)) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }
  // Public sign-up can only create citizen or officer accounts (never admin)
  const safeRole = role === "officer" ? "officer" : "citizen";
  const uid = newId("u");
  db.prepare(
    `INSERT INTO users (uid, fullName, email, passwordHash, role, createdAt) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(uid, String(fullName).trim(), cleanEmail, hashPassword(password), safeRole, now());

  const user = db.prepare("SELECT * FROM users WHERE uid = ?").get(uid);
  return NextResponse.json({ user: publicUser(user) }, { status: 201 });
}
