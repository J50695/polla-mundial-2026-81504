import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createAdminClient();

  const { data, error } = await supabase
    .from("leaderboard")
    .select("*")
    .order("total", { ascending: false });

  if (error) {
    return NextResponse.json([], { status: 200 });
  }

  const entries = (data ?? []).map((row, idx) => ({
    rank: idx + 1,
    participant_id: row.participant_id,
    name: row.name,
    score: {
      group_exact: row.group_exact,
      group_result: row.group_result,
      round_of_32: row.round_of_32 ?? 0,
      round_of_16: row.round_of_16,
      quarter_final: row.quarter_final,
      semi_final: row.semi_final,
      third_place: row.third_place,
      final_teams: row.final_teams,
      fourth: row.fourth,
      third: row.third,
      runner_up: row.runner_up,
      champion: row.champion,
      top_scorer: row.top_scorer,
      total: row.total,
    },
    prize_eligible: true,
  }));

  return NextResponse.json(entries);
}
