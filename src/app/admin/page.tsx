"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import type { Participant, Match } from "@/types";
import { formatCOP, formatMatchDate } from "@/lib/utils";
import { PHASE_LABELS, ALL_TEAMS } from "@/lib/wc2026-fixtures";

const ENTRY_FEE = 150_000;

interface AdminData {
  participants: Participant[];
  matches: Match[];
  config: { predictions_locked: boolean; registration_open: boolean };
}

interface ActualSpecial {
  champion: string;
  runner_up: string;
  third: string;
  fourth: string;
  top_scorer: string;
}

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState<"participants" | "results" | "specials" | "config">("participants");
  const [resultInputs, setResultInputs] = useState<Record<string, { home: string; away: string }>>({});
  const [savingResult, setSavingResult] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [togglingConfig, setTogglingConfig] = useState<string | null>(null);

  // Special / actual results state
  const [actualSpecial, setActualSpecial] = useState<ActualSpecial>({
    champion: "", runner_up: "", third: "", fourth: "", top_scorer: "",
  });
  const [savingSpecial, setSavingSpecial] = useState(false);

  function auth() {
    if (password === process.env.NEXT_PUBLIC_ADMIN_PASSWORD || password === "admin2026") {
      setAuthed(true);
      loadData();
      loadActualResults();
    } else {
      setStatusMsg("Contraseña incorrecta");
    }
  }

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/data");
      const d = await res.json();
      setData(d);
    } catch {
      setStatusMsg("Error cargando datos");
    } finally {
      setLoading(false);
    }
  }

  async function loadActualResults() {
    try {
      const res = await fetch("/api/admin/actual-results");
      const d = await res.json();
      if (d) setActualSpecial(d);
    } catch { /* silent */ }
  }

  async function updatePaymentStatus(id: string, status: "confirmed" | "rejected") {
    await fetch("/api/admin/payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participant_id: id, status }),
    });
    loadData();
  }

  async function syncResults(full = false) {
    setSyncing(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/sync-results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret: process.env.NEXT_PUBLIC_SYNC_SECRET, full }),
      });
      const d = await res.json();
      if (d.ok) {
        setStatusMsg(`✓ Sincronizado — ${d.updated} partido(s) actualizado(s)`);
        loadData();
      } else {
        setStatusMsg(`Error: ${d.error}`);
      }
    } catch {
      setStatusMsg("Error de conexión al sincronizar");
    } finally {
      setSyncing(false);
    }
  }

  async function saveResult(matchId: string) {
    const inp = resultInputs[matchId];
    if (!inp) return;
    setSavingResult(matchId);
    try {
      await fetch("/api/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          match_id: matchId,
          home_goals: parseInt(inp.home),
          away_goals: parseInt(inp.away),
        }),
      });
      setStatusMsg("Resultado guardado ✓");
      loadData();
    } catch {
      setStatusMsg("Error guardando resultado");
    } finally {
      setSavingResult(null);
    }
  }

  async function toggleConfig(field: "registration_open" | "predictions_locked") {
    if (!data) return;
    setTogglingConfig(field);
    const newVal = !data.config[field];
    try {
      await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field, value: newVal }),
      });
      setData((d) => d ? { ...d, config: { ...d.config, [field]: newVal } } : d);
      setStatusMsg(`${field === "registration_open" ? "Registro" : "Predicciones"} ${newVal ? "activado/as" : "desactivado/as"} ✓`);
    } catch {
      setStatusMsg("Error actualizando config");
    } finally {
      setTogglingConfig(null);
    }
  }

  async function saveSpecial() {
    setSavingSpecial(true);
    try {
      const res = await fetch("/api/admin/actual-results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(actualSpecial),
      });
      const d = await res.json();
      if (d.ok) {
        setStatusMsg("Resultados especiales guardados ✓ — Recalculando puntajes...");
        // Trigger leaderboard recompute via sync
        await fetch("/api/sync-results", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ secret: process.env.NEXT_PUBLIC_SYNC_SECRET, full: true }),
        });
        setStatusMsg("Resultados especiales guardados y puntajes recalculados ✓");
      } else {
        setStatusMsg(`Error: ${d.error}`);
      }
    } catch {
      setStatusMsg("Error guardando");
    } finally {
      setSavingSpecial(false);
    }
  }

  if (!authed) {
    return (
      <div className="max-w-sm mx-auto px-4 py-20 space-y-4">
        <h1 className="text-2xl font-black text-white text-center">Panel Admin</h1>
        <Input
          type="password"
          label="Contraseña"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && auth()}
        />
        {statusMsg && <p className="text-red-400 text-sm text-center">{statusMsg}</p>}
        <Button onClick={auth} className="w-full">Entrar</Button>
      </div>
    );
  }

  const confirmed = data?.participants.filter((p) => p.payment_status === "confirmed") ?? [];
  const pending = data?.participants.filter((p) => p.payment_status === "pending") ?? [];
  const pot = confirmed.length * ENTRY_FEE;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-2xl font-black text-white">Panel de Administración</h1>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={loadData} loading={loading}>
            Actualizar
          </Button>
          <Button variant="secondary" size="sm" onClick={() => syncResults(false)} loading={syncing}>
            ⚡ Sync Resultados
          </Button>
          <Button variant="ghost" size="sm" onClick={() => syncResults(true)} loading={syncing}>
            Sync Completo
          </Button>
        </div>
      </div>

      {/* Sync info banner */}
      <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 px-4 py-3 text-sm text-amber-300 flex items-center gap-3">
        <span className="text-lg">⚽</span>
        <div>
          <p className="font-semibold">Resultados manuales activos</p>
          <p className="text-amber-400/60 text-xs">
            Ingresa los resultados en la pestaña &quot;Resultados&quot; después de cada partido.
            El botón &quot;Sync Resultados&quot; intenta API-Football (requiere plan de pago para datos WC2026).
          </p>
        </div>
      </div>

      {statusMsg && (
        <p className="text-emerald-400 text-sm bg-emerald-400/10 rounded-xl px-4 py-2">
          {statusMsg}
        </p>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <p className="text-3xl font-black text-amber-400">{confirmed.length}</p>
          <p className="text-xs text-white/40 mt-1">Confirmados</p>
        </Card>
        <Card>
          <p className="text-3xl font-black text-white">{pending.length}</p>
          <p className="text-xs text-white/40 mt-1">Pendientes</p>
        </Card>
        <Card>
          <p className="text-xl font-black text-white">{formatCOP(pot)}</p>
          <p className="text-xs text-white/40 mt-1">Pozo total</p>
        </Card>
        <Card>
          <p className="text-xl font-black text-amber-400">{formatCOP(Math.floor(pot * 0.7))}</p>
          <p className="text-xs text-white/40 mt-1">Premio 1°</p>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/5 rounded-xl p-1 w-fit flex-wrap">
        {(["participants", "results", "specials", "config"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeTab === t ? "bg-amber-400 text-black" : "text-white/50 hover:text-white"
            }`}
          >
            {t === "participants" ? "Participantes" : t === "results" ? "Resultados" : t === "specials" ? "⭐ Especiales" : "Config"}
          </button>
        ))}
      </div>

      {/* PARTICIPANTS TAB */}
      {activeTab === "participants" && (
        <div className="space-y-3">
          {pending.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-amber-400 mb-2">Pagos Pendientes ({pending.length})</h2>
              {pending.map((p) => (
                <div key={p.id} className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 flex items-center gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white">{p.name}</p>
                    <p className="text-xs text-white/40">{p.email} · {p.whatsapp}</p>
                    <p className="text-xs text-amber-400 mt-1">Ref: {p.payment_reference}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" variant="secondary" onClick={() => updatePaymentStatus(p.id, "confirmed")}>
                      ✓ Confirmar
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => updatePaymentStatus(p.id, "rejected")}>
                      ✕
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div>
            <h2 className="text-sm font-bold text-emerald-400 mb-2">Confirmados ({confirmed.length})</h2>
            {confirmed.length === 0 ? (
              <p className="text-white/30 text-sm">Sin participantes confirmados aún.</p>
            ) : (
              <div className="rounded-2xl border border-white/10 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/5">
                      <th className="px-4 py-2 text-left text-white/50">Nombre</th>
                      <th className="px-4 py-2 text-left text-white/50 hidden sm:table-cell">Email</th>
                      <th className="px-4 py-2 text-left text-white/50 hidden md:table-cell">WhatsApp</th>
                      <th className="px-4 py-2 text-left text-white/50">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {confirmed.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-2.5 text-white font-medium">{p.name}</td>
                        <td className="px-4 py-2.5 text-white/60 hidden sm:table-cell">{p.email}</td>
                        <td className="px-4 py-2.5 text-white/60 hidden md:table-cell">{p.whatsapp}</td>
                        <td className="px-4 py-2.5"><Badge variant="success">Confirmado</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* RESULTS TAB */}
      {activeTab === "results" && (
        <div className="space-y-4">
          <p className="text-sm text-white/50">
            Ingresa los resultados reales después de cada partido. El sistema recalcula los puntajes automáticamente.
          </p>

          {(["group", "round_of_32", "round_of_16", "quarter_final", "semi_final", "third_place", "final"] as const).map((phase) => {
            const phaseMatches = data?.matches.filter((m) => m.phase === phase) ?? [];
            if (phaseMatches.length === 0) return null;

            return (
              <div key={phase}>
                <h3 className="text-sm font-bold text-white/70 mb-2">{PHASE_LABELS[phase]}</h3>
                <div className="space-y-2">
                  {phaseMatches.map((match) => {
                    const inp = resultInputs[match.id] ?? {
                      home: match.home_goals?.toString() ?? "",
                      away: match.away_goals?.toString() ?? "",
                    };
                    return (
                      <div key={match.id} className="rounded-xl border border-white/10 bg-white/5 p-3 flex items-center gap-3">
                        <div className="flex-1 text-sm">
                          <p className="text-white font-medium">
                            {match.home_team} vs {match.away_team}
                          </p>
                          <p className="text-xs text-white/30">{formatMatchDate(match.scheduled_at)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            value={inp.home}
                            onChange={(e) =>
                              setResultInputs((r) => ({ ...r, [match.id]: { ...inp, home: e.target.value } }))
                            }
                            className="w-10 h-9 text-center font-bold rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-amber-400/60"
                          />
                          <span className="text-white/40">–</span>
                          <input
                            type="number"
                            min={0}
                            value={inp.away}
                            onChange={(e) =>
                              setResultInputs((r) => ({ ...r, [match.id]: { ...inp, away: e.target.value } }))
                            }
                            className="w-10 h-9 text-center font-bold rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-amber-400/60"
                          />
                          <Button
                            size="sm"
                            loading={savingResult === match.id}
                            onClick={() => saveResult(match.id)}
                          >
                            Guardar
                          </Button>
                          {match.home_goals != null && (
                            <Badge variant="success">
                              {match.home_goals}–{match.away_goals}
                            </Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SPECIALS TAB */}
      {activeTab === "specials" && (
        <Card>
          <CardHeader>
            <CardTitle>⭐ Resultados Especiales Reales</CardTitle>
          </CardHeader>
          <p className="text-xs text-white/40 mb-4">
            Ingresa los ganadores reales del torneo. Los puntajes se recalculan al guardar.
          </p>
          <div className="space-y-4">
            {(["champion", "runner_up", "third", "fourth"] as const).map((key) => {
              const labels: Record<string, string> = {
                champion: "🏆 Campeón",
                runner_up: "🥈 Sub-campeón",
                third: "🥉 Tercer lugar",
                fourth: "4️⃣ Cuarto lugar",
              };
              return (
                <div key={key}>
                  <label className="block text-sm font-medium text-white/70 mb-1">{labels[key]}</label>
                  <select
                    value={actualSpecial[key]}
                    onChange={(e) => setActualSpecial((s) => ({ ...s, [key]: e.target.value }))}
                    className="w-full rounded-xl bg-white/10 border border-white/20 text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/60"
                  >
                    <option value="">— Sin definir —</option>
                    {ALL_TEAMS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              );
            })}

            <div>
              <label className="block text-sm font-medium text-white/70 mb-1">⚽ Goleador del Mundial</label>
              <input
                type="text"
                placeholder="Ej: Lionel Messi"
                value={actualSpecial.top_scorer}
                onChange={(e) => setActualSpecial((s) => ({ ...s, top_scorer: e.target.value }))}
                className="w-full rounded-xl bg-white/10 border border-white/20 text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/60 placeholder:text-white/30"
              />
            </div>

            <Button onClick={saveSpecial} loading={savingSpecial} className="w-full">
              Guardar y Recalcular Puntajes
            </Button>
          </div>
        </Card>
      )}

      {/* CONFIG TAB */}
      {activeTab === "config" && data && (
        <Card>
          <CardHeader>
            <CardTitle>Configuración del Torneo</CardTitle>
          </CardHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-white font-medium">Registro abierto</p>
                <p className="text-xs text-white/40">Permite nuevas inscripciones</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={data.config.registration_open ? "success" : "danger"}>
                  {data.config.registration_open ? "Abierto" : "Cerrado"}
                </Badge>
                <Button
                  size="sm"
                  variant={data.config.registration_open ? "danger" : "secondary"}
                  loading={togglingConfig === "registration_open"}
                  onClick={() => toggleConfig("registration_open")}
                >
                  {data.config.registration_open ? "Cerrar registro" : "Abrir registro"}
                </Button>
              </div>
            </div>

            <div className="h-px bg-white/10" />

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-white font-medium">Predicciones bloqueadas</p>
                <p className="text-xs text-white/40">Bloquear antes de que empiece el torneo (11 Jun 2026)</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={data.config.predictions_locked ? "danger" : "success"}>
                  {data.config.predictions_locked ? "Bloqueadas" : "Abiertas"}
                </Badge>
                <Button
                  size="sm"
                  variant={data.config.predictions_locked ? "secondary" : "danger"}
                  loading={togglingConfig === "predictions_locked"}
                  onClick={() => toggleConfig("predictions_locked")}
                >
                  {data.config.predictions_locked ? "Desbloquear" : "Bloquear predicciones"}
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
