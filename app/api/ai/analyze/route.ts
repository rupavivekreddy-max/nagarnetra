import { NextResponse } from "next/server";
import { analyzeComplaint } from "@/lib/triage";

// Preview the AI triage without saving anything
export async function POST(req: Request) {
  const { title, description, imageUrl } = await req.json();
  return NextResponse.json(await analyzeComplaint(title || "", description || "", imageUrl));
}
