"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import PatientCreateDialog from "@/components/patients/components/form/patient-create-dialog";
import PatientEditDialog from "@/components/patients/components/form/patient-edit-dialog";
import PatientsFilters from "@/components/patients/components/list/patients-filters";
import PatientsFiltersSheet from "@/components/patients/components/list/patients-filters-sheet";
import PatientsTable from "@/components/patients/components/list/patients-table";
import PageCard from "@/components/ui/page-card";
import PageEmptyState from "@/components/ui/page-empty-state";
import { MobileFab } from "@/components/ui/primitives/mobile-fab";
import { Notice } from "@/components/ui/primitives/notice";
import {
  PAGE_LIST_SKELETON_ROWS,
  SkeletonList,
} from "@/components/ui/primitives/skeleton-list";
import { PATIENTS_COPY } from "@/copy/patients-copy";
import { useActiveClinic } from "@/lib/hooks/use-active-clinic";
import { useFilterSearch } from "@/lib/hooks/use-filter-search";
import { usePatientAvatar } from "@/lib/hooks/use-patient-avatar";
import { usePatientsPage } from "@/lib/hooks/use-patients";
import { useTopbarActions } from "@/lib/hooks/use-topbar-actions";
import { useUrlFilters } from "@/lib/hooks/use-url-filters";
import {
  parseMarketingFilter,
  PATIENTS_PAGE_SIZE,
} from "@/lib/patient-pagination";
import type { PatientsPageQuery } from "@/stores/patients-store";
import type { Patient } from "@/types/database.types";

const PATIENT_FILTER_DEFAULTS = { marketing: "", page: "", q: "" };

type PatientsPageClientProps = {
  initialPatients?: Patient[];
  initialTotal?: number;
  initialQuery?: PatientsPageQuery;
};

export default function PatientsPageClient({
  initialPatients,
  initialTotal,
  initialQuery,
}: PatientsPageClientProps) {
  const router = useRouter();
  const { isExternal } = useActiveClinic();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingPatientId, setEditingPatientId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);
  const { filters, setFilter, setFilters } = useUrlFilters(
    PATIENT_FILTER_DEFAULTS,
  );

  // Cualquier cambio de filtro, búsqueda incluida, vuelve a la página 1:
  // quedarse en la 5 tras filtrar deja la tabla vacía sin explicar por qué.
  const setFilterAndResetPage = useCallback(
    (key: string, value: string) => {
      setFilters({ [key]: value, page: "" });
    },
    [setFilters],
  );

  const { searchQuery, handleSearchChange } = useFilterSearch(
    filters.q,
    setFilterAndResetPage,
  );
  // La página vive en la URL para que un enlace compartido abra donde estaba.
  // El tope a 0 evita que un `?page=-3` escrito a mano llegue al offset del DAL.
  const pageIndex = Math.max(0, Number.parseInt(filters.page, 10) || 0);

  const pageFilters = useMemo(
    () => ({
      marketingOptIn: parseMarketingFilter(filters.marketing),
      page: pageIndex,
      search: filters.q,
    }),
    [filters.marketing, filters.q, pageIndex],
  );

  const patients = usePatientsPage(pageFilters, {
    initialPatients,
    initialTotal,
    initialQuery,
  });

  const editingPatient = useMemo(
    () => patients.patients.find((patient) => patient.id === editingPatientId),
    [editingPatientId, patients.patients],
  );
  const editingPatientAvatar = usePatientAvatar(editingPatient);

  const hasActiveFilters = Boolean(searchQuery.trim() || filters.marketing);
  const showEmptyState =
    !patients.isLoading &&
    !patients.error &&
    !hasActiveFilters &&
    patients.total === 0;

  const handleOpenFiltersSheet = () => {
    setSheetKey((key) => key + 1);
    setSheetOpen(true);
  };

  const handleEditDialogOpenChange = (nextOpen: boolean) => {
    setEditDialogOpen(nextOpen);
  };

  const handleEdit = (id: string) => {
    setEditingPatientId(id);
    setEditDialogOpen(true);
  };

  useTopbarActions({
    buttons: [
      {
        title: patients.isRefreshing
          ? PATIENTS_COPY.page.refreshing
          : PATIENTS_COPY.page.refresh,
        icon: RefreshCw,
        iconClassName: patients.isRefreshing
          ? "animate-spin motion-reduce:animate-none"
          : undefined,
        disabled: patients.isRefreshing,
        variant: "ghost",
        testId: "patients-refresh-trigger",
        onClick: () => void patients.refresh(),
      },
      ...(!isExternal
        ? [
            {
              title: "Nuevo paciente",
              testId: "patient-create-trigger",
              onClick: () => setDialogOpen(true),
            },
          ]
        : []),
    ],
  });

  return (
    <div data-testid="patients-page" className="flex min-h-0 flex-1 flex-col">
      <PageCard
        filters={
          <PatientsFilters
            search={filters.q}
            marketing={filters.marketing}
            onSearchChange={handleSearchChange}
            onMarketingChange={(value) =>
              setFilterAndResetPage("marketing", value)
            }
            onOpenSheet={handleOpenFiltersSheet}
          />
        }
      >
        {patients.isLoading ? (
          <SkeletonList count={PAGE_LIST_SKELETON_ROWS} />
        ) : null}
        {patients.error ? (
          <Notice tone="danger" message={PATIENTS_COPY.page.loadError} />
        ) : null}
        {showEmptyState ? (
          <PageEmptyState message={PATIENTS_COPY.page.empty} />
        ) : null}
        {!showEmptyState && !patients.isLoading ? (
          <PatientsTable
            patients={patients.patients}
            onEdit={isExternal ? undefined : handleEdit}
            pagination={{
              pageIndex,
              pageSize: PATIENTS_PAGE_SIZE,
              total: patients.total,
              onPageChange: (next) =>
                setFilter("page", next === 0 ? "" : String(next)),
            }}
          />
        ) : null}
      </PageCard>
      {!isExternal ? (
        <PatientCreateDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      ) : null}
      {!isExternal && editingPatient ? (
        <PatientEditDialog
          patient={editingPatient}
          open={editDialogOpen}
          avatarDisplayUri={editingPatientAvatar.avatarDisplayUri}
          avatarUploadPending={editingPatientAvatar.avatarUploadPending}
          onAvatarFileSelected={editingPatientAvatar.onAvatarFileSelected}
          onOpenChange={handleEditDialogOpenChange}
          onSuccess={() => {}}
          onViewDetail={() => {
            handleEditDialogOpenChange(false);
            router.push(`/patients/${editingPatient.id}`);
          }}
        />
      ) : null}
      <PatientsFiltersSheet
        key={sheetKey}
        open={sheetOpen}
        filters={filters}
        onApply={(updates) => setFilters({ ...updates, page: "" })}
        onClear={() => setFilters(PATIENT_FILTER_DEFAULTS)}
        onDismiss={() => setSheetOpen(false)}
      />
      {!isExternal ? (
        <MobileFab label="Nuevo paciente" onClick={() => setDialogOpen(true)} />
      ) : null}
    </div>
  );
}
