import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

// POST /api/admin/config — toggle registration_open or predictions_locked
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { field, value } = body;

    if (!["registration_open", "predictions_locked"].includes(field)) {
      return NextResponse.json({ error: "Campo inválido" }, { status: 400 });
    }

    const supabase = await createAdminClient();

    const { error } = await supabase
      .from("tournament_config")
      .update({ [field]: value })
      .not("id", "is", null); // update the single row

    if (error) {
      return NextResponse.json({ error: "Error actualizando config" }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
