import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

// Public endpoint — returns all confirmed participants' predictions for transparency
export async function GET() {
  try {
    const supabase = await createAdminClient();

    // Get all confirmed participants
    const { data: participants, error: pErr } = await supabase
      .from("participants")
      .select("id, name, registration_token, payment_status, created_at")
      .eq("payment_status", "confirmed")
      .order("created_at", { ascending: true });

    if (pErr) return NextResponse.json({ error: "Error cargando participantes" }, { status: 500 });
    if (!participants?.length) return NextResponse.json({ participants: [] });

    // Get all matches for reference
    const { data: matches } = await supabase
      .from("matches")
      .select("id, phase, match_group, match_number, home_team, away_team, scheduled_at")
      .order("match_number", { ascending: true });

    // Get prediction sets for all confirmed participants
    const { data: predSets } = await supabase
      .from("prediction_sets")
      .select(`
        participant_id,
        group_predictions (match_id, home_goals, away_goals),
        knockout_predictions (phase, slot, team),
        special_predictions (champion, runner_up, third, fourth, top_scorer)
      `)
      .in("participant_id", participants.map((p) => p.registration_token));

    const predMap = new Map(predSets?.map((s) => [s.participant_id, s]) ?? []);

    const result = participants.map((p) => {
      const preds = predMap.get(p.registration_token);
      return {
        name: p.name,
        registered_at: p.created_at,
        group_predictions: preds?.group_predictions ?? [],
        knockout_predictions: preds?.knockout_predictions ?? [],
        special: preds?.special_predictions ?? null,
      };
    });

    return NextResponse.json({ participants: result, matches });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
