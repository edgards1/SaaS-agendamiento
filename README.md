# Agendamiento SaaS — Plataforma Multi-Tenant Beauty

Plataforma independiente de agendamiento de citas multi-tenant pensada para estudios de belleza (**Fer Herrera Beauty Studio**, **Lesley García Beauty** y nuevos negocios), con portal hosted tematizable (`/[slug]/agendar`), panel administrativo aislado (`/admin`) y API Headless con CORS (`/api/tenant/[slug]/*`).

## Características Principales

- **Multi-Tenant Real**: cada estudio tiene su propio `slug`, correo de notificaciones (`emailNotificaciones`), WhatsApp, ubicación, catálogo de servicios + complementos, horarios, bloqueos, cuentas bancarias, credenciales de Google Calendar/Drive y tema visual (`dark-luxury` o `editorial-light`).
- **Motor de Disponibilidad Corregido (`America/Guayaquil` GMT-5)**:
  - Respeta la duración real de cada servicio + complementos + tiempo buffer entre citas.
  - Convierte correctamente intervalos UTC de Google Calendar a hora local del negocio (sin desfase de 5 horas).
  - Formatea fechas `YYYY-MM-DD` sin retroceder al día anterior en zonas negativas.
  - Bloquea atómicamente horarios en estado `pendiente_de_revision` devolviendo `409 Conflict` ante reservas simultáneas.
- **Notificaciones Duales (Resend)**:
  - Email automático al correo del negocio con el comprobante adjunto, botón de revisión y enlace WhatsApp hacia la clienta.
  - Email automático de acuse de recibo a la clienta con su código de seguimiento, políticas y resumen.
  - Generación de archivo `.ics` descargable para calendario personal.
- **Persistencia Dual (`MySQL + Sequelize` o Fallback Local JSON)**:
  - Arranca en 1 comando sin necesidad de configurar MySQL (`DB_MODE=auto` usa `./data/saas-store.json` pre-sembrado con Fer Herrera y Lesley García).
  - Listo para producción con MySQL mediante `npm run db:migrate` y `npm run db:seed`.

## Arranque Rápido Local

```bash
npm install
npm run dev
```

Abre en tu navegador:
- **Directorio SaaS**: `http://localhost:3001/`
- **Portal Fer Herrera (Dark Luxury)**: `http://localhost:3001/ferherrera/agendar`
- **Portal Lesley García (Editorial Light)**: `http://localhost:3001/lesleygarciabeauty/agendar`
- **Panel Admin Multi-Tenant**: `http://localhost:3001/admin/login`

### Cuentas Demo Precargadas
| Estudio | Email | Contraseña |
| :--- | :--- | :--- |
| **Fer Herrera Beauty Studio** | `edgar_delgado_scott@hotmail.com` | `FerHerrera.2026` |
| **Lesley García Beauty** | `lesleygarciabeauty@gmail.com` | `LesleyBeauty.2026` |

## Base de Datos MySQL (Producción)

1. Copia `.env.example` a `.env` y completa `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`, `RESEND_API_KEY`, `AUTH_SECRET`, `ENCRYPTION_KEY`.
2. Ejecuta:

```bash
npm run db:migrate
npm run db:seed
```

## API Pública Headless (Integración con `ferherrera` u otras landings)

Todos los endpoints bajo `/api/tenant/[slug]/*` incluyen cabeceras CORS configurables con `ALLOWED_ORIGINS`:

- `GET  /api/tenant/:slug/config` — Bootstrap completo (branding, servicios, complementos, días activos, cuentas bancarias).
- `GET  /api/tenant/:slug/services` — Categorías, servicios y complementos activos.
- `GET  /api/tenant/:slug/availability?date=YYYY-MM-DD&serviceId=...&addons=id1,id2` — Horarios libres en tiempo real.
- `POST /api/tenant/:slug/bookings` — Crea reserva atómica, guarda comprobante y envía notificaciones.
- `GET  /api/tenant/:slug/bookings/:trackingCode` — Consulta pública del estado de una cita.

## Scripts de Verificación

```bash
npm run lint   # Verificación estricta de TypeScript
npm test       # Suite Vitest (timezone, motor disponibilidad, aislamiento multi-tenant)
npm run build  # Build de producción Next.js
```
