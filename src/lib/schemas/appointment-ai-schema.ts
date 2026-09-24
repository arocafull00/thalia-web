import { z } from "zod";

export const appointmentAiRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
});

export const appointmentAiExtractionSchema = z.object({
  patientName: z.string().trim().max(120).nullable(),
  employeeName: z.string().trim().max(120).nullable(),
  date: z.string().trim().max(10).nullable(),
  time: z.string().trim().max(5).nullable(),
  treatmentName: z.string().trim().max(120).nullable(),
});
