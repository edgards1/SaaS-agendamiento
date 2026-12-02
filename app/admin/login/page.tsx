"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { ArrowLeft, Loader2, Lock } from "lucide-react";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("Credenciales inválidas. Verifica tu correo y contraseña.");
        setLoading(false);
        return;
      }

      window.location.href = "/admin";
    } catch {
      setError("Error de conexión al iniciar sesión.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0A0807] text-[#F6F0EA] flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#E7D4C7]/70 hover:text-[#F6F0EA]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver al directorio
        </Link>

        <div className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] p-7 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#E89B75]">
              <Lock className="w-3.5 h-3.5" />
              Panel Multi-Tenant
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#F6F0EA]">
              Iniciar sesión
            </h1>
            <p className="text-xs text-[#E7D4C7]/70">
              Accede a la agenda, servicios, horarios y comprobantes de tu estudio.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium mb-1.5 text-[#E7D4C7]">
                Correo del estudio
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="edgar_delgado_scott@hotmail.com"
                className="w-full h-11 px-3.5 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] text-sm text-[#F6F0EA] focus:outline-none focus:ring-2 focus:ring-[#E89B75]"
              />
            </div>

            <div>
              <label htmlFor="admin-pass" className="block text-xs font-medium mb-1.5 text-[#E7D4C7]">
                Contraseña
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] text-sm text-[#F6F0EA] focus:outline-none focus:ring-2 focus:ring-[#E89B75]"
              />
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="editorial-btn-step w-full h-11 rounded-full bg-[#F6F0EA] hover:bg-[#E7D4C7] text-[#0A0807] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Entrar al panel
            </button>
          </form>

          <div className="pt-4 border-t border-[#F6F0EA]/10 space-y-1.5 text-[11px] font-mono text-[#E7D4C7]/60">
            <p className="text-[#E89B75]">Cuentas demo precargadas:</p>
            <p>Fer Herrera: edgar_delgado_scott@hotmail.com / FerHerrera.2026</p>
            <p>Lesley García: lesleygarciabeauty@gmail.com / LesleyBeauty.2026</p>
          </div>
        </div>
      </div>
    </div>
  );
}
