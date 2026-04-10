import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { scorePredictionSet } from "@/lib/scoring";
import type { ActualResults, Phase } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { match_id, home_goals, away_goals } = body;

    if (!match_id || home_goals == null || away_goals == null) {
      return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
    }

    const supabase = await createAdminClient();

    // Update match result
    const { error } = await supabase
      .from("matches")
      .update({ home_goals, away_goals, result_locked: true })
      .eq("id", match_id);

    if (error) {
      return NextResponse.json({ error: "Error actualizando resultado" }, { status: 500 });
    }

    // Recompute all scores
    await recomputeLeaderboard(supabase);

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function recomputeLeaderboard(supabase: any) {
  // Load all matches with results
  const { data: matches } = await supabase.from("matches").select("*");
  if (!matches) return;

  // Load actual special results
  const { data: actualSpecial } = await supabase
    .from("actual_results")
    .select("*")
    .single();

  // Build teams by phase from match results
  const teamsByPhase: Partial<Record<Phase, string[]>> = {};
  for (const m of matches) {
    if (m.phase === "group" || m.home_goals == null) continue;
    // Determine winner (for knockout phases, winner advances)
    const phase = m.phase as Phase;
    if (!teamsByPhase[phase]) teamsByPhase[phase] = [];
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

  // Load all prediction sets
  const { data: sets } = await supabase.from("prediction_sets").select(`
    id, participant_id,
    group_predictions (match_id, home_goals, away_goals),
    knockout_predictions (phase, slot, team),
    special_predictions (champion, runner_up, third, fourth, top_scorer)
  `);

  if (!sets) return;

  // Score each set and upsert leaderboard
  for (const set of sets) {
    const { data: participant } = await supabase
      .from("participants")
      .select("name")
      .eq("id", set.participant_id)
      .single();

    if (!participant) continue;

    const scoreBreakdown = scorePredictionSet(
      {
        id: set.id,
        participant_id: set.participant_id,
        group_predictions: set.group_predictions ?? [],
        knockout_predictions: set.knockout_predictions ?? [],
        special: set.special_predictions ?? { champion: "", runner_up: "", third: "", fourth: "", top_scorer: "" },
        is_locked: false,
      },
      actual
    );

    await supabase.from("leaderboard").upsert({
      participant_id: set.participant_id,
      name: participant.name,
      ...scoreBreakdown,
      updated_at: new Date().toISOString(),
    });
  }
}
