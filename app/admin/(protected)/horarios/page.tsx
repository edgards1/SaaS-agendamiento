"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { ScheduleBlockDTO } from "@/lib/types/domain";

interface HourItem {
  diaSemana: number;
  nombre: string;
  horaApertura: string;
  horaCierre: string;
  activo: boolean;
}

export default function AdminHorariosPage() {
  const [hours, setHours] = useState<HourItem[]>([]);
  const [blocks, setBlocks] = useState<ScheduleBlockDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [newBlock, setNewBlock] = useState({
    fechaInicio: "",
    fechaFin: "",
    motivo: "",
  });

  async function reload() {
    const res = await fetch("/api/admin/working-hours");
    if (res.ok) {
      const data = await res.json();
      setHours(data.hours ?? []);
      setBlocks(data.blocks ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    reload();
  }, []);

  async function saveDay(item: HourItem) {
    setHours((prev) => prev.map((h) => (h.diaSemana === item.diaSemana ? item : h)));
    await fetch("/api/admin/working-hours", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
  }

  async function handleAddBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!newBlock.fechaInicio) return;
    await fetch("/api/admin/working-hours", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fechaInicio: newBlock.fechaInicio,
        fechaFin: newBlock.fechaFin || newBlock.fechaInicio,
        motivo: newBlock.motivo || "Bloqueo manual",
      }),
    });
    setNewBlock({ fechaInicio: "", fechaFin: "", motivo: "" });
    reload();
  }

  async function handleDeleteBlock(id: string) {
    await fetch(`/api/admin/working-hours?blockId=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    reload();
  }

  if (loading) return <p className="text-sm text-[#E7D4C7]/60">Cargando horarios...</p>;

  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#E89B75]">Agenda</p>
        <h1 className="text-2xl font-bold mt-1">Horarios de Atención y Bloqueos</h1>
      </div>

      <section className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] divide-y divide-[#F6F0EA]/10">
        {hours.map((h) => (
          <div
            key={h.diaSemana}
            className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
          >
            <label className="inline-flex items-center gap-3 min-w-[140px] cursor-pointer">
              <input
                type="checkbox"
                checked={h.activo}
                onChange={(e) => saveDay({ ...h, activo: e.target.checked })}
                className="accent-[#D7835B] w-4 h-4"
              />
              <span className="text-sm font-medium">{h.nombre}</span>
            </label>

            {h.activo ? (
              <div className="flex items-center gap-2 font-mono text-xs">
                <input
                  type="time"
                  value={h.horaApertura}
                  onChange={(e) => saveDay({ ...h, horaApertura: e.target.value })}
                  className="dark-control h-9 px-2.5 rounded-lg border border-[#F6F0EA]/18 bg-[#0A0807]"
                />
                <span className="text-[#E7D4C7]/50">a</span>
                <input
                  type="time"
                  value={h.horaCierre}
                  onChange={(e) => saveDay({ ...h, horaCierre: e.target.value })}
                  className="dark-control h-9 px-2.5 rounded-lg border border-[#F6F0EA]/18 bg-[#0A0807]"
                />
              </div>
            ) : (
              <span className="font-mono text-xs text-[#E7D4C7]/45">Cerrado</span>
            )}
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] p-5 space-y-4">
        <h2 className="text-sm font-semibold">Bloqueos de fechas (vacaciones, eventos privados)</h2>
        <form onSubmit={handleAddBlock} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="date"
            required
            value={newBlock.fechaInicio}
            onChange={(e) => setNewBlock({ ...newBlock, fechaInicio: e.target.value })}
            className="dark-control h-10 px-3 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] text-xs font-mono"
          />
          <input
            type="date"
            value={newBlock.fechaFin}
            onChange={(e) => setNewBlock({ ...newBlock, fechaFin: e.target.value })}
            className="dark-control h-10 px-3 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] text-xs font-mono"
          />
          <input
            type="text"
            placeholder="Motivo (ej. Viaje / Boda)"
            value={newBlock.motivo}
            onChange={(e) => setNewBlock({ ...newBlock, motivo: e.target.value })}
            className="h-10 px-3 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] text-xs"
          />
          <button
            type="submit"
            className="h-10 rounded-full bg-[#F6F0EA] text-[#0A0807] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Bloquear fecha
          </button>
        </form>

        {blocks.length > 0 && (
          <div className="divide-y divide-[#F6F0EA]/10 pt-2">
            {blocks.map((b) => (
              <div key={b.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono text-[#E89B75]">
                    {b.fechaInicio}
                    {b.fechaFin !== b.fechaInicio ? ` → ${b.fechaFin}` : ""}
                  </span>
                  <span className="ml-3 text-[#E7D4C7]/80">{b.motivo || "Bloqueo"}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteBlock(b.id)}
                  className="text-red-400 hover:text-red-300"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
