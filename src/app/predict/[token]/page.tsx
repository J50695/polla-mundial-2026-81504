"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { GroupStageForm, type GroupScorePrediction } from "@/components/predictions/GroupStageForm";
import { KnockoutForm, type KnockoutPred } from "@/components/predictions/KnockoutForm";
import { SpecialForm } from "@/components/predictions/SpecialForm";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import type { Match, SpecialPrediction } from "@/types";
import { cn } from "@/lib/utils";

type Tab = "groups" | "knockout" | "special";

const TABS: { id: Tab; label: string; emoji: string }[] = [
  { id: "groups", label: "Grupos", emoji: "⚽" },
  { id: "knockout", label: "Eliminatorias", emoji: "🔥" },
  { id: "special", label: "Especiales", emoji: "⭐" },
];

interface PredictPageData {
  participant: { name: string; payment_status: string };
  matches: Match[];
  existing?: {
    group_predictions: GroupScorePrediction[];
    knockout_predictions: KnockoutPred[];
    special: SpecialPrediction & { top_scorer: string };
    is_locked: boolean;
  };
}

export default function PredictPage() {
  const { token } = useParams<{ token: string }>();
  const [tab, setTab] = useState<Tab>("groups");
  const [data, setData] = useState<PredictPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  // Prediction state
  const [groupPreds, setGroupPreds] = useState<GroupScorePrediction[]>([]);
  const [knockoutPreds, setKnockoutPreds] = useState<KnockoutPred[]>([]);
  const [specialPreds, setSpecialPreds] = useState<SpecialPrediction & { top_scorer: string }>({
    champion: "",
    runner_up: "",
    third: "",
    fourth: "",
    top_scorer: "",
  });

  useEffect(() => {
    fetch(`/api/predictions?token=${token}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          setError(d.error);
        } else {
          setData(d);
          if (d.existing) {
            setGroupPreds(d.existing.group_predictions ?? []);
            setKnockoutPreds(d.existing.knockout_predictions ?? []);
            if (d.existing.special) setSpecialPreds(d.existing.special);
          }
        }
      })
      .catch(() => setError("Error cargando tu perfil. Verifica el enlace."))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const res = await fetch("/api/predictions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          group_predictions: groupPreds,
          knockout_predictions: knockoutPreds,
          special: specialPreds,
        }),
      });

      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Error guardando. Intenta de nuevo.");
      } else {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch {
      setError("Error de conexión.");
    } finally {
      setSaving(false);
    }
  }

  const isLocked = data?.existing?.is_locked ?? false;
  const isPending = data?.participant?.payment_status === "pending";

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-white/40 text-sm">Cargando tus predicciones...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <p className="text-5xl">❌</p>
          <p className="text-white font-bold">Enlace inválido</p>
          <p className="text-white/50 text-sm max-w-sm">
            {error || "No encontramos tu perfil. Verifica que estés usando el enlace correcto."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-white/40 text-sm">Predicciones de</p>
          <h1 className="text-2xl font-black text-white">{data.participant.name}</h1>
        </div>
        <div className="flex flex-col items-end gap-2">
          {isPending && (
            <Badge variant="warning">Pago pendiente</Badge>
          )}
          {isLocked && (
            <Badge variant="danger">Predicciones bloqueadas</Badge>
          )}
          {!isLocked && !isPending && (
            <Badge variant="success">Activo</Badge>
          )}
        </div>
      </div>

      {isPending && (
        <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-300">
          ⚠️ Tu pago está pendiente de confirmación. Puedes ingresar tus predicciones ahora, pero solo contarán
          una vez confirmemos el pago.
        </div>
      )}

      {isLocked && (
        <div className="rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-300">
          🔒 Las predicciones están bloqueadas porque el torneo ya comenzó.
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-white/5 rounded-xl p-1">
        {TABS.map(({ id, label, emoji }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all",
              tab === id
                ? "bg-amber-400 text-black"
                : "text-white/50 hover:text-white hover:bg-white/10"
            )}
          >
            <span>{emoji}</span>
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div>
        {tab === "groups" && (
          <GroupStageForm
            matches={data.matches.filter((m) => m.phase === "group")}
            initial={groupPreds}
            onChange={setGroupPreds}
            locked={isLocked}
          />
        )}
        {tab === "knockout" && (
          <KnockoutForm
            initial={knockoutPreds}
            onChange={setKnockoutPreds}
            locked={isLocked}
          />
        )}
        {tab === "special" && (
          <SpecialForm
            initial={specialPreds}
            onChange={setSpecialPreds}
            locked={isLocked}
          />
        )}
      </div>

      {/* Save bar */}
      {!isLocked && (
        <div className="sticky bottom-4 flex items-center justify-between gap-4 rounded-2xl border border-white/15 bg-black/80 backdrop-blur-xl p-4">
          <div className="text-sm text-white/50">
            <span className="text-white font-semibold">{groupPreds.length}</span>/72 partidos ·{" "}
            <span className="text-white font-semibold">{knockoutPreds.length}</span> fases
          </div>
          <div className="flex items-center gap-3">
            {saved && <span className="text-emerald-400 text-sm font-medium">✓ Guardado</span>}
            {error && <span className="text-red-400 text-xs">{error}</span>}
            <Button onClick={handleSave} loading={saving}>
              Guardar predicciones
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
