import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  fetchLiveAndRecentFixtures,
  fetchAllFixtures,
  FINISHED_STATUSES,
  normalizeTeamName,
  roundToPhase,
  type ApiFixture,
} from "@/lib/api-football";
import { scorePredictionSet } from "@/lib/scoring";
import type { ActualResults, Phase } from "@/types";

// This route is called by:
// 1. Vercel Cron (every 5 min during tournament)
// 2. Admin panel manually
// 3. Protected with a secret token

export async function GET(req: NextRequest) {
  // Protect the endpoint
  const secret = req.nextUrl.searchParams.get("secret");
  const fullSync = req.nextUrl.searchParams.get("full") === "1";

  if (secret !== process.env.SYNC_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await createAdminClient();
    const results = await runSync(supabase, fullSync);
    return NextResponse.json({ ok: true, ...results });
  } catch (e) {
    console.error("Sync error:", e);
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function runSync(supabase: any, fullSync: boolean) {
  // Fetch fixtures from API-Football
  const fixtures = fullSync
    ? await fetchAllFixtures()
    : await fetchLiveAndRecentFixtures();

  if (!fixtures || fixtures.length === 0) {
    return { updated: 0, message: "No fixtures from API" };
  }

  // Only process finished fixtures
  const finished = fixtures.filter((f) =>
    FINISHED_STATUSES.includes(f.fixture.status.short)
  );

  let updated = 0;
  const updatedMatches: string[] = [];

  for (const fixture of finished) {
    const homeGoals = fixture.goals.home;
    const awayGoals = fixture.goals.away;

    if (homeGoals == null || awayGoals == null) continue;

    const homeName = normalizeTeamName(fixture.teams.home.name);
    const awayName = normalizeTeamName(fixture.teams.away.name);
    const phase = roundToPhase(fixture.league.round);

    // Find matching match in our DB by team names + phase
    const { data: match } = await supabase
      .from("matches")
      .select("id, home_goals, away_goals, result_locked")
      .eq("phase", phase)
      .ilike("home_team", homeName)
      .ilike("away_team", awayName)
      .single();

    if (!match) {
      // Try reverse (some fixtures may have teams flipped in round display)
      const { data: matchReverse } = await supabase
        .from("matches")
        .select("id, home_goals, away_goals, result_locked")
        .eq("phase", phase)
        .ilike("home_team", awayName)
        .ilike("away_team", homeName)
        .single();

      if (matchReverse && !matchReverse.result_locked) {
        await supabase
          .from("matches")
          .update({
            home_goals: awayGoals,
            away_goals: homeGoals,
            result_locked: true,
          })
          .eq("id", matchReverse.id);
        updatedMatches.push(matchReverse.id);
        updated++;
      }
      continue;
    }

    // Skip if already locked with same result
    if (
      match.result_locked &&
      match.home_goals === homeGoals &&
      match.away_goals === awayGoals
    ) {
      continue;
    }

    // Also update team names for knockout stage matches (TBD → real teams)
    const updatePayload: Record<string, unknown> = {
      home_goals: homeGoals,
      away_goals: awayGoals,
      result_locked: true,
    };

    if (match.home_team?.startsWith("TBD") || match.home_team?.includes("-Home-")) {
      updatePayload.home_team = homeName;
      updatePayload.home_team_code = homeName.substring(0, 3).toUpperCase();
    }
    if (match.away_team?.startsWith("TBD") || match.away_team?.includes("-Away-")) {
      updatePayload.away_team = awayName;
      updatePayload.away_team_code = awayName.substring(0, 3).toUpperCase();
    }

    await supabase.from("matches").update(updatePayload).eq("id", match.id);
    updatedMatches.push(match.id);
    updated++;
  }

  // If anything was updated, recompute leaderboard
  if (updated > 0) {
    await recomputeLeaderboard(supabase);
  }

  return { updated, matches: updatedMatches };
}

// Full leaderboard recomputation
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function recomputeLeaderboard(supabase: any) {
  const { data: matches } = await supabase.from("matches").select("*");
  const { data: actualSpecial } = await supabase
    .from("actual_results")
    .select("*")
    .single();

  if (!matches) return;

  // Build teams by phase from finished knockout matches
  const teamsByPhase: Partial<Record<Phase, string[]>> = {};
  for (const m of matches) {
    if (m.phase === "group" || m.home_goals == null) continue;
    const phase = m.phase as Phase;
    if (!teamsByPhase[phase]) teamsByPhase[phase] = [];
    // Both teams participated in this phase
    teamsByPhase[phase]!.push(m.home_team, m.away_team);
  }

  const actual: ActualResults = {
    matches,
    teamsByPhase,
    special: actualSpecial ?? {
      champion: "",
      runner_up: "",
      third: "",
      fourth: "",
      top_scorer: "",
    },
  };

  const { data: sets } = await supabase.from("prediction_sets").select(`
    id, participant_id,
    group_predictions (match_id, home_goals, away_goals),
    knockout_predictions (phase, slot, team),
    special_predictions (champion, runner_up, third, fourth, top_scorer)
  `);

  if (!sets) return;

  for (const set of sets) {
    const { data: participant } = await supabase
      .from("participants")
      .select("name, payment_status")
      .eq("id", set.participant_id)
      .single();

    // Only score confirmed participants
    if (!participant || participant.payment_status !== "confirmed") continue;

    const breakdown = scorePredictionSet(
      {
        id: set.id,
        participant_id: set.participant_id,
        group_predictions: set.group_predictions ?? [],
        knockout_predictions: set.knockout_predictions ?? [],
        special: set.special_predictions ?? {
          champion: "",
          runner_up: "",
          third: "",
          fourth: "",
          top_scorer: "",
        },
        is_locked: false,
      },
      actual
    );

    await supabase.from("leaderboard").upsert(
      {
        participant_id: set.participant_id,
        name: participant.name,
        ...breakdown,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "participant_id" }
    );
  }
}

// Also allow POST from admin panel
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const secret = body.secret ?? req.nextUrl.searchParams.get("secret");

  if (secret !== process.env.SYNC_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await createAdminClient();
    const results = await runSync(supabase, body.full ?? false);
    return NextResponse.json({ ok: true, ...results });
  } catch (e) {
    console.error("Sync error:", e);
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
