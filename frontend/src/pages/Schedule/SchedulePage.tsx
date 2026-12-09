import { useState, useMemo, useEffect } from "react";
import { Plus, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import {
    useScheduleCategories,
    useScheduleTasks,
    useUpdateTask,
} from "../../hooks/queries/useSchedule";
import { useWorkspaceStore } from "../../store/workspaceStore";
import type { ScheduleTask, TaskStatus } from "../../types/schedule.types";
import { DsButton } from "../DesignSystem/DesignSystemPage";
import TaskFormModal from "./components/modals/TaskFormModal";
import TaskDetailPanel from "./components/sidebar/TaskDetailPanel";
import WeeklyTimeline from "./components/sidebar/WeeklyTimeline";
import MonthCalendar from "./components/sidebar/MonthCalendar";

type ViewMode = "month" | "week";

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

// Grid bulan: mulai Senin, berakhir Minggu (kelipatan 7 hari)
function getMonthGrid(anchorDate: Date): Date[] {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const startOffset = (first.getDay() + 6) % 7;
    const endOffset = 6 - ((last.getDay() + 6) % 7);
    const total = startOffset + last.getDate() + endOffset;

    return Array.from(
        { length: total },
        (_, i) => new Date(year, month, 1 - startOffset + i),
    );
}

export default function SchedulePage() {
    const { scheduleFilters, activeQuickModal, triggerQuickModal } =
        useWorkspaceStore();
    const [view, setView] = useState<ViewMode>("month");
    const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
    const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false);

    const [taskModalState, setTaskModalState] = useState<{
        open: boolean;
        task?: ScheduleTask | null;
        defaultDate?: string;
    }>({ open: false, task: null });

    // Tanggal acuan (navigasi lokal), disinkronkan dengan filter global
    const storeDate = scheduleFilters.selectedDate;
    const [anchorDate, setAnchorDate] = useState<Date>(() =>
        storeDate ? new Date(storeDate) : new Date(),
    );
    useEffect(() => {
        if (storeDate) setAnchorDate(new Date(storeDate));
    }, [storeDate]);

    // Tangkap trigger shortcut global dari TopBar / Menu
    useEffect(() => {
        if (activeQuickModal === "create-task") {
            setTaskModalState({ open: true, task: null });
            triggerQuickModal(null);
        }
    }, [activeQuickModal, triggerQuickModal]);

    const weekDays = useMemo(() => getWeekDaysMonToSun(anchorDate), [anchorDate]);
    const monthDays = useMemo(() => getMonthGrid(anchorDate), [anchorDate]);

    const rangeDays = view === "month" ? monthDays : weekDays;

    const queryFilters = useMemo(() => {
        const start = new Date(rangeDays[0]);
        start.setHours(0, 0, 0, 0);
        const end = new Date(rangeDays[rangeDays.length - 1]);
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
    }, [rangeDays, scheduleFilters.categoryId, scheduleFilters.status]);

    const { data: categories = [] } = useScheduleCategories();
    const { data: tasks = [], isLoading } = useScheduleTasks(queryFilters);
    const updateTask = useUpdateTask();

    const activeTask = useMemo(
        () =>
            tasks.find((t) => t.id === activeTaskId) ||
            (view === "week" ? tasks[0] : null) ||
            null,
        [tasks, activeTaskId, view],
    );

    const handleToggleDone = (task: ScheduleTask) => {
        if (updateTask.isPending) return;
        updateTask.mutate({
            id: task.id,
            payload: {
                title: task.title,
                description: task.description ?? null,
                category_id: task.category_id ?? null,
                status: task.status === "completed" ? "todo" : "completed",
                labels: task.labels ?? [],
                start_time: task.start_time,
                end_time: task.end_time,
            },
        });
    };

    const handleSelectTask = (task: ScheduleTask) => {
        setActiveTaskId(task.id);
        setIsMobileDetailOpen(true);
    };

    const shift = (dir: -1 | 1) =>
        setAnchorDate((prev) => {
            if (view === "month") {
                return new Date(prev.getFullYear(), prev.getMonth() + dir, 1);
            }
            const d = new Date(prev);
            d.setDate(d.getDate() + dir * 7);
            return d;
        });

    const rangeLabel =
        view === "month"
            ? anchorDate.toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
              })
            : `${weekDays[0].toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
              })} – ${weekDays[6].toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
              })}`;

    const navBtn =
        "w-8 h-8 rounded-lg border border-line bg-surface text-ink-muted hover:text-ink hover:bg-canvas flex items-center justify-center cursor-pointer";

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

            {/* Toolbar: navigasi + switch view */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <button type="button" className={navBtn} onClick={() => shift(-1)}>
                        <ChevronLeft size={16} />
                    </button>
                    <button type="button" className={navBtn} onClick={() => shift(1)}>
                        <ChevronRight size={16} />
                    </button>
                    <span className="text-sm sm:text-base font-bold text-ink ml-1">
                        {rangeLabel}
                    </span>
                    <button
                        type="button"
                        onClick={() => setAnchorDate(new Date())}
                        className="ml-1 px-3 h-8 rounded-lg border border-line bg-surface text-xs font-bold text-ink hover:bg-canvas cursor-pointer"
                    >
                        Today
                    </button>
                </div>

                <div className="grid grid-cols-2 gap-1 bg-surface p-1 rounded-xl border border-line/70">
                    {(["month", "week"] as ViewMode[]).map((m) => (
                        <button
                            key={m}
                            type="button"
                            onClick={() => setView(m)}
                            className={`px-4 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors cursor-pointer ${
                                view === m
                                    ? "bg-ink text-canvas"
                                    : "text-ink-muted hover:text-ink"
                            }`}
                        >
                            {m}
                        </button>
                    ))}
                </div>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-24">
                    <Loader2 className="animate-spin text-coral w-8 h-8" />
                </div>
            ) : (
                <div className="w-full min-w-0 flex flex-col xl:flex-row gap-5 xl:gap-6 items-stretch xl:items-start">
                    {view === "month" ? (
                        <MonthCalendar
                            days={monthDays}
                            currentMonth={anchorDate.getMonth()}
                            tasks={tasks}
                            selectedTaskId={activeTask?.id}
                            onSelectTask={handleSelectTask}
                            onToggleDone={handleToggleDone}
                            onCreateOnDate={(date) =>
                                setTaskModalState({
                                    open: true,
                                    task: null,
                                    defaultDate: date.toISOString(),
                                })
                            }
                        />
                    ) : (
                        <WeeklyTimeline
                            weekDays={weekDays}
                            tasks={tasks}
                            selectedTaskId={activeTask?.id}
                            onSelectTask={handleSelectTask}
                        />
                    )}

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
                onClose={() =>
                    setTaskModalState({ open: false, task: null })
                }
                categories={categories}
                initialData={taskModalState.task}
                defaultDate={taskModalState.defaultDate}
            />
        </div>
    );
}