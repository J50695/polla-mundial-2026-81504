import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createAdminClient();

  const [{ data: participants }, { data: matches }, { data: config }] = await Promise.all([
    supabase.from("participants").select("*").order("created_at", { ascending: false }),
    supabase.from("matches").select("*").order("match_number"),
    supabase.from("tournament_config").select("*").single(),
  ]);

  return NextResponse.json({ participants: participants ?? [], matches: matches ?? [], config: config ?? {} });
}
