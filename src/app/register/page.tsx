"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { formatCOP } from "@/lib/utils";

const ENTRY_FEE = 150_000;

interface FormData {
  name: string;
  email: string;
  whatsapp: string;
  payment_reference: string;
}

export default function RegisterPage() {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<Partial<FormData>>({});
  const [spots, setSpots] = useState(1);
  const [form, setForm] = useState<FormData>({
    name: "",
    email: "",
    whatsapp: "",
    payment_reference: "",
  });
  const [tokens, setTokens] = useState<string[]>([]);
  const [apiError, setApiError] = useState("");

  const total = spots * ENTRY_FEE;
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  function set(field: keyof FormData, val: string) {
    setForm((f) => ({ ...f, [field]: val }));
    setErrors((e) => ({ ...e, [field]: "" }));
  }

  function validate() {
    const errs: Partial<FormData> = {};
    if (!form.name.trim()) errs.name = "Nombre requerido";
    if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email))
      errs.email = "Email válido requerido";
    if (!form.whatsapp.trim()) errs.whatsapp = "WhatsApp requerido";
    if (!form.payment_reference.trim())
      errs.payment_reference = "Ingresa la referencia de tu pago";
    return errs;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setLoading(true);
    setApiError("");
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, spots }),
      });
      const data = await res.json();
      if (!res.ok) { setApiError(data.error ?? "Error al registrarte."); return; }
      setTokens(data.tokens ?? [data.token]);
      setDone(true);
    } catch {
      setApiError("Error de conexión. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <Card glow>
          <div className="text-center space-y-4">
            <div className="text-5xl">🎉</div>
            <h1 className="text-2xl font-black text-white">¡Inscripción recibida!</h1>
            <p className="text-white/60 text-sm leading-relaxed">
              {tokens.length > 1
                ? `Registraste ${tokens.length} puestos. Cada uno tiene su propio enlace de predicciones.`
                : "Tu inscripción está pendiente de confirmación de pago. Una vez confirmada, podrás ingresar tus predicciones."}
            </p>

            {/* One button per spot */}
            <div className="space-y-2">
              {tokens.map((token, i) => (
                <a
                  key={token}
                  href={`${origin}/predict/${token}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full rounded-xl border border-amber-400/60 bg-amber-400 px-4 py-3 text-center text-sm font-black text-black hover:bg-amber-300 transition-colors"
                >
                  {tokens.length > 1 ? `👉 Puesto ${i + 1} — Abrir predicciones` : "👉 Abrir mis predicciones"}
                </a>
              ))}
            </div>

            <p className="text-xs text-white/40">
              Guarda estos enlaces — uno por puesto. Los enviaremos también por WhatsApp al confirmar el pago.
            </p>

            <div className="space-y-2 text-sm text-white/60 bg-white/5 rounded-xl p-4 text-left">
              <p className="font-semibold text-white mb-2">Datos de pago:</p>
              <p>Banco: <span className="text-white">Bancolombia</span></p>
              <p>Tipo: <span className="text-white">Cuenta de Ahorros</span></p>
              <p>Número: <span className="text-white font-mono">1012-2350967</span></p>
              <p>Nombre: <span className="text-white">William Marin</span></p>
              <p>Valor: <span className="text-amber-400 font-bold">{formatCOP(total)}</span>
                {tokens.length > 1 && <span className="text-white/40 text-xs ml-1">({tokens.length} × {formatCOP(ENTRY_FEE)})</span>}
              </p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="text-center">
          <Badge variant="gold" className="mb-4">Inscripción · {formatCOP(ENTRY_FEE)} por puesto</Badge>
          <h1 className="text-3xl font-black text-white">Inscríbete</h1>
          <p className="text-white/50 text-sm mt-2">
            Puedes comprar varios puestos en una sola inscripción. Cada puesto tiene sus propias predicciones.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Tus datos</CardTitle>
          </CardHeader>
          <div className="space-y-4">
            <Input
              id="name"
              label="Nombre completo"
              placeholder="Juan Pérez"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              error={errors.name}
            />
            <Input
              id="email"
              type="email"
              label="Email"
              placeholder="juan@email.com"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              error={errors.email}
            />
            <Input
              id="whatsapp"
              type="tel"
              label="WhatsApp (con código de país)"
              placeholder="+57 300 000 0000"
              value={form.whatsapp}
              onChange={(e) => set("whatsapp", e.target.value)}
              error={errors.whatsapp}
            />

            {/* Spots selector */}
            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">
                ¿Cuántos puestos quieres?
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSpots(n)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all border ${
                      spots === n
                        ? "bg-amber-400 text-black border-amber-400"
                        : "bg-white/5 text-white/60 border-white/10 hover:border-white/30 hover:text-white"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              {spots > 1 && (
                <p className="text-xs text-amber-400 mt-2 font-semibold">
                  {spots} puestos × {formatCOP(ENTRY_FEE)} = <span className="text-lg">{formatCOP(total)}</span> total
                </p>
              )}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Confirma tu pago</CardTitle>
          </CardHeader>
          <div className="space-y-4">
            <div className="rounded-xl bg-white/5 border border-white/10 p-4 text-sm space-y-2 text-white/70">
              <p>Banco: <span className="text-white font-medium">Bancolombia</span></p>
              <p>Tipo: <span className="text-white font-medium">Cuenta de Ahorros</span></p>
              <p>Número: <span className="text-white font-mono font-medium">1012-2350967</span></p>
              <p>Nombre: <span className="text-white font-medium">William Marin</span></p>
              <p>
                Valor:{" "}
                <span className="text-amber-400 font-black text-base">{formatCOP(total)}</span>
                {spots > 1 && <span className="text-white/40 text-xs ml-1">({spots} puestos)</span>}
              </p>
            </div>
            <Input
              id="payment_reference"
              label="Referencia o número de transacción"
              placeholder="Ej: 1234567890"
              value={form.payment_reference}
              onChange={(e) => set("payment_reference", e.target.value)}
              error={errors.payment_reference}
              helper="El número de confirmación que te da Bancolombia al consignar"
            />
          </div>
        </Card>

        {apiError && (
          <p className="text-red-400 text-sm text-center bg-red-400/10 rounded-xl py-2">
            {apiError}
          </p>
        )}

        <Button type="submit" size="lg" loading={loading} className="w-full">
          Inscribirme · {formatCOP(total)}{spots > 1 ? ` (${spots} puestos)` : ""}
        </Button>

        <p className="text-center text-xs text-white/30">
          Cada puesto tiene su propio enlace único de predicciones.
        </p>
      </form>
    </div>
  );
}
