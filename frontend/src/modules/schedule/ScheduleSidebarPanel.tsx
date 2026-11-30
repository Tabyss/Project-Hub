import { useState, useEffect } from "react";
import { useWorkspaceStore } from "../../store/workspaceStore";
import { useScheduleCategories, useTaskStats } from "../../hooks/queries/useSchedule";
import CategoryFormModal from "../../pages/Schedule/components/modals/CategoryFormModal";
import MiniCalendar from "../../pages/Schedule/components/sidebar/MiniCalendar";
import ScheduleFilters from "../../pages/Schedule/components/sidebar/ScheduleFilters";
import TaskCompletionChart from "../../pages/Schedule/components/sidebar/TaskCompletionChart";
import type { ScheduleCategory } from "../../types/schedule.types";


interface ScheduleSidebarPanelProps {
  onSelectComplete?: () => void;
}

export default function ScheduleSidebarPanel({
  onSelectComplete,
}: ScheduleSidebarPanelProps) {
  const {
    scheduleFilters,
    setScheduleFilters,
    activeQuickModal,
    triggerQuickModal,
  } = useWorkspaceStore();
  const { data: categories = [] } = useScheduleCategories();
  const { data: stats } = useTaskStats();

  const [categoryModal, setCategoryModal] = useState<{
    open: boolean;
    category?: ScheduleCategory | null;
  }>({ open: false, category: null });

  useEffect(() => {
    if (activeQuickModal === "create-schedule-category") {
      setCategoryModal({ open: true, category: null });
      triggerQuickModal(null);
    }
  }, [activeQuickModal, triggerQuickModal]);

  const selectedDate = scheduleFilters.selectedDate
    ? new Date(scheduleFilters.selectedDate)
    : new Date();

  return (
    <div className="space-y-5">
      <MiniCalendar
        selectedDate={selectedDate}
        onSelectDate={(date) => {
          setScheduleFilters({ selectedDate: date.toISOString() });
          onSelectComplete?.();
        }}
      />

      <ScheduleFilters
        categories={categories}
        selectedCategory={scheduleFilters.categoryId}
        onSelectCategory={(categoryId) => {
          setScheduleFilters({ categoryId });
          onSelectComplete?.();
        }}
        selectedStatus={scheduleFilters.status}
        onSelectStatus={(status) => {
          setScheduleFilters({ status });
          onSelectComplete?.();
        }}
        onOpenCategoryModal={(category) =>
          setCategoryModal({ open: true, category })
        }
      />

      <TaskCompletionChart stats={stats} />

      <CategoryFormModal
        isOpen={categoryModal.open}
        onClose={() => setCategoryModal({ open: false, category: null })}
        initialData={categoryModal.category}
      />
    </div>
  );
}