import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const { participant_id, status } = await req.json();

    if (!participant_id || !["confirmed", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
    }

    const supabase = await createAdminClient();
    const { error } = await supabase
      .from("participants")
      .update({ payment_status: status })
      .eq("id", participant_id);

    if (error) return NextResponse.json({ error: "Error actualizando" }, { status: 500 });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
