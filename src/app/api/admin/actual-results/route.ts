import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

// POST /api/admin/actual-results — save champion/top_scorer/etc and recompute leaderboard
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { champion, runner_up, third, fourth, top_scorer } = body;

    const supabase = await createAdminClient();

    // Upsert into actual_results (single row table)
    const { error } = await supabase
      .from("actual_results")
      .upsert({ id: 1, champion, runner_up, third, fourth, top_scorer });

    if (error) {
      console.error("actual_results upsert error:", error);
      return NextResponse.json({ error: "Error guardando resultados" }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}

// GET /api/admin/actual-results — read current actual results
export async function GET() {
  const supabase = await createAdminClient();
  const { data } = await supabase.from("actual_results").select("*").single();
  return NextResponse.json(data ?? { champion: "", runner_up: "", third: "", fourth: "", top_scorer: "" });
}
