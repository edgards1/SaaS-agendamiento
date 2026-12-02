import { DataTypes, Model, type Optional, type Sequelize } from "sequelize";
import type { CitaEstado, LocationType, PaymentMethodType, ThemePreset } from "@/lib/types/domain";

// ---------------------------------------------------------------------------
// 1. Business (negocios)
// ---------------------------------------------------------------------------
export interface BusinessAttributes {
  id: string;
  nombre: string;
  slug: string;
  slugAgendamiento: string;
  dominioPersonalizado: string | null;
  sitioWebUrl: string | null;
  origenesPermitidos: string[] | null;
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
  googleRefreshToken: string | null;
  googleCalendarEmail: string | null;
}

export interface BusinessCreationAttributes
  extends Optional<
    BusinessAttributes,
    | "id"
    | "dominioPersonalizado"
    | "sitioWebUrl"
    | "origenesPermitidos"
    | "zonaHoraria"
    | "tiempoBuffer"
    | "logoUrl"
    | "tema"
    | "colorPrimario"
    | "colorSecundario"
    | "googleRefreshToken"
    | "googleCalendarEmail"
  > {}

export class Business
  extends Model<BusinessAttributes, BusinessCreationAttributes>
  implements BusinessAttributes
{
  declare id: string;
  declare nombre: string;
  declare slug: string;
  declare slugAgendamiento: string;
  declare dominioPersonalizado: string | null;
  declare sitioWebUrl: string | null;
  declare origenesPermitidos: string[] | null;
  declare zonaHoraria: string;
  declare emailNotificaciones: string;
  declare telefonoWhatsapp: string;
  declare ubicacionEstudio: string;
  declare politicaCancelacion: string;
  declare tiempoBuffer: number;
  declare logoUrl: string | null;
  declare tema: ThemePreset;
  declare colorPrimario: string;
  declare colorSecundario: string;
  declare googleRefreshToken: string | null;
  declare googleCalendarEmail: string | null;
  declare readonly creadoEn: Date;
  declare readonly actualizadoEn: Date;
}

// ---------------------------------------------------------------------------
// 2. Client (clientes)
// ---------------------------------------------------------------------------
export interface ClientAttributes {
  id: string;
  negocioId: string;
  nombre: string;
  email: string;
  telefono: string;
  documentoId: string;
}

export interface ClientCreationAttributes extends Optional<ClientAttributes, "id"> {}

export class Client
  extends Model<ClientAttributes, ClientCreationAttributes>
  implements ClientAttributes
{
  declare id: string;
  declare negocioId: string;
  declare nombre: string;
  declare email: string;
  declare telefono: string;
  declare documentoId: string;
}

// ---------------------------------------------------------------------------
// 3. User (usuarios admin por negocio)
// ---------------------------------------------------------------------------
export interface UserAttributes {
  id: string;
  negocioId: string;
  email: string;
  password: string;
  nombre: string;
}

export interface UserCreationAttributes extends Optional<UserAttributes, "id"> {}

export class User
  extends Model<UserAttributes, UserCreationAttributes>
  implements UserAttributes
{
  declare id: string;
  declare negocioId: string;
  declare email: string;
  declare password: string;
  declare nombre: string;
}

// ---------------------------------------------------------------------------
// 4. ServiceCategory (categorias_servicios)
// ---------------------------------------------------------------------------
export interface ServiceCategoryAttributes {
  id: string;
  negocioId: string;
  nombre: string;
  slug: string;
  orden: number;
  activo: boolean;
}

export interface ServiceCategoryCreationAttributes
  extends Optional<ServiceCategoryAttributes, "id" | "orden" | "activo"> {}

export class ServiceCategory
  extends Model<ServiceCategoryAttributes, ServiceCategoryCreationAttributes>
  implements ServiceCategoryAttributes
{
  declare id: string;
  declare negocioId: string;
  declare nombre: string;
  declare slug: string;
  declare orden: number;
  declare activo: boolean;
}

// ---------------------------------------------------------------------------
// 5. Service (servicios)
// ---------------------------------------------------------------------------
export interface ServiceAttributes {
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
  esComplemento: boolean;
}

