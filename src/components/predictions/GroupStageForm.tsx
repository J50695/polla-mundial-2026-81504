"use client";

import { useState } from "react";
import type { Match } from "@/types";
import { TEAM_FLAGS } from "@/lib/wc2026-fixtures";
import { formatMatchDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

export interface GroupScorePrediction {
  match_id: string;
  home_goals: number;
  away_goals: number;
}

interface GroupStageFormProps {
  matches: Match[];
  initial?: GroupScorePrediction[];
  onChange: (predictions: GroupScorePrediction[]) => void;
  locked?: boolean;
}

const GROUPS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];

export function GroupStageForm({
  matches,
  initial = [],
  onChange,
  locked,
}: GroupStageFormProps) {
  const [predictions, setPredictions] = useState<Record<string, { home: number; away: number }>>(
    () => {
      const map: Record<string, { home: number; away: number }> = {};
      for (const p of initial) {
        map[p.match_id] = { home: p.home_goals, away: p.away_goals };
      }
      return map;
    }
  );

  const [activeGroup, setActiveGroup] = useState("A");

  function update(matchId: string, side: "home" | "away", val: string) {
    const num = Math.max(0, Math.min(20, parseInt(val) || 0));
    const next = {
      ...predictions,
      [matchId]: {
        ...predictions[matchId],
        home: predictions[matchId]?.home ?? 0,
        away: predictions[matchId]?.away ?? 0,
        [side]: num,
      },
    };
    setPredictions(next);
    onChange(
      Object.entries(next).map(([match_id, v]) => ({
        match_id,
        home_goals: v.home,
        away_goals: v.away,
      }))
    );
  }

  const groupMatches = matches.filter((m) => m.group === activeGroup);

  return (
    <div className="space-y-5">
      {/* Group tabs */}
      <div className="flex flex-wrap gap-1.5">
        {GROUPS.map((g) => {
          const filled = matches
            .filter((m) => m.group === g)
            .every((m) => predictions[m.id] !== undefined);
          return (
            <button
              key={g}
              onClick={() => setActiveGroup(g)}
              translate="no"
              className={cn(
                "w-9 h-9 rounded-lg text-sm font-bold transition-all relative",
                activeGroup === g
                  ? "bg-amber-400 text-black"
                  : "bg-white/10 text-white/70 hover:bg-white/20"
              )}
            >
              <span translate="no">{g}</span>
              {filled && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Matches for selected group */}
      <div className="space-y-3">
        {groupMatches.map((match) => {
          const pred = predictions[match.id];
          return (
            <div
              key={match.id}
              className="rounded-xl border border-white/10 bg-white/5 p-4"
            >
              <p className="text-xs text-white/40 mb-3">{formatMatchDate(match.scheduled_at)} · {match.city}</p>
              <div className="flex items-center gap-3">
                {/* Home */}
                <div className="flex-1 flex items-center gap-2 justify-end">
                  <span className="text-sm font-semibold text-white text-right">
                    {TEAM_FLAGS[match.home_team] ?? ""} {match.home_team}
                  </span>
                </div>

                {/* Score inputs */}
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={pred?.home ?? ""}
                    placeholder="0"
                    disabled={locked}
                    onChange={(e) => update(match.id, "home", e.target.value)}
                    className={cn(
                      "w-12 h-12 text-center text-xl font-black rounded-xl border",
                      "bg-white/5 text-white border-white/20",
                      "focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-amber-400",
                      "disabled:opacity-50 disabled:cursor-not-allowed",
                      "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                    )}
                  />
                  <span className="text-white/50 font-black text-lg">–</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={pred?.away ?? ""}
                    placeholder="0"
                    disabled={locked}
                    onChange={(e) => update(match.id, "away", e.target.value)}
                    className={cn(
                      "w-12 h-12 text-center text-xl font-black rounded-xl border",
                      "bg-white/5 text-white border-white/20",
                      "focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-amber-400",
                      "disabled:opacity-50 disabled:cursor-not-allowed",
                      "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                    )}
                  />
                </div>

                {/* Away */}
                <div className="flex-1 flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">
                    {TEAM_FLAGS[match.away_team] ?? ""} {match.away_team}
                  </span>
                </div>
              </div>

              {/* Points hint */}
              <p className="text-center text-xs text-white/30 mt-2">
                Marcador exacto: +5 pts · Resultado correcto: +3 pts
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
