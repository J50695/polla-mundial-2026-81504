"use client";

import { useState } from "react";
import type { Phase } from "@/types";
import { ALL_TEAMS, TEAM_FLAGS } from "@/lib/wc2026-fixtures";
import { POINTS } from "@/lib/scoring";
import { cn } from "@/lib/utils";

export interface KnockoutPred {
  phase: Phase;
  slot: number;
  team: string;
}

interface KnockoutFormProps {
  initial?: KnockoutPred[];
  onChange: (preds: KnockoutPred[]) => void;
  locked?: boolean;
}

const PHASE_CONFIG: {
  phase: Phase;
  label: string;
  slots: number;
  pts: number;
  emoji: string;
}[] = [
  { phase: "round_of_32", label: "Ronda de 32", slots: 32, pts: POINTS.ROUND_OF_32_TEAM, emoji: "🌍" },
  { phase: "round_of_16", label: "Octavos de Final", slots: 16, pts: POINTS.ROUND_OF_16_TEAM, emoji: "⚽" },
  { phase: "quarter_final", label: "Cuartos de Final", slots: 8, pts: POINTS.QUARTER_FINAL_TEAM, emoji: "🔥" },
  { phase: "semi_final", label: "Semifinales", slots: 4, pts: POINTS.SEMI_FINAL_TEAM, emoji: "⚡" },
  { phase: "third_place", label: "Partido por 3° Puesto", slots: 2, pts: POINTS.THIRD_PLACE_TEAM, emoji: "🥉" },
  { phase: "final", label: "Gran Final", slots: 2, pts: POINTS.FINAL_TEAM, emoji: "🏆" },
];

export function KnockoutForm({ initial = [], onChange, locked }: KnockoutFormProps) {
  const [preds, setPreds] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const p of initial) {
      map[`${p.phase}-${p.slot}`] = p.team;
    }
    return map;
  });

  const [search, setSearch] = useState<Record<string, string>>({});

  function setTeam(phase: Phase, slot: number, team: string) {
    const key = `${phase}-${slot}`;
    const next = { ...preds, [key]: team };
    setPreds(next);
    setSearch((s) => ({ ...s, [key]: "" }));
    onChange(
      Object.entries(next).map(([k, t]) => {
        const [ph, sl] = k.split("-").reduce<[string, string]>(
          (acc, part, i) => {
            if (i === 0) return [part, acc[1]];
            return [acc[0], acc[1] ? acc[1] : part];
          },
          ["", ""]
        );
        // reconstruct phase key (phase may have underscores)
        const [phaseKey, slotStr] = k.split(/(?=\d+$)/);
        return {
          phase: phaseKey.replace(/-$/, "") as Phase,
          slot: parseInt(slotStr),
          team: t,
        };
      })
    );
  }

  // Better key split
  function parseKey(key: string): { phase: Phase; slot: number } {
    const lastDash = key.lastIndexOf("-");
    return {
      phase: key.substring(0, lastDash) as Phase,
      slot: parseInt(key.substring(lastDash + 1)),
    };
  }

  function handleChange(phase: Phase, slot: number, team: string) {
    const key = `${phase}-${slot}`;
    const next = { ...preds, [key]: team };
    setPreds(next);
    onChange(
      Object.entries(next).map(([k, t]) => {
        const { phase: ph, slot: sl } = parseKey(k);
        return { phase: ph, slot: sl, team: t };
      })
    );
  }

  return (
    <div className="space-y-8">
      {PHASE_CONFIG.map(({ phase, label, slots, pts, emoji }) => {
        const filled = Array.from({ length: slots }, (_, i) => i + 1).filter(
          (slot) => preds[`${phase}-${slot}`]
        ).length;

        return (
          <div key={phase}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">{emoji}</span>
              <h3 className="text-base font-bold text-white">{label}</h3>
              <span className="ml-auto text-xs text-amber-400 font-semibold">
                +{pts} pts/equipo
              </span>
              <span className="text-xs text-white/40">
                {filled}/{slots}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {Array.from({ length: slots }, (_, i) => i + 1).map((slot) => {
                const key = `${phase}-${slot}`;
                const selected = preds[key];
                const sq = search[key] ?? "";
                const filtered = ALL_TEAMS.filter(
                  (t) =>
                    t.toLowerCase().includes(sq.toLowerCase()) &&
                    t !== selected
                );

                return (
                  <div key={slot} className="relative">
                    {selected && !locked ? (
                      <button
                        onClick={() => {
                          const next = { ...preds };
                          delete next[key];
                          setPreds(next);
                          onChange(
                            Object.entries(next).map(([k, t]) => {
                              const { phase: ph, slot: sl } = parseKey(k);
                              return { phase: ph, slot: sl, team: t };
                            })
                          );
                        }}
                        className="w-full rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2.5 text-left text-sm font-semibold text-amber-300 hover:bg-amber-400/20 transition-colors flex items-center gap-1.5"
                      >
                        <span>{TEAM_FLAGS[selected] ?? "🏳️"}</span>
                        <span className="truncate">{selected}</span>
                        <span className="ml-auto text-amber-400/60 text-xs">✕</span>
                      </button>
                    ) : selected && locked ? (
                      <div className="w-full rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2.5 text-sm font-semibold text-amber-300 flex items-center gap-1.5">
                        <span>{TEAM_FLAGS[selected] ?? "🏳️"}</span>
                        <span className="truncate">{selected}</span>
                      </div>
                    ) : (
                      <div className="group relative">
                        <input
                          type="text"
                          placeholder={`Equipo ${slot}`}
                          disabled={locked}
                          value={sq}
                          onChange={(e) =>
                            setSearch((s) => ({ ...s, [key]: e.target.value }))
                          }
                          className={cn(
                            "w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white placeholder:text-white/30",
                            "focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-amber-400/50",
                            "disabled:opacity-50"
                          )}
                        />
                        {sq && filtered.length > 0 && (
                          <div className="absolute z-20 mt-1 w-full rounded-xl border border-white/15 bg-zinc-900 shadow-xl max-h-40 overflow-y-auto">
                            {filtered.slice(0, 8).map((t) => (
                              <button
                                key={t}
                                onMouseDown={() => handleChange(phase, slot, t)}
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
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
