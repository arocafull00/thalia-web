export type AppointmentAiDraft = {
  patientId: string | null;
  employeeId: string | null;
  treatmentIds: string[];
  date: string | null;
  time: string | null;
  warning: string | null;
};
