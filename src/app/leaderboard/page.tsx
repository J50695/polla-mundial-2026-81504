import { LeaderboardTable } from "@/components/leaderboard/LeaderboardTable";
import { Badge } from "@/components/ui/Badge";
import { formatCOP } from "@/lib/utils";
import type { LeaderboardEntry } from "@/types";

const ENTRY_FEE = 150_000;

async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/leaderboard`,
      { next: { revalidate: 30 } }
    );
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export default async function LeaderboardPage() {
  const entries = await getLeaderboard();
  const total = entries.length;
  const pot = total * ENTRY_FEE;
  const isLive = total >= 20;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8">
      {/* Header */}
      <div className="text-center space-y-3">
        <Badge variant={isLive ? "success" : "warning"}>
          {isLive ? "🟢 En Vivo" : `⏳ ${total}/20 participantes`}
        </Badge>
        <h1 className="text-4xl font-black text-white">Clasificación</h1>
        <p className="text-white/50">Mundial 2026 · USA · México · Canadá</p>
      </div>

      {/* Prize summary */}
      {total > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
            <p className="text-2xl font-black text-white">{total}</p>
            <p className="text-xs text-white/40 mt-1">Participantes</p>
          </div>
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 text-center">
            <p className="text-xl font-black text-amber-400">{formatCOP(Math.floor(pot * 0.7))}</p>
            <p className="text-xs text-white/40 mt-1">🥇 Premio 1°</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
            <p className="text-xl font-black text-white">{formatCOP(Math.floor(pot * 0.3))}</p>
            <p className="text-xs text-white/40 mt-1">🥈 Premio 2°</p>
          </div>
        </div>
      )}

      {/* Table */}
      <LeaderboardTable entries={entries} />

      {!isLive && total < 20 && (
        <p className="text-center text-sm text-white/30">
          Faltan {20 - total} personas para activar el torneo.{" "}
          <a href="/register" className="text-amber-400 hover:underline">
            ¡Inscríbete ya!
          </a>
        </p>
      )}

      <p className="text-center text-xs text-white/20">
        Actualizado cada 30 segundos durante el torneo
      </p>
    </div>
  );
}