export interface ServiceCreationAttributes
  extends Optional<
    ServiceAttributes,
    | "id"
    | "descripcion"
    | "porcentajeAnticipo"
    | "disponibleDomicilio"
    | "disponibleEstudio"
    | "incluye"
    | "activo"
    | "orden"
    | "redirigeWhatsapp"
    | "esComplemento"
  > {}

export class Service
  extends Model<ServiceAttributes, ServiceCreationAttributes>
  implements ServiceAttributes
{
  declare id: string;
  declare negocioId: string;
  declare categoriaId: string;
  declare nombre: string;
  declare descripcion: string | null;
  declare precioTotal: number;
  declare duracionMinutos: number;
  declare porcentajeAnticipo: number;
  declare disponibleDomicilio: boolean;
  declare disponibleEstudio: boolean;
  declare incluye: string[];
  declare activo: boolean;
  declare orden: number;
  declare redirigeWhatsapp: boolean;
  declare esComplemento: boolean;
}

// ---------------------------------------------------------------------------
// 6. WorkingHour (horarios_atencion)
// ---------------------------------------------------------------------------
export interface WorkingHourAttributes {
  id: string;
  negocioId: string;
  diaSemana: number;
  horaApertura: string;
  horaCierre: string;
  activo: boolean;
}

export interface WorkingHourCreationAttributes
  extends Optional<WorkingHourAttributes, "id" | "activo"> {}

export class WorkingHour
  extends Model<WorkingHourAttributes, WorkingHourCreationAttributes>
  implements WorkingHourAttributes
{
  declare id: string;
  declare negocioId: string;
  declare diaSemana: number;
  declare horaApertura: string;
  declare horaCierre: string;
  declare activo: boolean;
}

// ---------------------------------------------------------------------------
// 7. ScheduleBlock (bloqueos_agenda)
// ---------------------------------------------------------------------------
export interface ScheduleBlockAttributes {
  id: string;
  negocioId: string;
  fechaInicio: string;
  fechaFin: string;
  horaInicio: string | null;
  horaFin: string | null;
  motivo: string | null;
}

export interface ScheduleBlockCreationAttributes
  extends Optional<ScheduleBlockAttributes, "id" | "horaInicio" | "horaFin" | "motivo"> {}

export class ScheduleBlock
  extends Model<ScheduleBlockAttributes, ScheduleBlockCreationAttributes>
  implements ScheduleBlockAttributes
{
  declare id: string;
  declare negocioId: string;
  declare fechaInicio: string;
  declare fechaFin: string;
  declare horaInicio: string | null;
  declare horaFin: string | null;
  declare motivo: string | null;
}

