import { useState } from "react";
import {
    Pencil,
    Trash2,
    X,
    Plus,
    Calendar,
    Clock,
    CheckCircle2,
    Circle,
    Loader2,
    ListTodo,
} from "lucide-react";
import {
    useUpdateTask,
    useDeleteTask,
    useCreateSubtask,
    useToggleSubtask,
    useDeleteSubtask,
} from "../../../../hooks/queries/useSchedule";
import type {
    ScheduleTask,
    TaskStatus,
} from "../../../../types/schedule.types";

interface TaskDetailPanelProps {
    task: ScheduleTask | null;
    isMobileOpen?: boolean;
    onClose: () => void;
    onEdit: (task: ScheduleTask) => void;
}

const STATUS_OPTIONS: {
    value: TaskStatus;
    label: string;
    activeClass: string;
}[] = [
    {
        value: "todo",
        label: "todo",
        activeClass: "bg-amber-500/15 text-amber-600 border-amber-500/40",
    },
    {
        value: "in_progress",
        label: "In Progress",
        activeClass: "bg-sky-500/15 text-sky-600 border-sky-500/40",
    },
    {
        value: "completed",
        label: "Completed",
        activeClass: "bg-emerald-500/15 text-emerald-600 border-emerald-500/40",
    },
];

export default function TaskDetailPanel({
    task,
    isMobileOpen = false,
    onClose,
    onEdit,
}: TaskDetailPanelProps) {
    const [newSubtaskTitle, setNewSubtaskTitle] = useState("");

    const updateTask = useUpdateTask();
    const deleteTask = useDeleteTask();
    const createSubtask = useCreateSubtask();
    const toggleSubtask = useToggleSubtask();
    const deleteSubtask = useDeleteSubtask();

    if (!task) {
        return (
            <aside className="hidden xl:flex w-88 shrink-0 rounded-2xl border border-line/70 bg-surface/40 p-6 flex-col items-center justify-center text-center min-h-[320px]">
                <ListTodo className="w-8 h-8 text-ink-muted/50 mb-2" />
                <p className="text-sm font-semibold text-ink">
                    No Task Selected
                </p>
                <p className="text-xs text-ink-muted mt-1">
                    Click any schedule block on the timeline to view details,
                    update progress, or manage checklists.
                </p>
            </aside>
        );
    }

    const subtasks = task.subtasks || [];
    const completedCount = subtasks.filter((s) => s.is_completed).length;
    const progressPercent =
        subtasks.length > 0
            ? Math.round((completedCount / subtasks.length) * 100)
            : task.status === "completed"
              ? 100
              : task.status === "in_progress"
                ? 50
                : 0;

    const handleStatusChange = (status: TaskStatus) => {
        if (status === task.status || updateTask.isPending) return;
        updateTask.mutate({
            id: task.id,
            payload: {
                title: task.title,
                description: task.description ?? null,
                category_id: task.category_id ?? null,
                status,
                labels: task.labels ?? [],
                start_time: task.start_time,
                end_time: task.end_time,
            },
        });
    };

    const handleAddSubtask = (e: React.FormEvent) => {
        e.preventDefault();
        const title = newSubtaskTitle.trim();
        if (!title || createSubtask.isPending) return;

        createSubtask.mutate(
            { taskId: task.id, title },
            {
                onSuccess: () => setNewSubtaskTitle(""),
            },
        );
    };

    const handleDeleteTask = () => {
        if (!window.confirm(`Hapus jadwal "${task.title}"?`)) return;
        deleteTask.mutate(task.id, {
            onSuccess: () => onClose(),
        });
    };

    const startDate = new Date(task.start_time);
    const endDate = new Date(task.end_time);

    const formattedDate = startDate.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

    const formattedTime = `${startDate.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    })} – ${endDate.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    })}`;

    const panelContent = (
        <div className="flex flex-col h-full max-h-[82vh] xl:max-h-none">
            {/* Top Action Bar */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
                <div className="flex items-center gap-2 min-w-0">
                    {task.category && (
                        <span
                            style={{
                                backgroundColor: `${task.category.color}20`,
                                color: task.category.color,
                            }}
                            className="px-2.5 py-1 rounded-full text-[11px] font-bold truncate"
                        >
                            {task.category.name}
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                    <button
                        type="button"
                        onClick={() => onEdit(task)}
                        title="Edit Task"
                        className="w-8 h-8 rounded-full hover:bg-surface text-ink-muted hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
                    >
                        <Pencil size={14} />
                    </button>
                    <button
                        type="button"
                        onClick={handleDeleteTask}
                        disabled={deleteTask.isPending}
                        title="Delete Task"
                        className="w-8 h-8 rounded-full hover:bg-red-500/10 text-ink-muted hover:text-red-500 flex items-center justify-center transition-colors cursor-pointer"
                    >
                        <Trash2 size={14} />
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        title="Close Panel"
                        className="xl:hidden w-8 h-8 rounded-full bg-surface text-ink flex items-center justify-center cursor-pointer ml-1"
                    >
                        <X size={15} />
                    </button>
                </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-0.5">
                {/* Title & DateTime */}
                <div>
                    <h2
                        className={`text-lg font-bold text-ink leading-snug ${
                            task.status === "completed"
                                ? "line-through opacity-70"
                                : ""
                        }`}
                    >
                        {task.title}
                    </h2>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-muted">
                        <span className="inline-flex items-center gap-1.5">
                            <Calendar size={13} className="text-coral" />
                            {formattedDate}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <Clock size={13} className="text-coral" />
                            {formattedTime}
                        </span>
                    </div>

                    {task.description && (
                        <p className="mt-3 text-xs text-ink-muted leading-relaxed bg-surface/60 p-3 rounded-xl border border-line/50">
                            {task.description}
                        </p>
                    )}
                </div>

                {/* QUICK STATUS / PROGRESS SWITCHER */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                            Quick Progress
                        </span>
                        {updateTask.isPending && (
                            <Loader2
                                size={12}
                                className="animate-spin text-coral"
                            />
                        )}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 bg-surface p-1 rounded-xl border border-line/70">
                        {STATUS_OPTIONS.map((opt) => {
                            const active = task.status === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() =>
                                        handleStatusChange(opt.value)
                                    }
                                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer truncate ${
                                        active
                                            ? `${opt.activeClass} shadow-2xs`
                                            : "border-transparent text-ink-muted hover:text-ink"
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* CHECKLIST / SUBTASKS */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                            Checklist ({completedCount}/{subtasks.length})
                        </span>
                        <span className="text-[11px] font-bold text-coral">
                            {progressPercent}%
                        </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-1.5 bg-surface rounded-full overflow-hidden">
                        <div
                            style={{ width: `${progressPercent}%` }}
                            className="h-full bg-coral rounded-full transition-all duration-300"
                        />
                    </div>

                    {/* Inline Add Checklist Form */}
                    <form
                        onSubmit={handleAddSubtask}
                        className="flex items-center gap-1.5"
                    >
                        <input
                            type="text"
                            value={newSubtaskTitle}
                            onChange={(e) => setNewSubtaskTitle(e.target.value)}
                            placeholder="Add checklist item..."
                            className="flex-1 min-w-0 bg-surface border border-line rounded-xl px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-coral transition-colors"
                        />
                        <button
                            type="submit"
                            disabled={
                                !newSubtaskTitle.trim() ||
                                createSubtask.isPending
                            }
                            className="w-8 h-8 rounded-xl bg-ink text-canvas hover:bg-coral disabled:opacity-40 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                            title="Add Item"
                        >
                            {createSubtask.isPending ? (
                                <Loader2 size={13} className="animate-spin" />
                            ) : (
                                <Plus size={14} />
                            )}
                        </button>
                    </form>

                    {/* Checklist Items */}
                    {subtasks.length > 0 ? (
                        <ul className="space-y-1.5">
                            {subtasks.map((sub) => (
                                <li
                                    key={sub.id}
                                    className="group flex items-center justify-between gap-2 p-2 rounded-xl bg-surface/60 hover:bg-surface border border-line/40 transition-colors"
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            toggleSubtask.mutate({
                                                taskId: task.id,
                                                subtaskId: sub.id,
                                                is_completed: !sub.is_completed,
                                            })
                                        }
                                        className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                                    >
                                        {sub.is_completed ? (
                                            <CheckCircle2
                                                size={16}
                                                className="text-emerald-500 shrink-0"
                                            />
                                        ) : (
                                            <Circle
                                                size={16}
                                                className="text-ink-muted group-hover:text-coral shrink-0"
                                            />
                                        )}
                                        <span
                                            className={`text-xs leading-snug break-words ${
                                                sub.is_completed
                                                    ? "line-through text-ink-muted"
                                                    : "text-ink font-medium"
                                            }`}
                                        >
                                            {sub.title}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            deleteSubtask.mutate({
                                                taskId: task.id,
                                                subtaskId: sub.id,
                                            })
                                        }
                                        className="opacity-100 xl:opacity-0 xl:group-hover:opacity-100 text-ink-muted hover:text-red-500 p-1 rounded-lg transition-opacity cursor-pointer shrink-0"
                                        title="Remove item"
                                    >
                                        <X size={13} />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-[11px] text-ink-muted text-center py-3 bg-surface/30 rounded-xl border border-dashed border-line/60">
                            No checklist items yet. Type above and press Enter.
                        </p>
                    )}
                </div>

                {/* Labels */}
                {task.labels && task.labels.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-line/60">
                        {task.labels.map((label) => (
                            <span
                                key={label}
                                className="px-2.5 py-0.5 rounded-full bg-surface border border-line text-[10px] font-semibold text-ink-muted"
                            >
                                #{label}
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <>
            {/* Desktop Sticky Right Panel */}
            <aside className="hidden xl:block w-88 shrink-0 rounded-2xl border border-line/70 bg-canvas p-5 shadow-2xs sticky top-0">
                {panelContent}
            </aside>

            {/* Mobile & Tablet Bottom Sheet Drawer */}
            {isMobileOpen && (
                <div className="xl:hidden fixed inset-0 z-50 flex items-end justify-center">
                    <div
                        onClick={onClose}
                        className="fixed inset-0 bg-ink/45 backdrop-blur-xs"
                    />
                    <div className="relative w-full max-w-lg bg-canvas rounded-t-[28px] border-t border-line p-5 pb-8 shadow-2xl z-10 animate-in slide-in-from-bottom duration-200">
                        <div className="w-10 h-1 rounded-full bg-line mx-auto mb-3" />
                        {panelContent}
                    </div>
                </div>
            )}
        </>
    );
}
