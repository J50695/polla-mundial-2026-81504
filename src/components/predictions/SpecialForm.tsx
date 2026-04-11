"use client";

import { useState } from "react";
import type { SpecialPrediction } from "@/types";
import { ALL_TEAMS, TEAM_FLAGS } from "@/lib/wc2026-fixtures";
import { POINTS } from "@/lib/scoring";
import { cn } from "@/lib/utils";

interface SpecialFormProps {
  initial?: Partial<SpecialPrediction & { top_scorer: string }>;
  onChange: (vals: SpecialPrediction & { top_scorer: string }) => void;
  locked?: boolean;
}

const FIELDS: {
  key: keyof SpecialPrediction | "top_scorer";
  label: string;
  pts: number;
  emoji: string;
  isPlayer?: boolean;
}[] = [
  { key: "champion", label: "Campeón", pts: POINTS.CHAMPION, emoji: "🥇" },
  { key: "runner_up", label: "Sub-campeón", pts: POINTS.RUNNER_UP, emoji: "🥈" },
  { key: "third", label: "Tercer Lugar", pts: POINTS.THIRD_PLACE, emoji: "🥉" },
  { key: "fourth", label: "Cuarto Lugar", pts: POINTS.FOURTH_PLACE, emoji: "4️⃣" },
  { key: "top_scorer", label: "Goleador del Mundial", pts: POINTS.TOP_SCORER, emoji: "⚽", isPlayer: true },
];

export function SpecialForm({ initial = {}, onChange, locked }: SpecialFormProps) {
  const [vals, setVals] = useState<Record<string, string>>(
    () => ({
      champion: initial.champion ?? "",
      runner_up: initial.runner_up ?? "",
      third: initial.third ?? "",
      fourth: initial.fourth ?? "",
      top_scorer: initial.top_scorer ?? "",
    })
  );
  const [searches, setSearches] = useState<Record<string, string>>({});

  function set(key: string, value: string) {
    const next = { ...vals, [key]: value };
    setVals(next);
    setSearches((s) => ({ ...s, [key]: "" }));
    onChange(next as unknown as SpecialPrediction & { top_scorer: string });
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-white/50">
        Estas predicciones se suman al puntaje final y pueden decidir el ganador.
      </p>

      {FIELDS.map(({ key, label, pts, emoji, isPlayer }) => {
        const selected = vals[key];
        const sq = searches[key] ?? "";
        const list = isPlayer
          ? [] // top scorer is free text
          : ALL_TEAMS.filter(
              (t) =>
                t.toLowerCase().includes(sq.toLowerCase()) &&
                t !== selected
            );

        return (
          <div
            key={key}
            className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-4"
          >
            <span className="text-2xl w-8 text-center">{emoji}</span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-white mb-1">{label}</p>
              <p className="text-xs text-amber-400">+{pts} puntos</p>
            </div>
            <div className="w-52 relative">
              {selected && !locked ? (
                <button
                  onClick={() => set(key, "")}
                  className="w-full rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2.5 text-left text-sm font-semibold text-amber-300 hover:bg-amber-400/20 transition-colors flex items-center gap-1.5"
                >
                  {!isPlayer && <span>{TEAM_FLAGS[selected] ?? "🏳️"}</span>}
                  <span className="truncate">{selected}</span>
                  <span className="ml-auto text-amber-400/60 text-xs">✕</span>
                </button>
              ) : selected && locked ? (
                <div className="w-full rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2.5 text-sm font-semibold text-amber-300 flex items-center gap-1.5">
                  {!isPlayer && <span>{TEAM_FLAGS[selected] ?? "🏳️"}</span>}
                  <span className="truncate">{selected}</span>
                </div>
              ) : isPlayer ? (
                <input
                  type="text"
                  placeholder="Nombre del jugador"
                  disabled={locked}
                  value={sq || vals[key]}
                  onChange={(e) => {
                    setSearches((s) => ({ ...s, [key]: e.target.value }));
                    set(key, e.target.value);
                  }}
                  className={cn(
                    "w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white placeholder:text-white/30",
                    "focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-amber-400/50",
                    "disabled:opacity-50"
                  )}
                />
              ) : (
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Buscar equipo..."
                    disabled={locked}
                    value={sq}
                    onChange={(e) => setSearches((s) => ({ ...s, [key]: e.target.value }))}
                    className={cn(
                      "w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white placeholder:text-white/30",
                      "focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-amber-400/50",
                      "disabled:opacity-50"
                    )}
                  />
                  {sq && list.length > 0 && (
                    <div className="absolute z-20 mt-1 w-full rounded-xl border border-white/15 bg-zinc-900 shadow-xl max-h-40 overflow-y-auto">
                      {list.slice(0, 6).map((t) => (
                        <button
                          key={t}
                          onMouseDown={() => set(key, t)}
                          className="w-full px-3 py-2 text-left text-sm text-white hover:bg-amber-400/15 flex items-center gap-2"
                        >
                          <span>{TEAM_FLAGS[t] ?? "🏳️"}</span>
                          {t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
