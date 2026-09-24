export const APPOINTMENT_AI_COPY = {
  trigger: "Crear con IA",
  title: "Preparar cita con IA",
  description:
    "Describe la cita en una frase. Revisarás los datos antes de crearla.",
  label: "Petición",
  placeholder:
    "Quiero una cita para Juan Carlos con Paco el 8 de octubre para caries",
  submit: "Preparar cita",
  pending: "Interpretando petición...",
  cancel: "Cancelar",
  missingKey: "La demo de IA aún no está configurada.",
  billingRequired:
    "AI Gateway requiere configurar la facturación de Vercel antes de usar la demo.",
  error: "No se pudo interpretar la petición. Inténtalo de nuevo.",
  warningIntro: "Revisa o completa estos datos antes de crear la cita:",
  missing: {
    patient: "paciente",
    employee: "profesional",
    treatment: "tratamiento",
    date: "fecha",
    time: "hora",
  },
  unclear: "No se pudo interpretar la petición como una nueva cita.",
  uncertain:
    "La interpretación no es suficientemente fiable. Completa los campos manualmente.",
  unmatched: {
    patient: "No hay una coincidencia única para el paciente indicado.",
    employee: "No hay una coincidencia única para el profesional indicado.",
    treatment: "No hay una coincidencia única para el tratamiento indicado.",
  },
} as const;
