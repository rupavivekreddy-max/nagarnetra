import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getDb, newId, UPLOAD_DIR } from "@/lib/db";

const ALLOWED: Record<string, string> = {
  "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif",
};
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

// Saves the photo into ./data/uploads and returns a URL for it
export async function POST(req: Request) {
  getDb(); // makes sure ./data/uploads exists
  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file", url: "" }, { status: 400 });

  const ext = ALLOWED[file.type];
  if (!ext) return NextResponse.json({ error: "Only JPG, PNG, WEBP or GIF images", url: "" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Image must be under 5 MB", url: "" }, { status: 400 });

  const name = newId("img") + ext;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: `/api/uploads/${name}` });
}