// ---------------------------------------------------------------------------
// 8. PaymentMethod (metodos_pago)
// ---------------------------------------------------------------------------
export interface PaymentMethodAttributes {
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

export interface PaymentMethodCreationAttributes
  extends Optional<
    PaymentMethodAttributes,
    | "id"
    | "banco"
    | "tipoCuenta"
    | "numeroCuenta"
    | "titular"
    | "emailCuenta"
    | "documentoId"
    | "activo"
  > {}

export class PaymentMethod
  extends Model<PaymentMethodAttributes, PaymentMethodCreationAttributes>
  implements PaymentMethodAttributes
{
  declare id: string;
  declare negocioId: string;
  declare tipo: PaymentMethodType;
  declare banco: string | null;
  declare tipoCuenta: string | null;
  declare numeroCuenta: string | null;
  declare titular: string | null;
  declare emailCuenta: string | null;
  declare documentoId: string | null;
  declare activo: boolean;
}

// ---------------------------------------------------------------------------
// 9. Appointment (citas)
// ---------------------------------------------------------------------------
export interface AppointmentAttributes {
  id: string;
  negocioId: string;
  clienteId: string;
  servicioId: string | null;
  servicioNombre: string;
  servicioPrecio: number;
  servicioCategoria: string;
  servicioDuracion?: string | null;
  servicioDuracionMinutos: number;
  complementos: string[] | null;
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
  estado: CitaEstado;
  eventoGoogleId: string | null;
  cargaCalendar: boolean;
}

export interface AppointmentCreationAttributes
  extends Optional<
    AppointmentAttributes,
    | "id"
    | "servicioId"
    | "servicioDuracion"
    | "complementos"
    | "direccion"
    | "referencia"
    | "latitud"
    | "longitud"
    | "notas"
    | "eventoGoogleId"
    | "cargaCalendar"
  > {}

export class Appointment
  extends Model<AppointmentAttributes, AppointmentCreationAttributes>
  implements AppointmentAttributes
{
  declare id: string;
  declare negocioId: string;
  declare clienteId: string;
  declare servicioId: string | null;
  declare servicioNombre: string;
  declare servicioPrecio: number;
  declare servicioCategoria: string;
  declare servicioDuracion: string | null;
  declare servicioDuracionMinutos: number;
  declare complementos: string[] | null;
  declare tipoUbicacion: LocationType;
  declare direccion: string | null;
  declare referencia: string | null;
  declare latitud: number | null;
  declare longitud: number | null;
  declare fecha: string;
  declare horaInicio: string;
  declare horaFin: string;
  declare montoPagado: number;
  declare porcentaje: number;
  declare codigoSeguimiento: string;
  declare comprobanteArchivo: string;
  declare notas: string | null;
  declare estado: CitaEstado;
  declare eventoGoogleId: string | null;
  declare cargaCalendar: boolean;
  declare readonly creadoEn: Date;
  declare readonly actualizadoEn: Date;
}

let initialized = false;

export function initModels(sequelize: Sequelize): void {
  if (initialized) return;

  Business.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      nombre: { type: DataTypes.STRING(255), allowNull: false },
      slug: { type: DataTypes.STRING(100), allowNull: false, unique: true },
      slugAgendamiento: { type: DataTypes.STRING(100), allowNull: false, unique: true, field: "slug_agendamiento" },
      dominioPersonalizado: { type: DataTypes.STRING(255), allowNull: true, unique: true, field: "dominio_personalizado" },
      sitioWebUrl: { type: DataTypes.STRING(255), allowNull: true, field: "sitio_web_url" },
      origenesPermitidos: { type: DataTypes.JSON, allowNull: true, defaultValue: [], field: "origenes_permitidos" },
      zonaHoraria: { type: DataTypes.STRING(50), allowNull: false, defaultValue: "America/Guayaquil", field: "zona_horaria" },
      emailNotificaciones: { type: DataTypes.STRING(255), allowNull: false, field: "email_notificaciones" },
      telefonoWhatsapp: { type: DataTypes.STRING(25), allowNull: false, field: "telefono_whatsapp" },
      ubicacionEstudio: { type: DataTypes.STRING(255), allowNull: false, defaultValue: "Guayaquil, Ecuador", field: "ubicacion_estudio" },
      politicaCancelacion: { type: DataTypes.TEXT, allowNull: false, field: "politica_cancelacion" },
      tiempoBuffer: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 15, field: "tiempo_buffer" },
      logoUrl: { type: DataTypes.STRING(500), allowNull: true, field: "logo_url" },
      tema: { type: DataTypes.ENUM("dark-luxury", "editorial-light"), allowNull: false, defaultValue: "dark-luxury" },
      colorPrimario: { type: DataTypes.STRING(7), allowNull: false, defaultValue: "#D7835B", field: "color_primario" },
      colorSecundario: { type: DataTypes.STRING(7), allowNull: false, defaultValue: "#E89B75", field: "color_secundario" },
      googleRefreshToken: { type: DataTypes.TEXT, allowNull: true, field: "google_refresh_token" },
      googleCalendarEmail: { type: DataTypes.STRING(255), allowNull: true, field: "google_calendar_email" },
    },
    { sequelize, tableName: "negocios", createdAt: "creado_en", updatedAt: "actualizado_en" }
  );

  Client.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      negocioId: { type: DataTypes.UUID, allowNull: false, field: "negocio_id" },
      nombre: { type: DataTypes.STRING(255), allowNull: false },
      email: { type: DataTypes.STRING(255), allowNull: false },
      telefono: { type: DataTypes.STRING(50), allowNull: false },
      documentoId: { type: DataTypes.STRING(20), allowNull: false, field: "documento_id" },
    },
    { sequelize, tableName: "clientes", createdAt: "creado_en", updatedAt: "actualizado_en" }
  );

  User.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      negocioId: { type: DataTypes.UUID, allowNull: false, field: "negocio_id" },
      email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      password: { type: DataTypes.STRING(255), allowNull: false },
      nombre: { type: DataTypes.STRING(255), allowNull: false },
    },
    { sequelize, tableName: "usuarios", createdAt: "creado_en", updatedAt: "actualizado_en" }
  );

  ServiceCategory.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      negocioId: { type: DataTypes.UUID, allowNull: false, field: "negocio_id" },
      nombre: { type: DataTypes.STRING(100), allowNull: false },
      slug: { type: DataTypes.STRING(60), allowNull: false },
      orden: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { sequelize, tableName: "categorias_servicios", createdAt: "creado_en", updatedAt: "actualizado_en" }
  );

  Service.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      negocioId: { type: DataTypes.UUID, allowNull: false, field: "negocio_id" },
      categoriaId: { type: DataTypes.UUID, allowNull: false, field: "categoria_id" },
      nombre: { type: DataTypes.STRING(255), allowNull: false },
      descripcion: { type: DataTypes.TEXT, allowNull: true },
      precioTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false, field: "precio_total" },
      duracionMinutos: { type: DataTypes.INTEGER, allowNull: false, field: "duracion_minutos" },
      porcentajeAnticipo: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 50, field: "porcentaje_anticipo" },
      disponibleDomicilio: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: "disponible_domicilio" },
      disponibleEstudio: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: "disponible_estudio" },
      incluye: { type: DataTypes.JSON, allowNull: true, defaultValue: [] },
      activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      orden: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      redirigeWhatsapp: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: "redirige_whatsapp" },
      esComplemento: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: "es_complemento" },
    },
    { sequelize, tableName: "servicios", createdAt: "creado_en", updatedAt: "actualizado_en" }
  );

  WorkingHour.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      negocioId: { type: DataTypes.UUID, allowNull: false, field: "negocio_id" },
      diaSemana: { type: DataTypes.TINYINT, allowNull: false, field: "dia_semana" },
      horaApertura: { type: DataTypes.STRING(8), allowNull: false, field: "hora_apertura" },
      horaCierre: { type: DataTypes.STRING(8), allowNull: false, field: "hora_cierre" },
      activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { sequelize, tableName: "horarios_atencion", createdAt: "creado_en", updatedAt: "actualizado_en" }
  );

  ScheduleBlock.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      negocioId: { type: DataTypes.UUID, allowNull: false, field: "negocio_id" },
      fechaInicio: { type: DataTypes.DATEONLY, allowNull: false, field: "fecha_inicio" },
      fechaFin: { type: DataTypes.DATEONLY, allowNull: false, field: "fecha_fin" },
      horaInicio: { type: DataTypes.STRING(8), allowNull: true, field: "hora_inicio" },
      horaFin: { type: DataTypes.STRING(8), allowNull: true, field: "hora_fin" },
      motivo: { type: DataTypes.STRING(255), allowNull: true },
    },
    { sequelize, tableName: "bloqueos_agenda", createdAt: "creado_en", updatedAt: false }
  );

  PaymentMethod.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      negocioId: { type: DataTypes.UUID, allowNull: false, field: "negocio_id" },
      tipo: { type: DataTypes.ENUM("transferencia", "payphone", "stripe"), allowNull: false, defaultValue: "transferencia" },
      banco: { type: DataTypes.STRING(100), allowNull: true },
      tipoCuenta: { type: DataTypes.STRING(60), allowNull: true, field: "tipo_cuenta" },
      numeroCuenta: { type: DataTypes.STRING(60), allowNull: true, field: "numero_cuenta" },
      titular: { type: DataTypes.STRING(255), allowNull: true },
      emailCuenta: { type: DataTypes.STRING(255), allowNull: true, field: "email_cuenta" },
      documentoId: { type: DataTypes.STRING(20), allowNull: true, field: "documento_id" },
      activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { sequelize, tableName: "metodos_pago", createdAt: "creado_en", updatedAt: "actualizado_en" }
  );

  Appointment.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      negocioId: { type: DataTypes.UUID, allowNull: false, field: "negocio_id" },
      clienteId: { type: DataTypes.UUID, allowNull: false, field: "cliente_id" },
      servicioId: { type: DataTypes.UUID, allowNull: true, field: "servicio_id" },
      servicioNombre: { type: DataTypes.STRING(255), allowNull: false, field: "servicio_nombre" },
      servicioPrecio: { type: DataTypes.DECIMAL(10, 2), allowNull: false, field: "servicio_precio" },
      servicioCategoria: { type: DataTypes.STRING(60), allowNull: false, field: "servicio_categoria" },
      servicioDuracion: { type: DataTypes.STRING(20), allowNull: true, defaultValue: "90 min", field: "servicio_duracion" },
      servicioDuracionMinutos: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 90, field: "servicio_duracion_minutos" },
      complementos: { type: DataTypes.JSON, allowNull: true, defaultValue: [] },
      tipoUbicacion: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "studio", field: "tipo_ubicacion" },
      direccion: { type: DataTypes.TEXT, allowNull: true },
      referencia: { type: DataTypes.STRING(255), allowNull: true },
      latitud: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
      longitud: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
      fecha: { type: DataTypes.DATEONLY, allowNull: false },
      horaInicio: { type: DataTypes.STRING(5), allowNull: false, field: "hora_inicio" },
      horaFin: { type: DataTypes.STRING(5), allowNull: false, field: "hora_fin" },
      montoPagado: { type: DataTypes.DECIMAL(10, 2), allowNull: false, field: "monto_pagado" },
      porcentaje: { type: DataTypes.INTEGER, allowNull: false },
      codigoSeguimiento: { type: DataTypes.STRING(64), allowNull: false, unique: true, field: "codigo_seguimiento" },
      comprobanteArchivo: { type: DataTypes.TEXT, allowNull: false, field: "comprobante_archivo" },
      notas: { type: DataTypes.TEXT, allowNull: true },
      estado: {
        type: DataTypes.ENUM("pendiente", "pendiente_de_revision", "confirmada", "cancelada", "completada"),
        allowNull: false,
        defaultValue: "pendiente_de_revision",
      },
      eventoGoogleId: { type: DataTypes.STRING(255), allowNull: true, field: "evento_google_id" },
      cargaCalendar: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: "carga_calendar" },
    },
    { sequelize, tableName: "citas", createdAt: "creado_en", updatedAt: "actualizado_en" }
  );

  // Asociaciones
  Business.hasMany(Client, { foreignKey: "negocioId" });
  Client.belongsTo(Business, { foreignKey: "negocioId" });

  Business.hasMany(User, { foreignKey: "negocioId" });
  User.belongsTo(Business, { foreignKey: "negocioId" });

  Business.hasMany(ServiceCategory, { foreignKey: "negocioId" });
  ServiceCategory.belongsTo(Business, { foreignKey: "negocioId" });

  ServiceCategory.hasMany(Service, { foreignKey: "categoriaId" });
  Service.belongsTo(ServiceCategory, { foreignKey: "categoriaId" });

  Business.hasMany(Service, { foreignKey: "negocioId" });
  Service.belongsTo(Business, { foreignKey: "negocioId" });

  Business.hasMany(WorkingHour, { foreignKey: "negocioId" });
  WorkingHour.belongsTo(Business, { foreignKey: "negocioId" });

  Business.hasMany(ScheduleBlock, { foreignKey: "negocioId" });
  ScheduleBlock.belongsTo(Business, { foreignKey: "negocioId" });

  Business.hasMany(PaymentMethod, { foreignKey: "negocioId" });
  PaymentMethod.belongsTo(Business, { foreignKey: "negocioId" });

  Business.hasMany(Appointment, { foreignKey: "negocioId" });
  Appointment.belongsTo(Business, { foreignKey: "negocioId" });

  Client.hasMany(Appointment, { foreignKey: "clienteId" });
  Appointment.belongsTo(Client, { foreignKey: "clienteId" });

  initialized = true;
}
