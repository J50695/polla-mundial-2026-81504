import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { formatCOP } from "@/lib/utils";
import { POINTS } from "@/lib/scoring";

const ENTRY_FEE = 150_000;

const scoring = [
  { label: "Marcador exacto (grupos)", pts: POINTS.GROUP_EXACT_SCORE + POINTS.GROUP_CORRECT_RESULT, detail: "5 pts marcador + 3 pts resultado" },
  { label: "Resultado correcto (grupos)", pts: POINTS.GROUP_CORRECT_RESULT, detail: "Gana local, empate o gana visitante" },
  { label: "Equipo en Ronda de 32", pts: POINTS.ROUND_OF_32_TEAM, detail: "Por cada equipo acertado" },
  { label: "Equipo en Octavos", pts: POINTS.ROUND_OF_16_TEAM, detail: "Por cada equipo acertado" },
  { label: "Equipo en Cuartos", pts: POINTS.QUARTER_FINAL_TEAM, detail: "Por cada equipo acertado" },
  { label: "Equipo en Semis", pts: POINTS.SEMI_FINAL_TEAM, detail: "Por cada equipo acertado" },
  { label: "Equipo 3° Puesto", pts: POINTS.THIRD_PLACE_TEAM, detail: "Por cada equipo acertado" },
  { label: "Equipo en Final", pts: POINTS.FINAL_TEAM, detail: "Por cada equipo acertado" },
  { label: "Cuarto lugar exacto", pts: POINTS.FOURTH_PLACE, detail: "" },
  { label: "Tercer lugar exacto", pts: POINTS.THIRD_PLACE, detail: "" },
  { label: "Sub-campeón exacto", pts: POINTS.RUNNER_UP, detail: "" },
  { label: "Campeón exacto", pts: POINTS.CHAMPION, detail: "" },
  { label: "Goleador del Mundial", pts: POINTS.TOP_SCORER, detail: "" },
];

const steps = [
  { num: "01", title: "Inscríbete", desc: "Llena el formulario con tus datos y la referencia del pago." },
  { num: "02", title: "Paga", desc: `Consigna ${formatCOP(ENTRY_FEE)} a Bancolombia 1012-2350967 a nombre de William Marin.` },
  { num: "03", title: "Predice", desc: "Ingresa tus predicciones directamente en la app con tu enlace único." },
  { num: "04", title: "Gana", desc: "Sigue la clasificación en tiempo real y recibe tu premio." },
];

export default function HomePage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-20">
      {/* Hero */}
      <section className="text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 text-amber-400 text-sm font-semibold">
          🌎 FIFA World Cup 2026 · USA · México · Canadá
        </div>

        <h1 className="text-5xl sm:text-7xl font-black text-white leading-none tracking-tight">
          LA POLLA<br />
          <span className="bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
            MUNDIAL
          </span>
        </h1>

        <p className="text-white/60 text-lg max-w-xl mx-auto leading-relaxed">
          Predice todos los resultados del Mundial 2026, compite con amigos
          y gana el acumulado. Todo desde la app.
        </p>

        <div className="flex flex-wrap gap-3 justify-center">
          <Link href="/register">
            <Button size="lg">
              ⚽ Inscribirme · {formatCOP(ENTRY_FEE)}
            </Button>
          </Link>
          <Link href="/leaderboard">
            <Button size="lg" variant="secondary">
              🏆 Ver Clasificación
            </Button>
          </Link>
          <Link href="/predicciones">
            <Button size="lg" variant="secondary">
              🔍 Ver Predicciones
            </Button>
          </Link>
        </div>

        <p className="text-xs text-white/30">
          Mínimo 20 participantes · Si no se alcanza el mínimo se devuelve el dinero
        </p>
        <p className="text-xs text-amber-400/70 font-medium">
          🎯 Puedes comprar varios puestos con una sola inscripción — cada puesto tiene sus propias predicciones
        </p>
      </section>

      {/* Prize pool banner */}
      <section className="rounded-2xl border border-amber-400/20 bg-gradient-to-r from-amber-400/10 to-orange-500/10 p-8 text-center">
        <p className="text-sm text-amber-400 font-semibold uppercase tracking-wider mb-4">
          Premio estimado con 20 participantes
        </p>
        <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
          <div>
            <p className="text-4xl font-black text-white">{formatCOP(ENTRY_FEE * 20 * 0.7)}</p>
            <p className="text-white/50 text-sm mt-1">🥇 Primer lugar — 70%</p>
          </div>
          <div className="hidden sm:block w-px h-12 bg-white/10" />
          <div>
            <p className="text-4xl font-black text-white">{formatCOP(ENTRY_FEE * 20 * 0.3)}</p>
            <p className="text-white/50 text-sm mt-1">🥈 Segundo lugar — 30%</p>
          </div>
        </div>
        <p className="text-xs text-white/30 mt-4">El pozo crece con cada inscripción adicional</p>
      </section>

      {/* How it works */}
      <section>
        <h2 className="text-2xl font-bold text-white text-center mb-8">¿Cómo funciona?</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map(({ num, title, desc }) => (
            <Card key={num}>
              <p className="text-4xl font-black text-amber-400/30 mb-3">{num}</p>
              <h3 className="text-base font-bold text-white mb-2">{title}</h3>
              <p className="text-sm text-white/50 leading-relaxed">{desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Scoring table */}
      <section>
        <h2 className="text-2xl font-bold text-white text-center mb-8">Sistema de Puntos</h2>
        <div className="rounded-2xl border border-white/10 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/5">
                <th className="px-5 py-3 text-left text-white/50 font-semibold">Predicción</th>
                <th className="px-5 py-3 text-right text-white/50 font-semibold">Puntos</th>
                <th className="px-5 py-3 text-right text-white/50 font-semibold hidden sm:table-cell">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {scoring.map(({ label, pts, detail }) => (
                <tr key={label} className="hover:bg-white/3 transition-colors">
                  <td className="px-5 py-3 text-white/80">{label}</td>
                  <td className="px-5 py-3 text-right">
                    <span className="font-black text-amber-400">{pts}</span>
                    <span className="text-white/30 text-xs ml-1">pts</span>
                  </td>
                  <td className="px-5 py-3 text-right text-white/40 hidden sm:table-cell text-xs">
                    {detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* CTA bottom */}
      <section className="text-center space-y-4 pb-4">
        <h2 className="text-3xl font-black text-white">¿Listo para jugar?</h2>
        <p className="text-white/50">Inscríbete antes de que empiece el torneo.</p>
        <Link href="/register">
          <Button size="lg">Inscribirme · {formatCOP(ENTRY_FEE)}</Button>
        </Link>
      </section>
    </div>
  );
}
