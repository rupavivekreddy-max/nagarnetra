/**
 * Smart triage: works 100% offline with a keyword engine.
 * If OPENAI_API_KEY is set in .env.local, it uses OpenAI instead (optional).
 */

export interface TriageResult {
  category: string;
  severity: "Low" | "Medium" | "High";
  confidence: number;
  summary: string;
  department: string;
  priorityScore: number;
}

export const DEPARTMENTS: Record<string, string> = {
  Pothole: "Roads Department",
  "Road Damage": "Roads Department",
  Garbage: "Sanitation Department",
  Drainage: "Drainage Department",
  Streetlight: "Electrical Department",
  "Water Leakage": "Water Department",
  "Traffic Signal": "Traffic Department",
  Other: "General Department",
};

const KEYWORDS: Record<string, string[]> = {
  Pothole: ["pothole", "pit", "crater", "hole in road", "gunta"],
  "Road Damage": ["road", "crack", "broken road", "speed breaker", "footpath", "pavement", "asphalt"],
  Garbage: ["garbage", "trash", "waste", "dump", "litter", "bin", "smell", "rubbish", "plastic", "chetta"],
  Streetlight: ["streetlight", "street light", "lamp", "light pole", "dark", "bulb", "light not working"],
  "Water Leakage": ["water leak", "leak", "pipe", "pipeline", "tap", "burst", "drinking water", "water supply"],
  Drainage: ["drain", "drainage", "sewage", "sewer", "manhole", "overflow", "water logging", "flood", "clog"],
  "Traffic Signal": ["signal", "traffic light", "junction", "traffic jam", "red light"],
};

const HIGH_WORDS = ["danger", "dangerous", "accident", "injur", "urgent", "emergency", "flood", "fire",
  "child", "school", "hospital", "electric shock", "live wire", "collapsed", "deep", "death", "skid"];
const MEDIUM_WORDS = ["week", "days", "smell", "jam", "dark", "night", "waste", "leaking", "blocked", "broken"];

export function keywordTriage(title: string, description: string): TriageResult {
  const text = `${title} ${description}`.toLowerCase();

  let best = "Other";
  let bestHits = 0;
  for (const [cat, words] of Object.entries(KEYWORDS)) {
    const hits = words.filter((w) => text.includes(w)).length;
    if (hits > bestHits) {
      best = cat;
      bestHits = hits;
    }
  }

  const high = HIGH_WORDS.filter((w) => text.includes(w)).length;
  const med = MEDIUM_WORDS.filter((w) => text.includes(w)).length;
  const severity: TriageResult["severity"] = high > 0 ? "High" : med > 0 ? "Medium" : "Low";

  const base = severity === "High" ? 80 : severity === "Medium" ? 55 : 30;
  const priorityScore = Math.min(100, base + high * 5 + med * 2);
  const confidence = Math.min(0.95, 0.55 + bestHits * 0.15);

  return {
    category: best,
    severity,
    confidence: Number(confidence.toFixed(2)),
    summary: `${severity}-severity ${best.toLowerCase()} issue routed to ${DEPARTMENTS[best]}.`,
    department: DEPARTMENTS[best],
    priorityScore,
  };
}

export async function analyzeComplaint(
  title: string,
  description: string,
  imageUrl?: string
): Promise<TriageResult> {
  const fallback = keywordTriage(title, description);
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return fallback;

  try {
    const content: any[] = [
      {
        type: "text",
        text: `Analyze this civic complaint and return ONLY JSON:
{"category":"Pothole|Road Damage|Garbage|Streetlight|Water Leakage|Drainage|Traffic Signal|Other","severity":"Low|Medium|High","confidence":0-1,"summary":"one short sentence","priorityScore":0-100}

Title: ${title}
Description: ${description}`,
      },
    ];
    // Only public http(s) images can be sent to OpenAI (local uploads are skipped)
    if (imageUrl && imageUrl.startsWith("http")) {
      content.push({ type: "image_url", image_url: { url: imageUrl } });
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You classify civic complaints for a city. Reply with JSON only." },
          { role: "user", content },
        ],
      }),
    });
    if (!res.ok) return fallback;
    const data = await res.json();
    const ai = JSON.parse(data.choices?.[0]?.message?.content || "{}");
    const category = DEPARTMENTS[ai.category] ? ai.category : fallback.category;
    return {
      category,
      severity: ["Low", "Medium", "High"].includes(ai.severity) ? ai.severity : fallback.severity,
      confidence: typeof ai.confidence === "number" ? ai.confidence : fallback.confidence,
      summary: ai.summary || fallback.summary,
      department: DEPARTMENTS[category],
      priorityScore: typeof ai.priorityScore === "number" ? ai.priorityScore : fallback.priorityScore,
    };
  } catch {
    return fallback;
  }
}

/** Distance in metres between two GPS points */
export function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
