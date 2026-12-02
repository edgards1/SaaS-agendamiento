export type ThemePreset = "dark-luxury" | "editorial-light";

export type LocationType = "studio" | "home" | "outOfCity";

export type PaymentMethodType = "transferencia" | "payphone" | "stripe";

export type CitaEstado =
  | "pendiente"
  | "pendiente_de_revision"
  | "confirmada"
  | "cancelada"
  | "completada";

export interface TenantConfig {
  id: string;
  nombre: string;
  slug: string;
  slugAgendamiento: string;
  dominioPersonalizado: string | null;
  sitioWebUrl: string | null;
  origenesPermitidos: string[];
  zonaHoraria: string;
  emailNotificaciones: string;
  telefonoWhatsapp: string;
  ubicacionEstudio: string;
  politicaCancelacion: string;
  tiempoBuffer: number;
  logoUrl: string | null;
  tema: ThemePreset;
  colorPrimario: string;
  colorSecundario: string;
  googleCalendarEmail: string | null;
  googleConnected: boolean;
}

export interface ServiceDTO {
  id: string;
  negocioId: string;
  categoriaId: string;
  nombre: string;
  descripcion: string | null;
  precioTotal: number;
  duracionMinutos: number;
  porcentajeAnticipo: number;
  disponibleDomicilio: boolean;
  disponibleEstudio: boolean;
  incluye: string[];
  activo: boolean;
  orden: number;
  redirigeWhatsapp: boolean;
  esComplemento?: boolean;
}

export interface CategoryDTO {
  id: string;
  negocioId: string;
  nombre: string;
  slug: string;
  orden: number;
  activo: boolean;
  servicios: ServiceDTO[];
}

export interface WorkingHourDTO {
  id?: string;
  negocioId: string;
  diaSemana: number; // 0 = Domingo ... 6 = Sábado
  horaApertura: string; // HH:mm
  horaCierre: string; // HH:mm
  activo: boolean;
}

export interface ScheduleBlockDTO {
  id: string;
  negocioId: string;
  fechaInicio: string; // YYYY-MM-DD
  fechaFin: string; // YYYY-MM-DD
  horaInicio: string | null; // HH:mm
  horaFin: string | null; // HH:mm
  motivo: string | null;
}

export interface PaymentMethodDTO {
  id: string;
  negocioId: string;
  tipo: PaymentMethodType;
  banco: string | null;
  tipoCuenta: string | null;
  numeroCuenta: string | null;
  titular: string | null;
  emailCuenta: string | null;
  documentoId: string | null;
  activo: boolean;
}

export interface ClientDTO {
  id: string;
  negocioId: string;
  nombre: string;
  email: string;
  telefono: string;
  documentoId: string;
}

export interface AdminUserDTO {
  id: string;
  negocioId: string;
  email: string;
  password: string; // bcrypt hash
  nombre: string;
}

export interface AppointmentDTO {
  id: string;
  negocioId: string;
  clienteId: string;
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
  fecha: string; // YYYY-MM-DD
  horaInicio: string; // HH:mm
  horaFin: string; // HH:mm
  montoPagado: number;
  porcentaje: number;
  codigoSeguimiento: string;
  comprobanteArchivo: string;
  notas: string | null;
  estado: CitaEstado;
  eventoGoogleId: string | null;
  cargaCalendar: boolean;
  creadoEn: string;
  cliente?: Pick<ClientDTO, "id" | "nombre" | "email" | "telefono" | "documentoId"> | null;
}

export interface AvailabilitySlot {
  time: string;
  endTime: string;
  available: boolean;
}

export interface TenantPublicBootstrap {
  tenant: TenantConfig;
  categories: CategoryDTO[];
  addons: ServiceDTO[];
  workingDays: number[]; // días activos (0-6)
  paymentMethods: PaymentMethodDTO[];
}
