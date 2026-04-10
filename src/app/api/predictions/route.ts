import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { ALL_MATCHES } from "@/lib/wc2026-fixtures";

// GET /api/predictions?token=xxx
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ error: "Token requerido" }, { status: 400 });

  const supabase = await createAdminClient();

  const { data: participant, error: pErr } = await supabase
    .from("participants")
    .select("id, name, payment_status")
    .eq("registration_token", token)
    .single();

  if (pErr || !participant) {
    return NextResponse.json({ error: "Enlace inválido" }, { status: 404 });
  }

  const { data: predSet } = await supabase
    .from("prediction_sets")
    .select(`
      id, is_locked, submitted_at,
      group_predictions (match_id, home_goals, away_goals),
      knockout_predictions (phase, slot, team),
      special_predictions (champion, runner_up, third, fourth, top_scorer)
    `)
    .eq("participant_id", participant.id)
    .single();

  const { data: config } = await supabase
    .from("tournament_config")
    .select("predictions_locked")
    .single();

  return NextResponse.json({
    participant: { name: participant.name, payment_status: participant.payment_status },
    matches: ALL_MATCHES,
    existing: predSet
      ? {
          group_predictions: predSet.group_predictions ?? [],
          knockout_predictions: predSet.knockout_predictions ?? [],
          special: predSet.special_predictions ?? null,
          is_locked: predSet.is_locked || (config?.predictions_locked ?? false),
        }
      : null,
  });
}

// POST /api/predictions — save/update predictions
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, group_predictions, knockout_predictions, special } = body;

    if (!token) return NextResponse.json({ error: "Token requerido" }, { status: 400 });

    const supabase = await createAdminClient();

    // Lookup participant
    const { data: participant, error: pErr } = await supabase
      .from("participants")
      .select("id")
      .eq("registration_token", token)
      .single();

    if (pErr || !participant) {
      return NextResponse.json({ error: "Token inválido" }, { status: 404 });
    }

    // Check if locked
    const { data: config } = await supabase
      .from("tournament_config")
      .select("predictions_locked")
      .single();

    if (config?.predictions_locked) {
      return NextResponse.json({ error: "Las predicciones están bloqueadas" }, { status: 403 });
    }

    // Get or create prediction set
    let { data: predSet } = await supabase
      .from("prediction_sets")
      .select("id, is_locked")
      .eq("participant_id", participant.id)
      .single();

    if (!predSet) {
      const { data: newSet } = await supabase
        .from("prediction_sets")
        .insert({ participant_id: participant.id })
        .select("id, is_locked")
        .single();
      predSet = newSet;
    }

    if (!predSet) return NextResponse.json({ error: "Error interno" }, { status: 500 });
    if (predSet.is_locked) return NextResponse.json({ error: "Predicciones bloqueadas" }, { status: 403 });

    const setId = predSet.id;

    // Upsert group predictions
    if (group_predictions?.length > 0) {
      await supabase.from("group_predictions").delete().eq("prediction_set_id", setId);
      await supabase.from("group_predictions").insert(
        group_predictions.map((gp: { match_id: string; home_goals: number; away_goals: number }) => ({
          prediction_set_id: setId,
          match_id: gp.match_id,
          home_goals: gp.home_goals,
          away_goals: gp.away_goals,
        }))
      );
    }

    // Upsert knockout predictions
    if (knockout_predictions?.length > 0) {
      await supabase.from("knockout_predictions").delete().eq("prediction_set_id", setId);
      await supabase.from("knockout_predictions").insert(
        knockout_predictions.map((kp: { phase: string; slot: number; team: string }) => ({
          prediction_set_id: setId,
          phase: kp.phase,
          slot: kp.slot,
          team: kp.team,
        }))
      );
    }

    // Upsert special predictions
    if (special) {
      await supabase.from("special_predictions").delete().eq("prediction_set_id", setId);
      await supabase.from("special_predictions").insert({
        prediction_set_id: setId,
        ...special,
      });
    }

    // Mark as submitted
    await supabase
      .from("prediction_sets")
      .update({ submitted_at: new Date().toISOString() })
      .eq("id", setId);

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
