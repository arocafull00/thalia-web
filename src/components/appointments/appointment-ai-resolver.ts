import "server-only";

import { Temporal } from "temporal-polyfill";
import type { z } from "zod";

import type { AppointmentAiDraft } from "@/components/appointments/appointment-ai-types";
import { APPOINTMENT_AI_COPY } from "@/copy/appointment-ai-copy";
import { getEmployees } from "@/dal/employees.server.dal";
import { getPatientsByName } from "@/dal/patients.server.dal";
import { getTreatments } from "@/dal/treatments.server.dal";
import type { appointmentAiExtractionSchema } from "@/lib/schemas/appointment-ai-schema";

type Extraction = z.infer<typeof appointmentAiExtractionSchema>;

function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .replace(/\s+/g, " ")
    .trim();
}

function matchUnique<T extends { id: string }>(
  rows: T[],
  name: string | null,
  getName: (row: T) => string,
): string | null {
  if (!name) return null;

  const search = normalizeName(name);
  const exact = rows.filter((row) => normalizeName(getName(row)) === search);
  if (exact.length === 1) return exact[0].id;
  if (exact.length > 1) return null;

  const partial = rows.filter((row) =>
    normalizeName(getName(row)).includes(search),
  );
  return partial.length === 1 ? partial[0].id : null;
}

function validDate(value: string | null): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  try {
    return Temporal.PlainDate.from(value).toString() === value ? value : null;
  } catch {
    return null;
  }
}

function validTime(value: string | null): string | null {
  if (!value || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  return value;
}

export async function resolveAppointmentAiDraft(
  clinicId: string,
  extraction: Extraction,
): Promise<AppointmentAiDraft> {
  const [patients, employees, treatments] = await Promise.all([
    extraction.patientName
      ? getPatientsByName(clinicId, extraction.patientName)
      : Promise.resolve([]),
    extraction.employeeName ? getEmployees(clinicId) : Promise.resolve([]),
    extraction.treatmentName ? getTreatments(clinicId) : Promise.resolve([]),
  ]);

  const treatmentId = matchUnique(
    treatments,
    extraction.treatmentName,
    (treatment) => treatment.name,
  );

  const patientId = matchUnique(
    patients,
    extraction.patientName,
    (patient) => patient.full_name,
  );
  const employeeId = matchUnique(
    employees.filter((employee) => employee.active !== false),
    extraction.employeeName,
    (employee) => employee.full_name,
  );
  const warnings = [
    extraction.patientName &&
      !patientId &&
      APPOINTMENT_AI_COPY.unmatched.patient,
    extraction.employeeName &&
      !employeeId &&
      APPOINTMENT_AI_COPY.unmatched.employee,
    extraction.treatmentName &&
      !treatmentId &&
      APPOINTMENT_AI_COPY.unmatched.treatment,
  ].filter(Boolean);

  return {
    patientId,
    employeeId,
    treatmentIds: treatmentId ? [treatmentId] : [],
    date: validDate(extraction.date),
    time: validTime(extraction.time),
    warning: warnings.length ? warnings.join(" ") : null,
  };
}
