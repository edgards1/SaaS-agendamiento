"use client";

import { useEffect, useState } from "react";
import { Check, Plus, Save, Trash2 } from "lucide-react";
import type { PaymentMethodDTO, TenantConfig, ThemePreset } from "@/lib/types/domain";

type EditableTenantConfig = TenantConfig & {
  sitioWebUrl?: string | null;
  origenesPermitidos?: string[] | null;
};

export default function AdminConfigPage() {
  const [tenant, setTenant] = useState<EditableTenantConfig | null>(null);
  const [origenesText, setOrigenesText] = useState("");
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodDTO[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/admin/tenant-config")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          const loadedTenant = data.tenant as EditableTenantConfig;
          setTenant(loadedTenant);
          const origins = Array.isArray(loadedTenant.origenesPermitidos)
            ? loadedTenant.origenesPermitidos
            : [];
          setOrigenesText(origins.join(", "));
          setPaymentMethods(data.paymentMethods ?? []);
        }
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!tenant) return;
    setSaving(true);
    setSaved(false);
    try {
      const origenesPermitidos = origenesText
        .split(",")
        .map((item) => item.trim().replace(/\/+$/, ""))
        .filter(Boolean);

      const res = await fetch("/api/admin/tenant-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...tenant,
          dominioPersonalizado: tenant.dominioPersonalizado?.trim() || null,
          sitioWebUrl: tenant.sitioWebUrl?.trim() || null,
          origenesPermitidos,
          paymentMethods,
        }),
      });
      if (res.ok) {
        const payload = await res.json();
        if (payload?.tenant) {
          const nextTenant = payload.tenant as EditableTenantConfig;
          setTenant(nextTenant);
          if (Array.isArray(nextTenant.origenesPermitidos)) {
            setOrigenesText(nextTenant.origenesPermitidos.join(", "));
          }
        }
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } finally {
      setSaving(false);
    }
  }

  if (!tenant) return <p className="text-sm text-[#E7D4C7]/60">Cargando configuración...</p>;

  const inputClass =
    "w-full h-11 px-3.5 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] text-sm text-[#F6F0EA] focus:outline-none focus:ring-2 focus:ring-[#E89B75]";

  return (
    <form onSubmit={handleSave} className="space-y-8 max-w-3xl">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#E89B75]">
            Identidad y Notificaciones
          </p>
          <h1 className="text-2xl font-bold mt-1">Configuración del Estudio</h1>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="editorial-btn-step px-5 h-10 rounded-full bg-[#F6F0EA] text-[#0A0807] text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50"
        >
          {saved ? <Check className="w-4 h-4 text-emerald-700" /> : <Save className="w-4 h-4" />}
          {saved ? "Guardado" : saving ? "Guardando..." : "Guardar cambios"}
        </button>
      </div>

      <section className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#E7D4C7]/80 mb-1.5">Nombre del estudio</label>
            <input
              type="text"
              value={tenant.nombre}
              onChange={(e) => setTenant({ ...tenant, nombre: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[#E7D4C7]/80 mb-1.5">
              Email de notificaciones (donde llegan citas)
            </label>
            <input
              type="email"
              value={tenant.emailNotificaciones}
              onChange={(e) => setTenant({ ...tenant, emailNotificaciones: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[#E7D4C7]/80 mb-1.5">WhatsApp oficial (ej. 593978795518)</label>
            <input
              type="text"
              value={tenant.telefonoWhatsapp}
              onChange={(e) => setTenant({ ...tenant, telefonoWhatsapp: e.target.value })}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className="block text-xs text-[#E7D4C7]/80 mb-1.5">Tiempo buffer entre citas (min)</label>
            <input
              type="number"
              min="0"
              step="5"
              value={tenant.tiempoBuffer}
              onChange={(e) => setTenant({ ...tenant, tiempoBuffer: Number(e.target.value) })}
              className={`${inputClass} font-mono`}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#E7D4C7]/80 mb-1.5">Ubicación del estudio</label>
          <input
            type="text"
            value={tenant.ubicacionEstudio}
            onChange={(e) => setTenant({ ...tenant, ubicacionEstudio: e.target.value })}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[#E7D4C7]/80 mb-1.5">Tema del portal</label>
            <select
              value={tenant.tema}
              onChange={(e) => setTenant({ ...tenant, tema: e.target.value as ThemePreset })}
              className={inputClass}
            >
              <option value="dark-luxury">Dark Luxury (Fer Herrera)</option>
              <option value="editorial-light">Editorial Light (Lesley)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#E7D4C7]/80 mb-1.5">Color primario</label>
            <input
              type="color"
              value={tenant.colorPrimario}
              onChange={(e) => setTenant({ ...tenant, colorPrimario: e.target.value })}
              className="w-full h-11 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] p-1"
            />
          </div>
          <div>
            <label className="block text-xs text-[#E7D4C7]/80 mb-1.5">Color secundario</label>
            <input
              type="color"
              value={tenant.colorSecundario}
              onChange={(e) => setTenant({ ...tenant, colorSecundario: e.target.value })}
              className="w-full h-11 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] p-1"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#E7D4C7]/80 mb-1.5">Política de reagendamiento y cancelación</label>
          <textarea
            rows={3}
            value={tenant.politicaCancelacion}
            onChange={(e) => setTenant({ ...tenant, politicaCancelacion: e.target.value })}
            className={`${inputClass} h-auto py-2.5`}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold">Dominio, Landing e Integración CORS</h2>
          <p className="text-xs text-[#E7D4C7]/65 mt-1">
            Configura el dominio y los orígenes autorizados para que tu sitio web consuma{" "}
            <span className="font-mono text-[#E89B75]">/api/tenant/{tenant.slugAgendamiento}/*</span>{" "}
            y <span className="font-mono text-[#E89B75]">/api/tenant/resolve</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#E7D4C7]/80 mb-1.5">
              Dominio personalizado
            </label>
            <input
              type="text"
              placeholder="ej. ferherrera.com"
              value={tenant.dominioPersonalizado ?? ""}
              onChange={(e) =>
                setTenant({ ...tenant, dominioPersonalizado: e.target.value })
              }
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className="block text-xs text-[#E7D4C7]/80 mb-1.5">
              URL del sitio web de la landing
            </label>
            <input
              type="url"
              placeholder="ej. https://ferherrera.com"
              value={tenant.sitioWebUrl ?? ""}
              onChange={(e) => setTenant({ ...tenant, sitioWebUrl: e.target.value })}
              className={`${inputClass} font-mono`}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#E7D4C7]/80 mb-1.5">
            Orígenes CORS permitidos (separados por coma)
          </label>
          <input
            type="text"
            placeholder="https://ferherrera.com, https://www.ferherrera.com"
            value={origenesText}
            onChange={(e) => setOrigenesText(e.target.value)}
            className={`${inputClass} font-mono`}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Cuentas Bancarias para Transferencia</h2>
          <button
            type="button"
            onClick={() =>
              setPaymentMethods((prev) => [
                ...prev,
                {
                  id: `new-${Date.now()}`,
                  negocioId: tenant.id,
                  tipo: "transferencia",
                  banco: "",
                  tipoCuenta: "Cuenta de Ahorros",
                  numeroCuenta: "",
                  titular: tenant.nombre,
                  emailCuenta: tenant.emailNotificaciones,
                  documentoId: "",
                  activo: true,
                },
              ])
            }
            className="inline-flex items-center gap-1 text-xs text-[#E89B75] hover:underline"
          >
            <Plus className="w-3.5 h-3.5" />
            Agregar cuenta
          </button>
        </div>

        <div className="space-y-4">
          {paymentMethods.map((pm, idx) => (
            <div
              key={pm.id}
              className="p-4 rounded-xl border border-[#F6F0EA]/12 bg-[#0A0807] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#E89B75]">Cuenta #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    setPaymentMethods((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="text-red-400 hover:text-red-300"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Banco (ej. Banco Pichincha)"
                  value={pm.banco ?? ""}
                  onChange={(e) =>
                    setPaymentMethods((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, banco: e.target.value } : x))
                    )
                  }
                  className={inputClass}
                />
                <input
                  type="text"
                  placeholder="Tipo (Cuenta de Ahorros / Corriente)"
                  value={pm.tipoCuenta ?? ""}
                  onChange={(e) =>
                    setPaymentMethods((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, tipoCuenta: e.target.value } : x))
                    )
                  }
                  className={inputClass}
                />
                <input
                  type="text"
                  placeholder="Número de cuenta"
                  value={pm.numeroCuenta ?? ""}
                  onChange={(e) =>
                    setPaymentMethods((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, numeroCuenta: e.target.value } : x))
                    )
                  }
                  className={`${inputClass} font-mono`}
                />
                <input
                  type="text"
                  placeholder="Cédula / RUC del titular"
                  value={pm.documentoId ?? ""}
                  onChange={(e) =>
                    setPaymentMethods((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, documentoId: e.target.value } : x))
                    )
                  }
                  className={`${inputClass} font-mono`}
                />
                <input
                  type="text"
                  placeholder="Nombre del titular"
                  value={pm.titular ?? ""}
                  onChange={(e) =>
                    setPaymentMethods((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, titular: e.target.value } : x))
                    )
                  }
                  className={`${inputClass} sm:col-span-2`}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}
