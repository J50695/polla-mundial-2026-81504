import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { ALL_MATCHES } from "@/lib/wc2026-fixtures";

// One-time seed: inserts all WC2026 static fixtures into DB
// Call once before the tournament starts:
// GET /api/admin/seed-fixtures?secret=YOUR_SYNC_SECRET

export async function GET(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get("secret");
  if (secret !== process.env.SYNC_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createAdminClient();

  const rows = ALL_MATCHES.map((m) => ({
    id: m.id,
    phase: m.phase,
    match_group: m.group ?? null,
    match_number: m.match_number,
    home_team: m.home_team,
    away_team: m.away_team,
    home_team_code: m.home_team_code,
    away_team_code: m.away_team_code,
    scheduled_at: m.scheduled_at,
    venue: m.venue,
    city: m.city,
    home_goals: m.home_goals ?? null,
    away_goals: m.away_goals ?? null,
    result_locked: m.result_locked,
  }));

  const { error } = await supabase
    .from("matches")
    .upsert(rows, { onConflict: "id" });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    seeded: rows.length,
    message: `Inserted/updated ${rows.length} WC2026 fixtures`,
  });
}
