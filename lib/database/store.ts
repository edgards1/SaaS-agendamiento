import crypto from "crypto";
import { Op } from "sequelize";
import { getDb, isMysqlMode } from "./connection";
import {
  Appointment,
  Business,
  Client,
  PaymentMethod,
  ScheduleBlock,
  Service,
  ServiceCategory,
  User,
  WorkingHour,
} from "./models";
import { mutateLocalStore, readLocalStore } from "./local-store";
import type {
  AdminUserDTO,
  AppointmentDTO,
  CategoryDTO,
  CitaEstado,
  LocationType,
  PaymentMethodDTO,
  ScheduleBlockDTO,
  ServiceDTO,
  TenantConfig,
  TenantPublicBootstrap,
  ThemePreset,
  WorkingHourDTO,
} from "@/lib/types/domain";
import type { MinuteInterval } from "@/lib/engine/availability.engine";
import { hhmmToMinutes } from "@/lib/utils/timezone";

function parseJsonStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string");
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === "string");
      }
    } catch {
      return [];
    }
  }
  return [];
}

function normalizeOrigin(value: string): string {
  return value.trim().toLowerCase().replace(/\/+$/, "");
}

function extractHost(value: string): string {
  const cleaned = normalizeOrigin(value);
  if (!cleaned) return "";
  try {
    if (cleaned.includes("://")) {
      return new URL(cleaned).host.toLowerCase();
    }
    return new URL(`https://${cleaned}`).host.toLowerCase();
  } catch {
    return cleaned.replace(/^https?:\/\//, "").split("/")[0];
  }
}

function mapLocalTenant(
  tenant: TenantConfig & { googleRefreshToken: string | null }
): TenantConfig {
  const { googleRefreshToken, ...rest } = tenant;
  return {
    ...rest,
    sitioWebUrl: rest.sitioWebUrl ?? null,
    origenesPermitidos: parseJsonStringArray(rest.origenesPermitidos),
    googleConnected: Boolean(googleRefreshToken),
  };
}

function mapBusinessToTenantConfig(b: Business): TenantConfig {
  return {
    id: b.id,
    nombre: b.nombre,
    slug: b.slug,
    slugAgendamiento: b.slugAgendamiento,
    dominioPersonalizado: b.dominioPersonalizado ?? null,
    sitioWebUrl: b.sitioWebUrl ?? null,
    origenesPermitidos: parseJsonStringArray(b.origenesPermitidos),
    zonaHoraria: b.zonaHoraria,
    emailNotificaciones: b.emailNotificaciones,
    telefonoWhatsapp: b.telefonoWhatsapp,
    ubicacionEstudio: b.ubicacionEstudio,
    politicaCancelacion: b.politicaCancelacion,
    tiempoBuffer: Number(b.tiempoBuffer ?? 15),
    logoUrl: b.logoUrl,
    tema: (b.tema as ThemePreset) || "dark-luxury",
    colorPrimario: b.colorPrimario,
    colorSecundario: b.colorSecundario,
    googleCalendarEmail: b.googleCalendarEmail,
    googleConnected: Boolean(b.googleRefreshToken),
  };
}

function mapServiceModel(s: Service): ServiceDTO {
  return {
    id: s.id,
    negocioId: s.negocioId,
    categoriaId: s.categoriaId,
    nombre: s.nombre,
    descripcion: s.descripcion,
    precioTotal: Number(s.precioTotal),
    duracionMinutos: Number(s.duracionMinutos),
    porcentajeAnticipo: Number(s.porcentajeAnticipo),
    disponibleDomicilio: Boolean(s.disponibleDomicilio),
    disponibleEstudio: Boolean(s.disponibleEstudio),
    incluye: parseJsonStringArray(s.incluye),
    activo: Boolean(s.activo),
    orden: Number(s.orden),
    redirigeWhatsapp: Boolean(s.redirigeWhatsapp),
    esComplemento: Boolean(s.esComplemento),
  };
}

function mapAppointmentModel(a: Appointment, client?: Client | null): AppointmentDTO {
  return {
    id: a.id,
    negocioId: a.negocioId,
    clienteId: a.clienteId,
    servicioId: a.servicioId,
    servicioNombre: a.servicioNombre,
    servicioPrecio: Number(a.servicioPrecio),
    servicioCategoria: a.servicioCategoria,
    servicioDuracionMinutos: Number(a.servicioDuracionMinutos),
    complementos: parseJsonStringArray(a.complementos),
    tipoUbicacion: a.tipoUbicacion as LocationType,
    direccion: a.direccion,
    referencia: a.referencia,
    latitud: a.latitud != null ? Number(a.latitud) : null,
    longitud: a.longitud != null ? Number(a.longitud) : null,
    fecha: a.fecha,
    horaInicio: a.horaInicio,
    horaFin: a.horaFin,
    montoPagado: Number(a.montoPagado),
    porcentaje: Number(a.porcentaje),
    codigoSeguimiento: a.codigoSeguimiento,
    comprobanteArchivo: a.comprobanteArchivo,
    notas: a.notas,
    estado: a.estado,
    eventoGoogleId: a.eventoGoogleId,
    cargaCalendar: Boolean(a.cargaCalendar),
    creadoEn: a.creadoEn ? new Date(a.creadoEn).toISOString() : new Date().toISOString(),
    cliente: client
      ? {
          id: client.id,
          nombre: client.nombre,
          email: client.email,
          telefono: client.telefono,
          documentoId: client.documentoId,
        }
      : null,
  };
}

// ---------------------------------------------------------------------------
// Tenants
// ---------------------------------------------------------------------------
export async function listTenants(): Promise<TenantConfig[]> {
  if (isMysqlMode()) {
    getDb();
    const rows = await Business.findAll({ order: [["nombre", "ASC"]] });
    return rows.map(mapBusinessToTenantConfig);
  }
  const store = readLocalStore();
  return store.tenants.map(mapLocalTenant);
}

export async function findTenantBySlug(slug: string): Promise<TenantConfig | null> {
  const normalized = slug.trim().toLowerCase();
  if (isMysqlMode()) {
    getDb();
    const row = await Business.findOne({
      where: {
        [Op.or]: [{ slug: normalized }, { slugAgendamiento: normalized }],
      },
    });
    return row ? mapBusinessToTenantConfig(row) : null;
  }

  const store = readLocalStore();
  const found = store.tenants.find(
    (t) =>
      t.slug.toLowerCase() === normalized ||
      t.slugAgendamiento.toLowerCase() === normalized
  );
  return found ? mapLocalTenant(found) : null;
}

export async function findTenantById(id: string): Promise<TenantConfig | null> {
  if (isMysqlMode()) {
    getDb();
    const row = await Business.findByPk(id);
    return row ? mapBusinessToTenantConfig(row) : null;
  }
  const store = readLocalStore();
  const found = store.tenants.find((t) => t.id === id);
  return found ? mapLocalTenant(found) : null;
}

export async function findTenantByDomain(originOrHost: string): Promise<TenantConfig | null> {
  const normInput = normalizeOrigin(originOrHost);
  if (!normInput) return null;
  const inputHost = extractHost(normInput);

  const tenants = await listTenants();

  // 1. Coincidencia directa por dominioPersonalizado
  for (const tenant of tenants) {
    if (!tenant.dominioPersonalizado) continue;
    const normDomain = normalizeOrigin(tenant.dominioPersonalizado);
    const domainHost = extractHost(tenant.dominioPersonalizado);
    if (normDomain === normInput || (inputHost && domainHost === inputHost)) {
      return tenant;
    }
  }

  // 2. Coincidencia exacta por origen en origenesPermitidos
  for (const tenant of tenants) {
    const origins = parseJsonStringArray(tenant.origenesPermitidos);
    if (origins.some((origin) => normalizeOrigin(origin) === normInput)) {
      return tenant;
    }
  }

  // 3. Coincidencia por host (incluyendo puerto si existe) en origenesPermitidos
  if (inputHost) {
    for (const tenant of tenants) {
      const origins = parseJsonStringArray(tenant.origenesPermitidos);
      if (origins.some((origin) => extractHost(origin) === inputHost)) {
        return tenant;
      }
    }
  }

  return null;
}

export async function updateTenantConfig(
  negocioId: string,
  patch: Partial<
    Pick<
      TenantConfig,
      | "nombre"
      | "slugAgendamiento"
      | "dominioPersonalizado"
      | "sitioWebUrl"
      | "origenesPermitidos"
      | "emailNotificaciones"
      | "telefonoWhatsapp"
      | "ubicacionEstudio"
      | "politicaCancelacion"
      | "tiempoBuffer"
      | "logoUrl"
      | "tema"
      | "colorPrimario"
      | "colorSecundario"
    >
  >
): Promise<TenantConfig | null> {
  const cleanPatch = Object.fromEntries(
    Object.entries(patch).filter(([, v]) => v !== undefined)
  ) as typeof patch;

  if (isMysqlMode()) {
    getDb();
    const b = await Business.findByPk(negocioId);
    if (!b) return null;
    await b.update(cleanPatch);
    return mapBusinessToTenantConfig(b);
  }

  return mutateLocalStore((store) => {
    const idx = store.tenants.findIndex((t) => t.id === negocioId);
    if (idx === -1) return null;
    store.tenants[idx] = { ...store.tenants[idx], ...cleanPatch };
    return mapLocalTenant(store.tenants[idx]);
  });
}

export async function getTenantGoogleCredentials(
  negocioId: string
): Promise<{ googleRefreshToken: string | null; googleCalendarEmail: string | null } | null> {
  if (isMysqlMode()) {
    getDb();
    const b = await Business.findByPk(negocioId, {
      attributes: ["googleRefreshToken", "googleCalendarEmail"],
    });
    if (!b) return null;
    return {
      googleRefreshToken: b.googleRefreshToken,
      googleCalendarEmail: b.googleCalendarEmail,
    };
  }
  const store = readLocalStore();
  const found = store.tenants.find((t) => t.id === negocioId);
  if (!found) return null;
  return {
    googleRefreshToken: found.googleRefreshToken,
    googleCalendarEmail: found.googleCalendarEmail,
  };
}

export async function saveTenantGoogleCredentials(
  negocioId: string,
  encryptedRefreshToken: string | null,
  calendarEmail: string | null
): Promise<void> {
  if (isMysqlMode()) {
    getDb();
    await Business.update(
      {
        googleRefreshToken: encryptedRefreshToken,
        googleCalendarEmail: calendarEmail,
      },
      { where: { id: negocioId } }
    );
    return;
  }

  mutateLocalStore((store) => {
    const t = store.tenants.find((x) => x.id === negocioId);
    if (t) {
      t.googleRefreshToken = encryptedRefreshToken;
      t.googleCalendarEmail = calendarEmail;
      t.googleConnected = Boolean(encryptedRefreshToken);
    }
  });
}

// ---------------------------------------------------------------------------
// Admin Users
// ---------------------------------------------------------------------------
export async function findAdminByEmail(email: string): Promise<AdminUserDTO | null> {
  const normalized = email.trim().toLowerCase();
  if (isMysqlMode()) {
    getDb();
    const u = await User.findOne({ where: { email: normalized } });
    if (!u) return null;
    return {
      id: u.id,
      negocioId: u.negocioId,
      email: u.email,
      password: u.password,
      nombre: u.nombre,
    };
  }
  const store = readLocalStore();
  return store.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
}

// ---------------------------------------------------------------------------
// Categories & Services
// ---------------------------------------------------------------------------
export async function getCategoriesWithServices(
  negocioId: string,
  includeInactive = false
): Promise<CategoryDTO[]> {
  if (isMysqlMode()) {
    getDb();
    const whereCat: Record<string, unknown> = { negocioId };
    const whereSvc: Record<string, unknown> = { negocioId };
    if (!includeInactive) {
      whereCat.activo = true;
      whereSvc.activo = true;
    }

    const [cats, svcs] = await Promise.all([
      ServiceCategory.findAll({ where: whereCat, order: [["orden", "ASC"]] }),
      Service.findAll({ where: whereSvc, order: [["orden", "ASC"]] }),
    ]);

    return cats.map((cat) => ({
      id: cat.id,
      negocioId: cat.negocioId,
      nombre: cat.nombre,
      slug: cat.slug,
      orden: cat.orden,
      activo: Boolean(cat.activo),
      servicios: svcs
        .filter((s) => s.categoriaId === cat.id)
        .map(mapServiceModel),
    }));
  }

  const store = readLocalStore();
  const cats = store.categories
    .filter((c) => c.negocioId === negocioId && (includeInactive || c.activo))
    .sort((a, b) => a.orden - b.orden);

  const svcs = store.services
    .filter((s) => s.negocioId === negocioId && (includeInactive || s.activo))
    .sort((a, b) => a.orden - b.orden);

  return cats.map((c) => ({
    ...c,
    servicios: svcs.filter((s) => s.categoriaId === c.id),
  }));
}

export async function getServiceForTenant(
  negocioId: string,
  serviceId: string
): Promise<ServiceDTO | null> {
  if (isMysqlMode()) {
    getDb();
    const row = await Service.findOne({
      where: { id: serviceId, negocioId, activo: true },
    });
    return row ? mapServiceModel(row) : null;
  }

  const store = readLocalStore();
  return (
    store.services.find(
      (s) => s.id === serviceId && s.negocioId === negocioId && s.activo
    ) ?? null
  );
}

export async function createCategory(
  negocioId: string,
  data: { nombre: string; slug: string; orden?: number }
): Promise<Omit<CategoryDTO, "servicios">> {
  if (isMysqlMode()) {
    getDb();
    const created = await ServiceCategory.create({
      negocioId,
      nombre: data.nombre,
      slug: data.slug,
      orden: data.orden ?? 0,
      activo: true,
    });
    return {
      id: created.id,
      negocioId: created.negocioId,
      nombre: created.nombre,
      slug: created.slug,
      orden: created.orden,
      activo: created.activo,
    };
  }

  return mutateLocalStore((store) => {
    const cat: Omit<CategoryDTO, "servicios"> = {
      id: crypto.randomUUID(),
      negocioId,
      nombre: data.nombre,
      slug: data.slug,
      orden: data.orden ?? store.categories.filter((c) => c.negocioId === negocioId).length + 1,
      activo: true,
    };
    store.categories.push(cat);
    return cat;
  });
}

export async function updateCategory(
  negocioId: string,
  id: string,
  data: Partial<Pick<CategoryDTO, "nombre" | "slug" | "orden" | "activo">>
): Promise<Omit<CategoryDTO, "servicios"> | null> {
  if (isMysqlMode()) {
    getDb();
    const cat = await ServiceCategory.findOne({ where: { id, negocioId } });
    if (!cat) return null;
    await cat.update(data);
    return {
      id: cat.id,
      negocioId: cat.negocioId,
      nombre: cat.nombre,
      slug: cat.slug,
      orden: cat.orden,
      activo: cat.activo,
    };
  }

  return mutateLocalStore((store) => {
    const idx = store.categories.findIndex((c) => c.id === id && c.negocioId === negocioId);
    if (idx === -1) return null;
    store.categories[idx] = { ...store.categories[idx], ...data };
    return store.categories[idx];
  });
}

export async function deleteCategory(negocioId: string, id: string): Promise<boolean> {
  if (isMysqlMode()) {
    getDb();
    await Service.destroy({ where: { categoriaId: id, negocioId } });
    const count = await ServiceCategory.destroy({ where: { id, negocioId } });
    return count > 0;
  }

  return mutateLocalStore((store) => {
    const prev = store.categories.length;
    store.services = store.services.filter(
      (s) => !(s.categoriaId === id && s.negocioId === negocioId)
    );
    store.categories = store.categories.filter(
      (c) => !(c.id === id && c.negocioId === negocioId)
    );
    return store.categories.length < prev;
  });
}

export async function createService(
  negocioId: string,
  data: Omit<ServiceDTO, "id" | "negocioId">
): Promise<ServiceDTO> {
  if (isMysqlMode()) {
    getDb();
    const created = await Service.create({ ...data, negocioId });
    return mapServiceModel(created);
  }

  return mutateLocalStore((store) => {
    const svc: ServiceDTO = {
      ...data,
      id: crypto.randomUUID(),
      negocioId,
    };
    store.services.push(svc);
    return svc;
  });
}

export async function updateService(
  negocioId: string,
  id: string,
  data: Partial<Omit<ServiceDTO, "id" | "negocioId">>
): Promise<ServiceDTO | null> {
  if (isMysqlMode()) {
    getDb();
    const svc = await Service.findOne({ where: { id, negocioId } });
    if (!svc) return null;
    await svc.update(data);
    return mapServiceModel(svc);
  }

  return mutateLocalStore((store) => {
    const idx = store.services.findIndex((s) => s.id === id && s.negocioId === negocioId);
    if (idx === -1) return null;
    store.services[idx] = { ...store.services[idx], ...data };
    return store.services[idx];
  });
}

export async function deleteService(negocioId: string, id: string): Promise<boolean> {
  if (isMysqlMode()) {
    getDb();
    const count = await Service.destroy({ where: { id, negocioId } });
    return count > 0;
  }

  return mutateLocalStore((store) => {
    const prev = store.services.length;
    store.services = store.services.filter((s) => !(s.id === id && s.negocioId === negocioId));
    return store.services.length < prev;
  });
}

// ---------------------------------------------------------------------------
// Working Hours & Schedule Blocks
// ---------------------------------------------------------------------------
export async function getWorkingHours(negocioId: string): Promise<WorkingHourDTO[]> {
  if (isMysqlMode()) {
    getDb();
    const rows = await WorkingHour.findAll({
      where: { negocioId, activo: true },
      order: [["diaSemana", "ASC"]],
    });
    return rows.map((r) => ({
      id: r.id,
      negocioId: r.negocioId,
      diaSemana: r.diaSemana,
      horaApertura: r.horaApertura.slice(0, 5),
      horaCierre: r.horaCierre.slice(0, 5),
      activo: Boolean(r.activo),
    }));
  }

  const store = readLocalStore();
  return store.workingHours
    .filter((h) => h.negocioId === negocioId && h.activo)
    .sort((a, b) => a.diaSemana - b.diaSemana);
}

export async function upsertWorkingHour(
  negocioId: string,
  input: { diaSemana: number; horaApertura: string | null; horaCierre: string | null; activo: boolean }
): Promise<void> {
  if (isMysqlMode()) {
    getDb();
    if (!input.activo || !input.horaApertura || !input.horaCierre) {
      await WorkingHour.destroy({ where: { negocioId, diaSemana: input.diaSemana } });
      return;
    }
    const existing = await WorkingHour.findOne({
      where: { negocioId, diaSemana: input.diaSemana },
    });
    if (existing) {
      await existing.update({
        horaApertura: input.horaApertura,
        horaCierre: input.horaCierre,
        activo: true,
      });
    } else {
      await WorkingHour.create({
        negocioId,
        diaSemana: input.diaSemana,
        horaApertura: input.horaApertura,
        horaCierre: input.horaCierre,
        activo: true,
      });
    }
    return;
  }

  mutateLocalStore((store) => {
    store.workingHours = store.workingHours.filter(
      (h) => !(h.negocioId === negocioId && h.diaSemana === input.diaSemana)
    );
    if (input.activo && input.horaApertura && input.horaCierre) {
      store.workingHours.push({
        id: crypto.randomUUID(),
        negocioId,
        diaSemana: input.diaSemana,
        horaApertura: input.horaApertura,
        horaCierre: input.horaCierre,
        activo: true,
      });
    }
  });
}

export async function getScheduleBlocksForDate(
  negocioId: string,
  date: string
): Promise<MinuteInterval[]> {
  let rows: ScheduleBlockDTO[];
  if (isMysqlMode()) {
    getDb();
    const models = await ScheduleBlock.findAll({
      where: {
        negocioId,
        fechaInicio: { [Op.lte]: date },
        fechaFin: { [Op.gte]: date },
      },
    });
    rows = models.map((m) => ({
      id: m.id,
      negocioId: m.negocioId,
      fechaInicio: m.fechaInicio,
      fechaFin: m.fechaFin,
      horaInicio: m.horaInicio,
      horaFin: m.horaFin,
      motivo: m.motivo,
    }));
  } else {
    const store = readLocalStore();
    rows = store.scheduleBlocks.filter(
      (b) => b.negocioId === negocioId && b.fechaInicio <= date && b.fechaFin >= date
    );
  }

  return rows.map((r) => ({
    startMin: r.horaInicio ? hhmmToMinutes(r.horaInicio) : 0,
    endMin: r.horaFin ? hhmmToMinutes(r.horaFin) : 24 * 60,
  }));
}

export async function listScheduleBlocks(negocioId: string): Promise<ScheduleBlockDTO[]> {
  if (isMysqlMode()) {
    getDb();
    const models = await ScheduleBlock.findAll({
      where: { negocioId },
      order: [["fechaInicio", "ASC"]],
    });
    return models.map((m) => ({
      id: m.id,
      negocioId: m.negocioId,
      fechaInicio: m.fechaInicio,
      fechaFin: m.fechaFin,
      horaInicio: m.horaInicio,
      horaFin: m.horaFin,
      motivo: m.motivo,
    }));
  }
  const store = readLocalStore();
  return store.scheduleBlocks
    .filter((b) => b.negocioId === negocioId)
    .sort((a, b) => a.fechaInicio.localeCompare(b.fechaInicio));
}

export async function createScheduleBlock(
  negocioId: string,
  data: Omit<ScheduleBlockDTO, "id" | "negocioId">
): Promise<ScheduleBlockDTO> {
  if (isMysqlMode()) {
    getDb();
    const created = await ScheduleBlock.create({ ...data, negocioId });
    return {
      id: created.id,
      negocioId: created.negocioId,
      fechaInicio: created.fechaInicio,
      fechaFin: created.fechaFin,
      horaInicio: created.horaInicio,
      horaFin: created.horaFin,
      motivo: created.motivo,
    };
  }
  return mutateLocalStore((store) => {
    const block: ScheduleBlockDTO = { ...data, id: crypto.randomUUID(), negocioId };
    store.scheduleBlocks.push(block);
    return block;
  });
}

export async function deleteScheduleBlock(negocioId: string, id: string): Promise<boolean> {
  if (isMysqlMode()) {
    getDb();
    const count = await ScheduleBlock.destroy({ where: { id, negocioId } });
    return count > 0;
  }
  return mutateLocalStore((store) => {
    const prev = store.scheduleBlocks.length;
    store.scheduleBlocks = store.scheduleBlocks.filter(
      (b) => !(b.id === id && b.negocioId === negocioId)
    );
    return store.scheduleBlocks.length < prev;
  });
}

// ---------------------------------------------------------------------------
// Payment Methods
// ---------------------------------------------------------------------------
export async function getPaymentMethods(negocioId: string): Promise<PaymentMethodDTO[]> {
  if (isMysqlMode()) {
    getDb();
    const rows = await PaymentMethod.findAll({ where: { negocioId, activo: true } });
    return rows.map((r) => ({
      id: r.id,
      negocioId: r.negocioId,
      tipo: r.tipo,
      banco: r.banco,
      tipoCuenta: r.tipoCuenta,
      numeroCuenta: r.numeroCuenta,
      titular: r.titular,
      emailCuenta: r.emailCuenta,
      documentoId: r.documentoId,
      activo: Boolean(r.activo),
    }));
  }
  const store = readLocalStore();
  return store.paymentMethods.filter((p) => p.negocioId === negocioId && p.activo);
}

export async function replacePaymentMethods(
  negocioId: string,
  methods: Omit<PaymentMethodDTO, "id" | "negocioId">[]
): Promise<PaymentMethodDTO[]> {
  if (isMysqlMode()) {
    getDb();
    await PaymentMethod.destroy({ where: { negocioId } });
    const created = await Promise.all(
      methods.map((m) => PaymentMethod.create({ ...m, negocioId }))
    );
    return created.map((r) => ({
      id: r.id,
      negocioId: r.negocioId,
      tipo: r.tipo,
      banco: r.banco,
      tipoCuenta: r.tipoCuenta,
      numeroCuenta: r.numeroCuenta,
      titular: r.titular,
      emailCuenta: r.emailCuenta,
      documentoId: r.documentoId,
      activo: Boolean(r.activo),
    }));
  }

  return mutateLocalStore((store) => {
    store.paymentMethods = store.paymentMethods.filter((p) => p.negocioId !== negocioId);
    const created = methods.map((m) => ({
      ...m,
      id: crypto.randomUUID(),
      negocioId,
    }));
    store.paymentMethods.push(...created);
    return created;
  });
}

// ---------------------------------------------------------------------------
// Bootstrap público del Tenant
// ---------------------------------------------------------------------------
export async function getTenantPublicBootstrap(
  slug: string
): Promise<TenantPublicBootstrap | null> {
  const tenant = await findTenantBySlug(slug);
  if (!tenant) return null;

  const [categories, workingHours, paymentMethods] = await Promise.all([
    getCategoriesWithServices(tenant.id, false),
    getWorkingHours(tenant.id),
    getPaymentMethods(tenant.id),
  ]);

  const addons = categories
    .flatMap((c) => c.servicios)
    .filter((s) => s.esComplemento);

  return {
    tenant,
    categories,
    addons,
    workingDays: workingHours.map((h) => h.diaSemana),
    paymentMethods,
  };
}

// ---------------------------------------------------------------------------
// Appointments (Citas)
// ---------------------------------------------------------------------------
export async function getBlockingAppointmentsForDate(
  negocioId: string,
  date: string
): Promise<MinuteInterval[]> {
  if (isMysqlMode()) {
    getDb();
    const rows = await Appointment.findAll({
      where: {
        negocioId,
        fecha: date,
        estado: { [Op.ne]: "cancelada" },
      },
      attributes: ["horaInicio", "horaFin"],
    });
    return rows.map((r) => ({
      startMin: hhmmToMinutes(r.horaInicio),
      endMin: hhmmToMinutes(r.horaFin),
    }));
  }

  const store = readLocalStore();
  return store.appointments
    .filter(
      (a) => a.negocioId === negocioId && a.fecha === date && a.estado !== "cancelada"
    )
    .map((a) => ({
      startMin: hhmmToMinutes(a.horaInicio),
      endMin: hhmmToMinutes(a.horaFin),
    }));
}

export interface CreateBookingRecordInput {
  negocioId: string;
  client: {
    nombre: string;
    email: string;
    telefono: string;
    documentoId: string;
  };
  servicioId: string | null;
  servicioNombre: string;
  servicioPrecio: number;
  servicioCategoria: string;
  servicioDuracionMinutos: number;
  complementos: string[];
  tipoUbicacion: LocationType;
  direccion: string | null;
  referencia: string | null;
  latitud: number | null;
  longitud: number | null;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  montoPagado: number;
  porcentaje: number;
  codigoSeguimiento: string;
  comprobanteArchivo: string;
  notas: string | null;
}

export async function createAppointmentWithClient(
  input: CreateBookingRecordInput
): Promise<AppointmentDTO> {
  if (isMysqlMode()) {
    getDb();
    const [client] = await Client.findOrCreate({
      where: { negocioId: input.negocioId, email: input.client.email.toLowerCase() },
      defaults: {
        negocioId: input.negocioId,
        nombre: input.client.nombre,
        email: input.client.email.toLowerCase(),
        telefono: input.client.telefono,
        documentoId: input.client.documentoId,
      },
    });

    if (
      client.nombre !== input.client.nombre ||
      client.telefono !== input.client.telefono ||
      client.documentoId !== input.client.documentoId
    ) {
      await client.update({
        nombre: input.client.nombre,
        telefono: input.client.telefono,
        documentoId: input.client.documentoId,
      });
    }

    const cita = await Appointment.create({
      negocioId: input.negocioId,
      clienteId: client.id,
      servicioId: input.servicioId,
      servicioNombre: input.servicioNombre,
      servicioPrecio: input.servicioPrecio,
      servicioCategoria: input.servicioCategoria,
      servicioDuracion: `${input.servicioDuracionMinutos} min`,
      servicioDuracionMinutos: input.servicioDuracionMinutos,
      complementos: input.complementos,
      tipoUbicacion: input.tipoUbicacion,
      direccion: input.direccion,
      referencia: input.referencia,
      latitud: input.latitud,
      longitud: input.longitud,
      fecha: input.fecha,
      horaInicio: input.horaInicio,
      horaFin: input.horaFin,
      montoPagado: input.montoPagado,
      porcentaje: input.porcentaje,
      codigoSeguimiento: input.codigoSeguimiento,
      comprobanteArchivo: input.comprobanteArchivo,
      notas: input.notas,
      estado: "pendiente_de_revision",
      eventoGoogleId: null,
      cargaCalendar: false,
    });

    return mapAppointmentModel(cita, client);
  }

  return mutateLocalStore((store) => {
    const emailLower = input.client.email.toLowerCase();
    let client = store.clients.find(
      (c) => c.negocioId === input.negocioId && c.email.toLowerCase() === emailLower
    );
    if (!client) {
      client = {
        id: crypto.randomUUID(),
        negocioId: input.negocioId,
        nombre: input.client.nombre,
        email: emailLower,
        telefono: input.client.telefono,
        documentoId: input.client.documentoId,
      };
      store.clients.push(client);
    } else {
      client.nombre = input.client.nombre;
      client.telefono = input.client.telefono;
      client.documentoId = input.client.documentoId;
    }

    const record: Omit<AppointmentDTO, "cliente"> = {
      id: crypto.randomUUID(),
      negocioId: input.negocioId,
      clienteId: client.id,
      servicioId: input.servicioId,
      servicioNombre: input.servicioNombre,
      servicioPrecio: input.servicioPrecio,
      servicioCategoria: input.servicioCategoria,
      servicioDuracionMinutos: input.servicioDuracionMinutos,
      complementos: input.complementos,
      tipoUbicacion: input.tipoUbicacion,
      direccion: input.direccion,
      referencia: input.referencia,
      latitud: input.latitud,
      longitud: input.longitud,
      fecha: input.fecha,
      horaInicio: input.horaInicio,
      horaFin: input.horaFin,
      montoPagado: input.montoPagado,
      porcentaje: input.porcentaje,
      codigoSeguimiento: input.codigoSeguimiento,
      comprobanteArchivo: input.comprobanteArchivo,
      notas: input.notas,
      estado: "pendiente_de_revision",
      eventoGoogleId: null,
      cargaCalendar: false,
      creadoEn: new Date().toISOString(),
    };

    store.appointments.push(record);
    return { ...record, cliente: client };
  });
}

export async function listAppointmentsByTenant(
  negocioId: string,
  estado?: CitaEstado
): Promise<AppointmentDTO[]> {
  if (isMysqlMode()) {
    getDb();
    const where: Record<string, unknown> = { negocioId };
    if (estado) where.estado = estado;

    const citas = await Appointment.findAll({
      where,
      order: [
        ["fecha", "ASC"],
        ["horaInicio", "ASC"],
      ],
    });

    const clientIds = [...new Set(citas.map((c) => c.clienteId))];
    const clients = clientIds.length
      ? await Client.findAll({ where: { id: clientIds } })
      : [];
    const clientMap = new Map(clients.map((c) => [c.id, c]));

    return citas.map((c) => mapAppointmentModel(c, clientMap.get(c.clienteId)));
  }

  const store = readLocalStore();
  const clientMap = new Map(store.clients.map((c) => [c.id, c]));
  return store.appointments
    .filter((a) => a.negocioId === negocioId && (!estado || a.estado === estado))
    .sort((a, b) => `${a.fecha} ${a.horaInicio}`.localeCompare(`${b.fecha} ${b.horaInicio}`))
    .map((a) => ({
      ...a,
      cliente: clientMap.get(a.clienteId) ?? null,
    }));
}

export async function findAppointmentByIdForTenant(
  negocioId: string,
  citaId: string
): Promise<AppointmentDTO | null> {
  if (isMysqlMode()) {
    getDb();
    const cita = await Appointment.findOne({ where: { id: citaId, negocioId } });
    if (!cita) return null;
    const client = await Client.findByPk(cita.clienteId);
    return mapAppointmentModel(cita, client);
  }

  const store = readLocalStore();
  const cita = store.appointments.find(
    (a) => a.id === citaId && a.negocioId === negocioId
  );
  if (!cita) return null;
  const client = store.clients.find((c) => c.id === cita.clienteId) ?? null;
  return { ...cita, cliente: client };
}

export async function findAppointmentByTrackingCode(
  negocioId: string,
  trackingCode: string
): Promise<AppointmentDTO | null> {
  const code = trackingCode.trim().toUpperCase();
  if (isMysqlMode()) {
    getDb();
    const cita = await Appointment.findOne({
      where: { negocioId, codigoSeguimiento: code },
    });
    if (!cita) return null;
    const client = await Client.findByPk(cita.clienteId);
    return mapAppointmentModel(cita, client);
  }

  const store = readLocalStore();
  const cita = store.appointments.find(
    (a) => a.negocioId === negocioId && a.codigoSeguimiento.toUpperCase() === code
  );
  if (!cita) return null;
  const client = store.clients.find((c) => c.id === cita.clienteId) ?? null;
  return { ...cita, cliente: client };
}

export async function updateAppointmentStatusForTenant(
  negocioId: string,
  citaId: string,
  patch: Partial<Pick<AppointmentDTO, "estado" | "eventoGoogleId" | "cargaCalendar">>
): Promise<AppointmentDTO | null> {
  if (isMysqlMode()) {
    getDb();
    const cita = await Appointment.findOne({ where: { id: citaId, negocioId } });
    if (!cita) return null;
    await cita.update(patch);
    const client = await Client.findByPk(cita.clienteId);
    return mapAppointmentModel(cita, client);
  }

  return mutateLocalStore((store) => {
    const idx = store.appointments.findIndex(
      (a) => a.id === citaId && a.negocioId === negocioId
    );
    if (idx === -1) return null;
    store.appointments[idx] = { ...store.appointments[idx], ...patch };
    const client =
      store.clients.find((c) => c.id === store.appointments[idx].clienteId) ?? null;
    return { ...store.appointments[idx], cliente: client };
  });
}
