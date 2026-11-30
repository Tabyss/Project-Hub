import { useState, useMemo, useEffect } from "react";
import { Plus, Loader2 } from "lucide-react";
import {
    useScheduleCategories,
    useScheduleTasks,
} from "../../hooks/queries/useSchedule";
import { useWorkspaceStore } from "../../store/workspaceStore";
import type { ScheduleTask, TaskStatus } from "../../types/schedule.types";
import { DsButton } from "../DesignSystem/DesignSystemPage";
import TaskFormModal from "./components/modals/TaskFormModal";
import TaskDetailPanel from "./components/sidebar/TaskDetailPanel";
import WeeklyTimeline from "./components/sidebar/WeeklyTimeline";

function getWeekDaysMonToSun(anchorDate: Date): Date[] {
    const day = anchorDate.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(anchorDate);
    monday.setDate(anchorDate.getDate() + diffToMonday);
    monday.setHours(0, 0, 0, 0);

    return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        return d;
    });
}

export default function SchedulePage() {
    const { scheduleFilters, activeQuickModal, triggerQuickModal } =
        useWorkspaceStore();
    const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
    const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false);

    const [taskModalState, setTaskModalState] = useState<{
        open: boolean;
        task?: ScheduleTask | null;
    }>({ open: false, task: null });

    // Tangkap trigger shortcut global dari TopBar / Menu
    useEffect(() => {
        if (activeQuickModal === "create-task") {
            setTaskModalState({ open: true, task: null });
            triggerQuickModal(null);
        }
    }, [activeQuickModal, triggerQuickModal]);

    const selectedDate = useMemo(
        () =>
            scheduleFilters.selectedDate
                ? new Date(scheduleFilters.selectedDate)
                : new Date(),
        [scheduleFilters.selectedDate],
    );

    const weekDays = useMemo(
        () => getWeekDaysMonToSun(selectedDate),
        [selectedDate],
    );

    const queryFilters = useMemo(() => {
        const start = new Date(weekDays[0]);
        const end = new Date(weekDays[6]);
        end.setHours(23, 59, 59, 999);

        return {
            start_date: start.toISOString(),
            end_date: end.toISOString(),
            ...(scheduleFilters.categoryId && {
                category_id: scheduleFilters.categoryId,
            }),
            ...(scheduleFilters.status && {
                status: scheduleFilters.status as TaskStatus,
            }),
        };
    }, [weekDays, scheduleFilters.categoryId, scheduleFilters.status]);

    const { data: categories = [] } = useScheduleCategories();
    const { data: tasks = [], isLoading } = useScheduleTasks(queryFilters);

    const activeTask = useMemo(
        () => tasks.find((t) => t.id === activeTaskId) || tasks[0] || null,
        [tasks, activeTaskId],
    );

    return (
        <div className="w-full min-w-0 max-w-full space-y-5 md:space-y-6">
            <div className="flex items-center justify-between gap-3">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-ink truncate">
                    Schedule
                </h1>

                <DsButton
                    variant="coral"
                    type="button"
                    className="shrink-0"
                    onClick={() =>
                        setTaskModalState({ open: true, task: null })
                    }
                >
                    <Plus size={15} /> New Task
                </DsButton>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-24">
                    <Loader2 className="animate-spin text-coral w-8 h-8" />
                </div>
            ) : (
                <div className="w-full min-w-0 flex flex-col xl:flex-row gap-5 xl:gap-6 items-stretch xl:items-start">
                    <WeeklyTimeline
                        weekDays={weekDays}
                        tasks={tasks}
                        selectedTaskId={activeTask?.id}
                        onSelectTask={(task) => {
                            setActiveTaskId(task.id);
                            setIsMobileDetailOpen(true);
                        }}
                    />

                    <TaskDetailPanel
                        task={activeTask}
                        isMobileOpen={isMobileDetailOpen}
                        onClose={() => {
                            setIsMobileDetailOpen(false);
                            setActiveTaskId(null);
                        }}
                        onEdit={(task) => {
                            setIsMobileDetailOpen(false);
                            setTaskModalState({ open: true, task });
                        }}
                    />
                </div>
            )}

            <TaskFormModal
                isOpen={taskModalState.open}
                onClose={() => setTaskModalState({ open: false, task: null })}
                categories={categories}
                initialData={taskModalState.task}
            />
        </div>
    );
}
