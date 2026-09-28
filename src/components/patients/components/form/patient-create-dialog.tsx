"use client";

import PatientCreateForm from "@/components/patients/components/form/patient-create-form";
import AppDialog from "@/components/ui/app-dialog";
import AppDialogDescription from "@/components/ui/app-dialog-description";
import AppDialogFooter from "@/components/ui/app-dialog-footer";
import AppDialogHeader from "@/components/ui/app-dialog-header";
import AppDialogTitle from "@/components/ui/app-dialog-title";
import AppSheetContent from "@/components/ui/app-sheet-content";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/ui/primitives/action-button";
import {
  FORM_ACTION_ICONS,
  FORM_ACTION_ICON_CLASS,
} from "@/components/ui/primitives/form-action-icons";
import { PATIENT_CREATE_COPY } from "@/copy/patient-create-copy";
import { usePatientCreateDialog } from "@/lib/hooks/use-patient-create-dialog";

type PatientCreateDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function PatientCreateDialog({
  open,
  onOpenChange,
}: PatientCreateDialogProps) {
  const dialog = usePatientCreateDialog(() => onOpenChange(false));

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
  };

  const handleCancel = () => {
    dialog.reset();
    onOpenChange(false);
  };

  return (
    <AppDialog open={open} onOpenChange={handleOpenChange}>
      <AppSheetContent>
        <AppDialogHeader>
          <AppDialogTitle>{PATIENT_CREATE_COPY.title}</AppDialogTitle>
          <AppDialogDescription>
            {PATIENT_CREATE_COPY.description}
          </AppDialogDescription>
        </AppDialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-1">
          <PatientCreateForm
            register={dialog.register}
            control={dialog.control}
            errors={dialog.errors}
            avatarDisplayUri={dialog.avatarDisplayUri}
            avatarInitials={dialog.avatarInitials}
            avatarUploadPending={dialog.avatarUploadPending}
            onAvatarFileSelected={dialog.onAvatarFileSelected}
          />
        </div>
        <AppDialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            className="rounded-button px-3 py-1.5 text-sm"
          >
            <FORM_ACTION_ICONS.cancel
              className={FORM_ACTION_ICON_CLASS}
              aria-hidden="true"
            />
            {PATIENT_CREATE_COPY.actions.cancel}
          </Button>
          <ActionButton
            icon={FORM_ACTION_ICONS.save}
            title={
              dialog.isPending
                ? PATIENT_CREATE_COPY.actions.saving
                : PATIENT_CREATE_COPY.actions.save
            }
            disabled={dialog.isPending}
            testId="patient-create-submit"
            onClick={dialog.handleSubmit}
          />
        </AppDialogFooter>
      </AppSheetContent>
    </AppDialog>
  );
}
