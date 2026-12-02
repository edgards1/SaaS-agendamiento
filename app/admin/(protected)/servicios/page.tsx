"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { CategoryDTO } from "@/lib/types/domain";

export default function AdminServiciosPage() {
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [newCatName, setNewCatName] = useState("");
  const [newSvc, setNewSvc] = useState({
    categoriaId: "",
    nombre: "",
    precioTotal: "60",
    duracionMinutos: "90",
    descripcion: "",
    disponibleDomicilio: true,
    esComplemento: false,
  });

  async function reload() {
    const res = await fetch("/api/admin/services");
    if (res.ok) {
      const data = await res.json();
      setCategories(data.categories ?? []);
      if (!newSvc.categoriaId && data.categories?.[0]?.id) {
        setNewSvc((s) => ({ ...s, categoriaId: data.categories[0].id }));
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "category", data: { nombre: newCatName.trim() } }),
    });
    setNewCatName("");
    reload();
  }

  async function handleAddService(e: React.FormEvent) {
    e.preventDefault();
    if (!newSvc.nombre.trim() || !newSvc.categoriaId) return;
    await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "service",
        data: {
          ...newSvc,
          precioTotal: Number(newSvc.precioTotal),
          duracionMinutos: Number(newSvc.duracionMinutos),
          incluye: [],
        },
      }),
    });
    setNewSvc((s) => ({ ...s, nombre: "", descripcion: "" }));
    reload();
  }

  async function handleDelete(type: "category" | "service", id: string) {
    if (!confirm("¿Seguro que deseas eliminar este elemento?")) return;
    await fetch(`/api/admin/services?type=${type}&id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    reload();
  }

  if (loading) return <p className="text-sm text-[#E7D4C7]/60">Cargando servicios...</p>;

  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#E89B75]">Catálogo</p>
        <h1 className="text-2xl font-bold mt-1">Servicios y Categorías</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={handleAddCategory}
          className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] p-5 space-y-3"
        >
          <h2 className="text-sm font-semibold">Nueva categoría</h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Ej. Editorial / Cursos"
              className="flex-1 h-10 px-3 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] text-sm"
            />
            <button
              type="submit"
              className="px-4 h-10 rounded-full bg-[#F6F0EA] text-[#0A0807] text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Crear
            </button>
          </div>
        </form>

        <form
          onSubmit={handleAddService}
          className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] p-5 space-y-3"
        >
          <h2 className="text-sm font-semibold">Nuevo servicio</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={newSvc.categoriaId}
              onChange={(e) => setNewSvc({ ...newSvc, categoriaId: e.target.value })}
              className="h-10 px-3 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Nombre del servicio"
              value={newSvc.nombre}
              onChange={(e) => setNewSvc({ ...newSvc, nombre: e.target.value })}
              className="h-10 px-3 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] text-sm"
            />
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Precio USD"
              value={newSvc.precioTotal}
              onChange={(e) => setNewSvc({ ...newSvc, precioTotal: e.target.value })}
              className="h-10 px-3 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] text-sm font-mono"
            />
            <input
              type="number"
              min="15"
              step="15"
              placeholder="Duración (min)"
              value={newSvc.duracionMinutos}
              onChange={(e) => setNewSvc({ ...newSvc, duracionMinutos: e.target.value })}
              className="h-10 px-3 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] text-sm font-mono"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex gap-4 text-xs text-[#E7D4C7]/80">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={newSvc.disponibleDomicilio}
                  onChange={(e) => setNewSvc({ ...newSvc, disponibleDomicilio: e.target.checked })}
                />
                A domicilio
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={newSvc.esComplemento}
                  onChange={(e) => setNewSvc({ ...newSvc, esComplemento: e.target.checked })}
                />
                Es complemento (add-on)
              </label>
            </div>
            <button
              type="submit"
              className="px-4 h-9 rounded-full bg-[#F6F0EA] text-[#0A0807] text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Agregar servicio
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-5">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-[#F6F0EA]/10 flex items-center justify-between">
              <h3 className="font-semibold text-sm">{cat.nombre}</h3>
              <button
                type="button"
                onClick={() => handleDelete("category", cat.id)}
                className="text-xs text-red-400 hover:text-red-300 inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Eliminar
              </button>
            </div>

            <div className="divide-y divide-[#F6F0EA]/10">
              {cat.servicios.length === 0 ? (
                <p className="p-4 text-xs text-[#E7D4C7]/50">Sin servicios en esta categoría.</p>
              ) : (
                cat.servicios.map((svc) => (
                  <div
                    key={svc.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-sm text-[#F6F0EA]">
                        {svc.nombre}{" "}
                        {svc.esComplemento && (
                          <span className="ml-1.5 font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#E89B75]/15 text-[#E89B75]">
                            Complemento
                          </span>
                        )}
                      </p>
                      <p className="text-[#E7D4C7]/65 font-mono mt-0.5">
                        ${svc.precioTotal} USD · {svc.duracionMinutos} min ·{" "}
                        {svc.disponibleDomicilio ? "Estudio + Domicilio" : "Solo estudio"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete("service", svc.id)}
                      className="text-red-400 hover:text-red-300 p-1.5"
                      aria-label={`Eliminar ${svc.nombre}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
