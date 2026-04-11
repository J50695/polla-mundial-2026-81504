import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Polla Mundial 2026 · USA·MEX·CAN",
  description:
    "Participa en la Polla del Mundial FIFA 2026. Predice resultados, compite con amigos y gana premios.",
  openGraph: {
    title: "Polla Mundial 2026 · USA·MEX·CAN",
    description: "Inscríbete y predice los resultados del Mundial 2026.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      translate="no"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#050509]">
        {/* Ambient background */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
          <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-amber-500/5 blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-orange-600/5 blur-[100px]" />
          <div className="absolute top-[40%] left-[50%] w-[400px] h-[400px] rounded-full bg-emerald-500/3 blur-[100px]" />
        </div>

        <Header />
        <main className="flex-1 pt-16">{children}</main>

        <footer className="border-t border-white/5 py-6 text-center text-xs text-white/25">
          Polla Mundial 2026 · wdmarin@hotmail.com
        </footer>
      </body>
    </html>
  );
}
