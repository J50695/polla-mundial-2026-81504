// API-Football v3 client
// Docs: https://www.api-football.com/documentation-v3

const BASE_URL = "https://v3.football-api.com";
const API_KEY = process.env.API_FOOTBALL_KEY!;

// FIFA World Cup league ID in API-Football = 1
// Season 2026
export const WC_LEAGUE_ID = 1;
export const WC_SEASON = 2026;

export type FixtureStatus =
  | "TBD"   // Time To Be Defined
  | "NS"    // Not Started
  | "1H"    // First Half
  | "HT"    // Half Time
  | "2H"    // Second Half
  | "ET"    // Extra Time
  | "BT"    // Break Time
  | "P"     // Penalty In Progress
  | "SUSP"  // Suspended
  | "INT"   // Interrupted
  | "FT"    // Full Time ✓
  | "AET"   // After Extra Time ✓
  | "PEN"   // After Penalties ✓
  | "PST"   // Postponed
  | "CANC"  // Cancelled
  | "ABD"   // Abandoned
  | "AWD"   // Technical Loss
  | "WO";   // WalkOver

export const FINISHED_STATUSES: FixtureStatus[] = ["FT", "AET", "PEN", "AWD", "WO"];

export interface ApiFixture {
  fixture: {
    id: number;
    date: string;
    status: { short: FixtureStatus; long: string };
    venue: { name: string; city: string };
  };
  league: {
    id: number;
    name: string;
    round: string; // e.g. "Group Stage - 1", "Round of 16", "Quarter-finals"
  };
  teams: {
    home: { id: number; name: string; winner: boolean | null };
    away: { id: number; name: string; winner: boolean | null };
  };
  goals: {
    home: number | null;
    away: number | null;
  };
  score: {
    fulltime: { home: number | null; away: number | null };
    extratime: { home: number | null; away: number | null };
    penalty: { home: number | null; away: number | null };
  };
}

async function apiFetch<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }

  const res = await fetch(url.toString(), {
    headers: {
      "x-apisports-key": API_KEY,
    },
    next: { revalidate: 0 }, // always fresh
  });

  if (!res.ok) {
    throw new Error(`API-Football error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  return json.response as T;
}

// Fetch all WC2026 fixtures (cached — full list)
export async function fetchAllFixtures(): Promise<ApiFixture[]> {
  return apiFetch<ApiFixture[]>("/fixtures", {
    league: WC_LEAGUE_ID,
    season: WC_SEASON,
  });
}

// Fetch only fixtures that finished today or are live
export async function fetchLiveAndRecentFixtures(): Promise<ApiFixture[]> {
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

  const [live, todayResults] = await Promise.all([
    apiFetch<ApiFixture[]>("/fixtures", { live: "all" }),
    apiFetch<ApiFixture[]>("/fixtures", {
      league: WC_LEAGUE_ID,
      season: WC_SEASON,
      date: today,
    }),
  ]);

  // Merge and deduplicate by fixture ID
  const seen = new Set<number>();
  const merged: ApiFixture[] = [];
  for (const f of [...live, ...todayResults]) {
    if (!seen.has(f.fixture.id)) {
      seen.add(f.fixture.id);
      merged.push(f);
    }
  }

  return merged;
}

// Parse API round string → our phase key
export function roundToPhase(round: string): string {
  const r = round.toLowerCase();
  if (r.includes("group")) return "group";
  if (r.includes("round of 16") || r.includes("last 16")) return "round_of_16";
  if (r.includes("quarter")) return "quarter_final";
  if (r.includes("semi")) return "semi_final";
  if (r.includes("3rd") || r.includes("third") || r.includes("place")) return "third_place";
  if (r.includes("final")) return "final";
  return "group";
}

// Normalize team name from API to our names
// API-Football uses English names; we map the most common mismatches
const TEAM_NAME_MAP: Record<string, string> = {
  "United States": "USA",
  "Korea Republic": "South Korea",
  "IR Iran": "Iran",
  "Saudi Arabia": "Saudi Arabia",
  "New Zealand": "New Zealand",
  "Costa Rica": "Costa Rica",
  "Côte d'Ivoire": "Ivory Coast",
  "Trinidad and Tobago": "Trinidad & Tobago",
};

export function normalizeTeamName(apiName: string): string {
  return TEAM_NAME_MAP[apiName] ?? apiName;
}
