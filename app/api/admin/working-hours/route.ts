import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import {
  createScheduleBlock,
  deleteScheduleBlock,
  getWorkingHours,
  listScheduleBlocks,
  upsertWorkingHour,
} from "@/lib/database/store";

export const dynamic = "force-dynamic";

const DAY_NAMES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

export async function GET() {
  const user = await requireAdminSession();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const [hours, blocks] = await Promise.all([
    getWorkingHours(user.negocioId),
    listScheduleBlocks(user.negocioId),
  ]);

  const result = DAY_NAMES.map((nombre, diaSemana) => {
    const found = hours.find((h) => h.diaSemana === diaSemana);
    return {
      diaSemana,
      nombre,
      horaApertura: found?.horaApertura ?? "09:00",
      horaCierre: found?.horaCierre ?? "18:00",
      activo: Boolean(found?.activo),
    };
  });

  return NextResponse.json({ hours: result, blocks });
}

export async function PUT(request: Request) {
  const user = await requireAdminSession();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await request.json();
  const { diaSemana, horaApertura, horaCierre, activo } = body as {
    diaSemana: number;
    horaApertura: string | null;
    horaCierre: string | null;
    activo: boolean;
  };

  if (typeof diaSemana !== "number" || diaSemana < 0 || diaSemana > 6) {
    return NextResponse.json({ error: "diaSemana inválido (0-6)" }, { status: 400 });
  }

  await upsertWorkingHour(user.negocioId, {
    diaSemana,
    horaApertura,
    horaCierre,
    activo,
  });

  return NextResponse.json({ success: true });
}

export async function POST(request: Request) {
  const user = await requireAdminSession();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await request.json();
  const { fechaInicio, fechaFin, horaInicio, horaFin, motivo } = body as {
    fechaInicio?: string;
    fechaFin?: string;
    horaInicio?: string | null;
    horaFin?: string | null;
    motivo?: string | null;
  };

  if (!fechaInicio) {
    return NextResponse.json({ error: "fechaInicio es requerida" }, { status: 400 });
  }

  const block = await createScheduleBlock(user.negocioId, {
    fechaInicio,
    fechaFin: fechaFin || fechaInicio,
    horaInicio: horaInicio || null,
    horaFin: horaFin || null,
    motivo: motivo || null,
  });

  return NextResponse.json(block, { status: 201 });
}

export async function DELETE(request: Request) {
  const user = await requireAdminSession();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const blockId = searchParams.get("blockId");
  if (!blockId) {
    return NextResponse.json({ error: "blockId requerido" }, { status: 400 });
  }

  const deleted = await deleteScheduleBlock(user.negocioId, blockId);
  if (!deleted) return NextResponse.json({ error: "Bloqueo no encontrado" }, { status: 404 });
  return NextResponse.json({ success: true });
}
