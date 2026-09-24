import { useState } from "react";
import { toast } from "sonner";

import { prepareAppointmentAiDraft } from "@/components/appointments/appointment-ai-action";
import type { AppointmentAiDraft } from "@/components/appointments/appointment-ai-types";
import { APPOINTMENT_AI_COPY } from "@/copy/appointment-ai-copy";

export function useAppointmentAiDialog(
  onDraft: (draft: AppointmentAiDraft) => void,
) {
  const [message, setMessage] = useState("");
  const [isPending, setIsPending] = useState(false);

  const submit = async () => {
    if (!message.trim() || isPending) return;
    setIsPending(true);
    try {
      const draft = await prepareAppointmentAiDraft({ message });
      onDraft(draft);
      setMessage("");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : APPOINTMENT_AI_COPY.error,
      );
    } finally {
      setIsPending(false);
    }
  };

  return { message, setMessage, isPending, submit };
}
