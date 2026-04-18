"use client";

import { useEffect, useState } from "react";
import { TEAM_FLAGS, PHASE_LABELS } from "@/lib/wc2026-fixtures";

interface GroupPred { match_id: string; home_goals: number; away_goals: number; }
interface KnockoutPred { phase: string; slot: number; team: string; }
interface Special { champion: string; runner_up: string; third: string; fourth: string; top_scorer: string; }
interface Match { id: string; phase: string; match_group: string; match_number: number; home_team: string; away_team: string; }
interface ParticipantPreds {
  name: string;
  registered_at: string;
  group_predictions: GroupPred[];
  knockout_predictions: KnockoutPred[];
  special: Special | null;
}

const KNOCKOUT_PHASE_ORDER = ["round_of_32", "round_of_16", "quarter_final", "semi_final", "third_place", "final"];

export default function PrediccionesPage() {
  const [data, setData] = useState<{ participants: ParticipantPreds[]; matches: Match[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"grupos" | "eliminatorias" | "especiales">("grupos");

  useEffect(() => {
    fetch("/api/predicciones")
      .then((r) => r.json())
      .then((d) => { setData(d); if (d.participants?.[0]) setSelected(d.participants[0].name); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!data?.participants?.length) return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-3">
      <p className="text-5xl">👀</p>
      <h1 className="text-2xl font-black text-white">Aún no hay predicciones</h1>
      <p className="text-white/50">Las predicciones de los participantes confirmados aparecerán aquí.</p>
    </div>
  );

  const participant = data.participants.find((p) => p.name === selected) ?? data.participants[0];
  const matchMap = new Map(data.matches.map((m) => [m.id, m]));
  const groupMatches = data.matches.filter((m) => m.phase === "group");
  const groups = [...new Set(groupMatches.map((m) => m.match_group))].sort();

  const groupPredMap = new Map(participant.group_predictions.map((p) => [p.match_id, p]));

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-black text-white">Predicciones Públicas</h1>
        <p className="text-white/50 text-sm">
          Total transparencia — todos pueden ver las predicciones de todos. 🔍
        </p>
      </div>

      {/* Participant selector */}
      <div className="space-y-2">
        <p className="text-xs text-white/40 font-semibold uppercase tracking-wider">
          {data.participants.length} participante{data.participants.length !== 1 ? "s" : ""} confirmado{data.participants.length !== 1 ? "s" : ""}
        </p>
        <div className="flex flex-wrap gap-2">
          {data.participants.map((p) => (
            <button
              key={p.name}
              onClick={() => setSelected(p.name)}
              className={`px-3 py-1.5 rounded-xl text-sm font-semibold transition-all border ${
                selected === p.name
                  ? "bg-amber-400 text-black border-amber-400"
                  : "bg-white/5 text-white/60 border-white/10 hover:text-white hover:border-white/30"
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/5 rounded-xl p-1 w-fit">
        {(["grupos", "eliminatorias", "especiales"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold capitalize transition-all ${
              activeTab === t ? "bg-amber-400 text-black" : "text-white/50 hover:text-white"
            }`}
          >
            {t === "grupos" ? "⚽ Grupos" : t === "eliminatorias" ? "🔥 Eliminatorias" : "⭐ Especiales"}
          </button>
        ))}
      </div>

      {/* GROUP STAGE */}
      {activeTab === "grupos" && (
        <div className="space-y-6">
          {groups.map((group) => {
            const gMatches = groupMatches.filter((m) => m.match_group === group);
            return (
              <div key={group}>
                <h3 className="text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Grupo {group}</h3>
                <div className="rounded-2xl border border-white/10 overflow-hidden">
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-white/5">
                      {gMatches.map((match) => {
                        const pred = groupPredMap.get(match.id);
                        return (
                          <tr key={match.id} className="hover:bg-white/3 transition-colors">
                            <td className="px-4 py-2.5 text-right text-white/80 w-[38%]">
                              {TEAM_FLAGS[match.home_team] ?? ""} {match.home_team}
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              {pred != null ? (
                                <span className="font-black text-amber-400 tabular-nums">
                                  {pred.home_goals} – {pred.away_goals}
                                </span>
                              ) : (
                                <span className="text-white/20 text-xs">—</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-left text-white/80 w-[38%]">
                              {TEAM_FLAGS[match.away_team] ?? ""} {match.away_team}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* KNOCKOUT */}
      {activeTab === "eliminatorias" && (
        <div className="space-y-6">
          {KNOCKOUT_PHASE_ORDER.map((phase) => {
            const phasePreds = participant.knockout_predictions
              .filter((p) => p.phase === phase)
              .sort((a, b) => a.slot - b.slot);
            if (phasePreds.length === 0) return null;
            return (
              <div key={phase}>
                <h3 className="text-xs font-bold text-white/40 uppercase tracking-wider mb-2">
                  {PHASE_LABELS[phase] ?? phase}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {phasePreds.map((p) => (
                    <div
                      key={`${p.phase}-${p.slot}`}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-400/20 bg-amber-400/5 text-sm font-semibold text-amber-300"
                    >
                      <span>{TEAM_FLAGS[p.team] ?? "🏳️"}</span>
                      <span>{p.team}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          {participant.knockout_predictions.length === 0 && (
            <p className="text-white/30 text-sm">Este participante aún no ha ingresado predicciones de eliminatorias.</p>
          )}
        </div>
      )}

      {/* SPECIAL */}
      {activeTab === "especiales" && (
        <div className="rounded-2xl border border-white/10 overflow-hidden">
          {participant.special ? (
            <table className="w-full text-sm">
              <tbody className="divide-y divide-white/5">
                {[
                  { label: "🏆 Campeón", value: participant.special.champion },
                  { label: "🥈 Sub-campeón", value: participant.special.runner_up },
                  { label: "🥉 Tercer lugar", value: participant.special.third },
                  { label: "4️⃣ Cuarto lugar", value: participant.special.fourth },
                  { label: "⚽ Goleador", value: participant.special.top_scorer },
                ].map(({ label, value }) => (
                  <tr key={label} className="hover:bg-white/3 transition-colors">
                    <td className="px-5 py-3 text-white/50 font-medium">{label}</td>
                    <td className="px-5 py-3 text-right font-bold text-white">
                      {value ? (
                        <span>{TEAM_FLAGS[value] ?? ""} {value}</span>
                      ) : (
                        <span className="text-white/20 font-normal text-xs">Sin predecir</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="px-5 py-6 text-white/30 text-sm text-center">
              Este participante aún no ha ingresado predicciones especiales.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
