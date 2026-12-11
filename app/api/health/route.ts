import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const { n } = getDb().prepare("SELECT COUNT(*) AS n FROM complaints").get() as { n: number };
  return NextResponse.json({
    status: "UP",
    database: "SQLite (built-in)",
    complaints: n,
    aiMode: process.env.OPENAI_API_KEY ? "OpenAI" : "Offline keyword engine",
    time: new Date().toISOString(),
  });
}
