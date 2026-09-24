"use client";

import type { AppointmentAiDraft } from "@/components/appointments/appointment-ai-types";
import { useAppointmentAiDialog } from "@/components/appointments/hooks/use-appointment-ai-dialog";
import AppDialog from "@/components/ui/app-dialog";
import AppDialogDescription from "@/components/ui/app-dialog-description";
import AppDialogFooter from "@/components/ui/app-dialog-footer";
import AppDialogHeader from "@/components/ui/app-dialog-header";
import AppDialogTitle from "@/components/ui/app-dialog-title";
import AppSheetContent from "@/components/ui/app-sheet-content";
import { Button } from "@/components/ui/button";
import { APPOINTMENT_AI_COPY } from "@/copy/appointment-ai-copy";

type AppointmentAiDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDraft: (draft: AppointmentAiDraft) => void;
};

export default function AppointmentAiDialog({
  open,
  onOpenChange,
  onDraft,
}: AppointmentAiDialogProps) {
  const { message, setMessage, isPending, submit } =
    useAppointmentAiDialog(onDraft);

  return (
    <AppDialog open={open} onOpenChange={onOpenChange}>
      <AppSheetContent>
        <AppDialogHeader>
          <AppDialogTitle>{APPOINTMENT_AI_COPY.title}</AppDialogTitle>
          <AppDialogDescription>
            {APPOINTMENT_AI_COPY.description}
          </AppDialogDescription>
        </AppDialogHeader>
        <form
          className="mt-5 flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label className="space-y-2">
            <span className="text-sm text-ink-secondary">
              {APPOINTMENT_AI_COPY.label}
            </span>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder={APPOINTMENT_AI_COPY.placeholder}
              maxLength={1000}
              rows={5}
              className="w-full resize-none rounded-xl border border-border-field bg-surface px-3 py-2.5 text-sm text-ink outline-none ring-primary focus:ring-2"
            />
          </label>
          <AppDialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {APPOINTMENT_AI_COPY.cancel}
            </Button>
            <Button type="submit" disabled={isPending || !message.trim()}>
              {isPending
                ? APPOINTMENT_AI_COPY.pending
                : APPOINTMENT_AI_COPY.submit}
            </Button>
          </AppDialogFooter>
        </form>
      </AppSheetContent>
    </AppDialog>
  );
}
