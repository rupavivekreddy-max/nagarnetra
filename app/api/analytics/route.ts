import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const list: any[] = getDb().prepare("SELECT status, category, severity FROM complaints").all();
  const stats = {
    total: list.length, pending: 0, assigned: 0, inProgress: 0, resolved: 0, rejected: 0,
    categoryCount: {} as Record<string, number>,
    severityCount: { Low: 0, Medium: 0, High: 0 } as Record<string, number>,
  };
  for (const c of list) {
    if (c.status === "Pending") stats.pending++;
    if (c.status === "Assigned") stats.assigned++;
    if (c.status === "In Progress") stats.inProgress++;
    if (c.status === "Resolved") stats.resolved++;
    if (c.status === "Rejected") stats.rejected++;
    stats.categoryCount[c.category] = (stats.categoryCount[c.category] || 0) + 1;
    if (stats.severityCount[c.severity] !== undefined) stats.severityCount[c.severity]++;
  }
  return NextResponse.json(stats);
}
