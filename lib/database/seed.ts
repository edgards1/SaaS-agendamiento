import "dotenv/config";
import { getDb, isMysqlMode } from "./connection";
import {
  Business,
  PaymentMethod,
  Service,
  ServiceCategory,
  User,
  WorkingHour,
} from "./models";
import { buildInitialSeedData } from "./seed-data";
import { writeLocalStore } from "./local-store";

async function runSeed() {
  const seed = buildInitialSeedData();

  if (!isMysqlMode()) {
    writeLocalStore(seed);
    console.log("✅ Store local reinicializado con tenants: ferherrera y lesleygarciabeauty.");
    process.exit(0);
  }

  getDb();

  for (const tenant of seed.tenants) {
    await Business.findOrCreate({
      where: { slug: tenant.slug },
      defaults: {
        id: tenant.id,
        nombre: tenant.nombre,
        slug: tenant.slug,
        slugAgendamiento: tenant.slugAgendamiento,
        dominioPersonalizado: tenant.dominioPersonalizado,
        sitioWebUrl: tenant.sitioWebUrl,
        origenesPermitidos: tenant.origenesPermitidos,
        zonaHoraria: tenant.zonaHoraria,
        emailNotificaciones: tenant.emailNotificaciones,
        telefonoWhatsapp: tenant.telefonoWhatsapp,
        ubicacionEstudio: tenant.ubicacionEstudio,
        politicaCancelacion: tenant.politicaCancelacion,
        tiempoBuffer: tenant.tiempoBuffer,
        logoUrl: tenant.logoUrl,
        tema: tenant.tema,
        colorPrimario: tenant.colorPrimario,
        colorSecundario: tenant.colorSecundario,
        googleRefreshToken: null,
        googleCalendarEmail: null,
      },
    });
  }

  for (const user of seed.users) {
    await User.findOrCreate({
      where: { email: user.email },
      defaults: user,
    });
  }

  for (const cat of seed.categories) {
    await ServiceCategory.findOrCreate({
      where: { id: cat.id },
      defaults: cat,
    });
  }

  for (const svc of seed.services) {
    await Service.findOrCreate({
      where: { id: svc.id },
      defaults: svc,
    });
  }

  for (const wh of seed.workingHours) {
    await WorkingHour.findOrCreate({
      where: { negocioId: wh.negocioId, diaSemana: wh.diaSemana },
      defaults: {
        id: wh.id,
        negocioId: wh.negocioId,
        diaSemana: wh.diaSemana,
        horaApertura: wh.horaApertura,
        horaCierre: wh.horaCierre,
        activo: wh.activo,
      },
    });
  }

  for (const pm of seed.paymentMethods) {
    await PaymentMethod.findOrCreate({
      where: { id: pm.id },
      defaults: pm,
    });
  }

  console.log("✅ Seed MySQL aplicado con éxito (ferherrera + lesleygarciabeauty).");
  process.exit(0);
}

runSeed().catch((err) => {
  console.error("❌ Error ejecutando seed:", err);
  process.exit(1);
});
