"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/", label: "Inicio" },
  { href: "/leaderboard", label: "Clasificación" },
  { href: "/predicciones", label: "Predicciones" },
];

export function Header() {
  const path = usePathname();

  return (
    <header className="fixed top-0 inset-x-0 z-50 border-b border-white/10 bg-black/60 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="text-2xl">⚽</span>
          <div className="leading-none">
            <p className="text-xs text-amber-400 font-semibold tracking-wider uppercase">
              Mundial 2026
            </p>
            <p className="text-white font-bold text-sm">Polla USA·MEX·CAN</p>
          </div>
        </Link>

        {/* Nav */}
        <nav className="flex items-center gap-1">
          {nav.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                path === href
                  ? "bg-amber-400/15 text-amber-400"
                  : "text-white/60 hover:text-white hover:bg-white/10"
              )}
            >
              {label}
            </Link>
          ))}
          <Link
            href="/register"
            className="ml-2 px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-amber-400 to-orange-500 text-black hover:from-amber-300 hover:to-orange-400 transition-all shadow-lg shadow-orange-500/25"
          >
            Inscribirme
          </Link>
        </nav>
      </div>
    </header>
  );
}
