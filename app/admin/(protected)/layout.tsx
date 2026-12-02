import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";
import { ArrowUpRight, LogOut } from "lucide-react";

const NAV_LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/revision", label: "Revisión" },
  { href: "/admin/servicios", label: "Servicios" },
  { href: "/admin/horarios", label: "Horarios" },
  { href: "/admin/configuracion", label: "Configuración" },
  { href: "/admin/calendar", label: "Google Calendar" },
];

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.negocioId) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-screen bg-[#0A0807] text-[#F6F0EA] flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[#F6F0EA]/12 bg-[#14100E]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-sm text-[#F6F0EA]">
              {session.user.negocioNombre}
            </span>
            <Link
              href={`/${session.user.negocioSlug}/agendar`}
              target="_blank"
              className="inline-flex items-center gap-1 font-mono text-[11px] px-2.5 py-0.5 rounded-full border border-[#E89B75]/40 text-[#E89B75] hover:bg-[#E89B75]/10"
            >
              /{session.user.negocioSlug}/agendar
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-xs px-3 py-1.5 rounded-full text-[#E7D4C7]/75 hover:text-[#F6F0EA] hover:bg-[#F6F0EA]/10 whitespace-nowrap transition-colors"
              >
                {link.label}
              </Link>
            ))}

            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/admin/login" });
              }}
            >
              <button
                type="submit"
                className="ml-2 inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full border border-[#F6F0EA]/18 text-[#E7D4C7]/80 hover:border-[#E89B75] hover:text-[#F6F0EA]"
              >
                <LogOut className="w-3.5 h-3.5" />
                Salir
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-8">{children}</main>
    </div>
  );
}
