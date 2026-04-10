import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { fetchAllFixtures, normalizeTeamName, roundToPhase } from "@/lib/api-football";

// One-time seed: pulls all WC2026 fixtures from API-Football and inserts into DB
// Call once before the tournament starts:
// GET /api/admin/seed-fixtures?secret=YOUR_SYNC_SECRET

export async function GET(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get("secret");
  if (secret !== process.env.SYNC_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createAdminClient();
  const fixtures = await fetchAllFixtures();

  if (!fixtures?.length) {
    return NextResponse.json({ error: "No fixtures returned from API" }, { status: 500 });
  }

  const rows = fixtures.map((f, idx) => {
    const phase = roundToPhase(f.league.round);
    const homeTeam = normalizeTeamName(f.teams.home.name);
    const awayTeam = normalizeTeamName(f.teams.away.name);

    // Derive group from round string e.g. "Group Stage - 1" → parse group letter from team list
    // API-Football encodes group in the round string as "Group A", "Group B", etc.
    const groupMatch = f.league.round.match(/Group\s+([A-L])/i);
    const group = groupMatch ? groupMatch[1].toUpperCase() : null;

    return {
      id: `api-${f.fixture.id}`,
      phase,
      match_group: group,
      match_number: idx + 1,
      home_team: homeTeam,
      away_team: awayTeam,
      home_team_code: homeTeam.substring(0, 3).toUpperCase(),
      away_team_code: awayTeam.substring(0, 3).toUpperCase(),
      scheduled_at: f.fixture.date,
      venue: f.fixture.venue?.name ?? "TBD",
      city: f.fixture.venue?.city ?? "TBD",
      home_goals: f.goals.home,
      away_goals: f.goals.away,
      result_locked: ["FT", "AET", "PEN", "AWD", "WO"].includes(f.fixture.status.short),
    };
  });

  // Upsert all fixtures
  const { error } = await supabase
    .from("matches")
    .upsert(rows, { onConflict: "id" });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    seeded: rows.length,
    message: `Inserted/updated ${rows.length} fixtures from API-Football`,
  });
}
