"use client";

import type { LeaderboardEntry } from "@/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  highlightId?: string;
}

const rankStyle = (rank: number) => {
  if (rank === 1) return "text-amber-400 font-black text-lg";
  if (rank === 2) return "text-slate-300 font-bold";
  if (rank === 3) return "text-orange-400 font-bold";
  return "text-white/50 font-medium";
};

const rowStyle = (rank: number, isHighlight: boolean) => {
  if (isHighlight) return "bg-amber-400/10 border border-amber-400/30";
  if (rank === 1) return "bg-gradient-to-r from-amber-400/10 to-transparent border border-amber-400/20";
  return "bg-white/3 border border-white/8 hover:bg-white/8";
};

export function LeaderboardTable({ entries, highlightId }: LeaderboardTableProps) {
  if (entries.length === 0) {
    return (
      <div className="text-center py-16 text-white/40">
        <p className="text-5xl mb-4">🏆</p>
        <p className="text-lg font-medium">Clasificación disponible al iniciar el torneo</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/10 bg-white/5">
            <th className="px-4 py-3 text-left text-white/50 font-semibold w-12">#</th>
            <th className="px-4 py-3 text-left text-white/50 font-semibold">Participante</th>
            <th className="px-4 py-3 text-right text-white/50 font-semibold hidden md:table-cell">Grupos</th>
            <th className="px-4 py-3 text-right text-white/50 font-semibold hidden md:table-cell">Fases</th>
            <th className="px-4 py-3 text-right text-white/50 font-semibold hidden md:table-cell">Especiales</th>
            <th className="px-4 py-3 text-right text-white/50 font-semibold">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {entries.map((entry) => {
            const isHighlight = entry.participant_id === highlightId;
            const groupPts = entry.score.group_exact + entry.score.group_result;
            const phasePts =
              (entry.score.round_of_32 ?? 0) +
              entry.score.round_of_16 +
              entry.score.quarter_final +
              entry.score.semi_final +
              entry.score.third_place +
              entry.score.final_teams;
            const specialPts =
              entry.score.champion +
              entry.score.runner_up +
              entry.score.third +
              entry.score.fourth +
              entry.score.top_scorer;

            return (
              <tr
                key={entry.participant_id}
                className={cn(
                  "transition-colors",
                  rowStyle(entry.rank, isHighlight)
                )}
              >
                <td className="px-4 py-3.5">
                  <span className={rankStyle(entry.rank)}>{entry.rank}</span>
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{entry.name}</span>
                    {entry.rank === 1 && <span className="text-base">👑</span>}
                    {entry.prize_eligible && entry.rank <= 2 && (
                      <Badge variant="gold">Premio</Badge>
                    )}
                    {isHighlight && (
                      <Badge variant="info">Tú</Badge>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3.5 text-right hidden md:table-cell text-white/70">
                  {groupPts}
                </td>
                <td className="px-4 py-3.5 text-right hidden md:table-cell text-white/70">
                  {phasePts}
                </td>
                <td className="px-4 py-3.5 text-right hidden md:table-cell text-white/70">
                  {specialPts}
                </td>
                <td className="px-4 py-3.5 text-right">
                  <span className="text-base font-black text-amber-400">
                    {entry.score.total}
                  </span>
                  <span className="text-white/30 text-xs ml-1">pts</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
