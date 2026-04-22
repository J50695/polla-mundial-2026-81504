import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, whatsapp, payment_reference, spots = 1 } = body;

    if (!name || !email || !whatsapp || !payment_reference) {
      return NextResponse.json({ error: "Todos los campos son requeridos" }, { status: 400 });
    }

    const numSpots = Math.max(1, Math.min(10, parseInt(spots) || 1));

    const supabase = await createAdminClient();

    // Check if registration is open
    const { data: config } = await supabase
      .from("tournament_config")
      .select("registration_open")
      .single();

    if (!config?.registration_open) {
      return NextResponse.json(
        { error: "El registro está cerrado temporalmente." },
        { status: 403 }
      );
    }

    // Insert one participant record per spot
    const tokens: string[] = [];

    for (let i = 0; i < numSpots; i++) {
      const spotName = numSpots > 1 ? `${name.trim()} (Puesto ${i + 1})` : name.trim();

      const { data: participant, error } = await supabase
        .from("participants")
        .insert({
          name: spotName,
          email: email.trim().toLowerCase(),
          whatsapp: whatsapp.trim(),
          payment_reference: payment_reference.trim(),
        })
        .select("id, registration_token")
        .single();

      if (error) {
        console.error("Register error:", error);
        return NextResponse.json({ error: "Error al registrar. Intenta de nuevo." }, { status: 500 });
      }

      // Create empty prediction set using the participant's UUID id
      await supabase
        .from("prediction_sets")
        .insert({ participant_id: participant.id });

      tokens.push(participant.registration_token);
    }

    return NextResponse.json({ token: tokens[0], tokens, spots: numSpots });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
