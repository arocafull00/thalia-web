"use server";

import { experimental_evaluate as evaluate, generateText, Output } from "ai";

import { resolveAppointmentAiDraft } from "@/components/appointments/appointment-ai-resolver";
import type { AppointmentAiDraft } from "@/components/appointments/appointment-ai-types";
import { APPOINTMENT_AI_COPY } from "@/copy/appointment-ai-copy";
import {
  formatClinicDayKey,
  resolveAppointmentTimezone,
} from "@/lib/appointment-datetime";
import { logger } from "@/lib/logger";
import {
  appointmentAiExtractionSchema,
  appointmentAiRequestSchema,
} from "@/lib/schemas/appointment-ai-schema";
import { getAppBootstrap } from "@/lib/server/bootstrap";

export async function prepareAppointmentAiDraft(input: {
  message: string;
}): Promise<AppointmentAiDraft> {
  const { message } = appointmentAiRequestSchema.parse(input);
  const bootstrap = await getAppBootstrap();
  const membership = bootstrap.memberships.find(
    (item) => item.clinicId === bootstrap.activeClinicId,
  );

  if (
    !bootstrap.user ||
    !bootstrap.activeClinicId ||
    !membership ||
    !["owner", "admin"].includes(membership.role)
  ) {
    throw new Error("No tienes permisos para preparar esta cita.");
  }

  if (!process.env.AI_GATEWAY_API_KEY) {
    throw new Error(APPOINTMENT_AI_COPY.missingKey);
  }

  const timezone = resolveAppointmentTimezone(bootstrap.activeClinicTimezone);
  const today = formatClinicDayKey(new Date(), timezone);

  try {
    const { output } = await generateText({
      model: "openai/gpt-5.4-mini",
      output: Output.object({ schema: appointmentAiExtractionSchema }),
      system:
        "Extrae solo los datos explícitos de una solicitud de cita en español. Devuelve null para cualquier dato ausente o dudoso. No inventes pacientes, profesionales, tratamientos ni horas. Convierte fechas relativas usando el día y la zona horaria dados. Si no se indica el año, usa la próxima ocurrencia de esa fecha. Fecha en YYYY-MM-DD y hora en HH:mm.",
      prompt: `Hoy en la clínica: ${today}. Zona horaria: ${timezone}. Petición: ${message}`,
    });

    const assessment = await evaluate({
      model: "typesafe-ai/jev",
      state: { request: message, extraction: output },
      questions: {
        intent: {
          type: "choice",
          instructions: "¿Qué quiere hacer el usuario?",
          criteria: {
            create: "Crear o preparar una nueva cita",
            other: "Otra operación o una conversación ajena a citas",
            unclear: "No queda clara la intención",
          },
        },
        faithful: {
          type: "boolean",
          instructions:
            "¿Los nombres, el tratamiento, la fecha y la hora extraídos están respaldados por la petición? Los valores null representan datos ausentes.",
        },
      },
    });

    if (assessment.answers.intent.choice !== "create") {
      throw new Error(APPOINTMENT_AI_COPY.unclear);
    }

    if (assessment.answers.faithful.probability < 0.8) {
      return {
        patientId: null,
        employeeId: null,
        treatmentIds: [],
        date: null,
        time: null,
        warning: APPOINTMENT_AI_COPY.uncertain,
      };
    }

    return await resolveAppointmentAiDraft(bootstrap.activeClinicId, output);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === APPOINTMENT_AI_COPY.unclear
    ) {
      throw error;
    }
    logger.warn(
      logger.fmt`Appointment AI draft failed: ${error instanceof Error ? error.name : "unknown"}`,
    );
    if (
      /valid credit card on file|customer_verification_required/i.test(
        String(error),
      )
    ) {
      throw new Error(APPOINTMENT_AI_COPY.billingRequired);
    }
    throw new Error(APPOINTMENT_AI_COPY.error);
  }
}
