import { api } from "./api";

export const analyzeComplaintAI = async (title: string, description: string, imageUrl?: string) =>
  api("/api/ai/analyze", { method: "POST", body: JSON.stringify({ title, description, imageUrl }) });
