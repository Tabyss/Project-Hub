import { useState, useEffect } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import Modal from "../../../../components/common/Modal";
import { DsButton } from "../../../DesignSystem/DesignSystemPage";
import {
    useCreateTask,
    useUpdateTask,
} from "../../../../hooks/queries/useSchedule";
import type {
    ScheduleCategory,
    ScheduleTask,
    TaskStatus,
} from "../../../../types/schedule.types";

interface TaskFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    categories: ScheduleCategory[];
    initialData?: ScheduleTask | null;
}

interface SubtaskDraft {
    id?: string;
    title: string;
    is_completed: boolean;
}

const INPUT_CLASS =
    "w-full px-3.5 py-2 bg-canvas border border-line rounded-xl text-sm text-ink outline-none focus:border-coral";

const toLocalDatetimeInput = (iso?: string) => {
    const d = iso ? new Date(iso) : new Date();
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 16);
};

export default function TaskFormModal({
    isOpen,
    onClose,
    categories,
    initialData,
}: TaskFormModalProps) {
    const createTask = useCreateTask();
    const updateTask = useUpdateTask();
    const isPending = createTask.isPending || updateTask.isPending;

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [status, setStatus] = useState<TaskStatus>("todo");
    const [categoryId, setCategoryId] = useState("");
    const [labelsInput, setLabelsInput] = useState("");
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");
    const [subtasks, setSubtasks] = useState<SubtaskDraft[]>([]);
    const [newSubtask, setNewSubtask] = useState("");

    useEffect(() => {
        if (initialData) {
            setTitle(initialData.title);
            setDescription(initialData.description || "");
            setStatus(initialData.status);
            setCategoryId(initialData.category_id || "");
            setLabelsInput((initialData.labels || []).join(", "));
            setStartTime(toLocalDatetimeInput(initialData.start_time));
            setEndTime(toLocalDatetimeInput(initialData.end_time));
            setSubtasks(
                (initialData.subtasks || []).map((s) => ({
                    id: s.id,
                    title: s.title,
                    is_completed: s.is_completed,
                })),
            );
        } else {
            const now = new Date();
            const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
            setTitle("");
            setDescription("");
            setStatus("todo");
            setCategoryId(categories[0]?.id || "");
            setLabelsInput("");
            setStartTime(toLocalDatetimeInput(now.toISOString()));
            setEndTime(toLocalDatetimeInput(oneHourLater.toISOString()));
            setSubtasks([]);
        }
        setNewSubtask("");
    }, [initialData, isOpen, categories]);

    const handleAddSubtask = () => {
        if (!newSubtask.trim()) return;
        setSubtasks([
            ...subtasks,
            { title: newSubtask.trim(), is_completed: false },
        ]);
        setNewSubtask("");
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;

        const payload = {
            title: title.trim(),
            description: description.trim() || null,
            status,
            category_id: categoryId || null,
            labels: labelsInput
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            start_time: new Date(startTime).toISOString(),
            end_time: new Date(endTime).toISOString(),
            subtasks: subtasks.map((s) => ({
                title: s.title,
                is_completed: s.is_completed,
            })),
        };

        if (initialData?.id) {
            updateTask.mutate(
                { id: initialData.id, payload },
                { onSuccess: onClose },
            );
        } else {
            createTask.mutate(payload, { onSuccess: onClose });
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={initialData ? "Edit Task" : "Create New Task"}
        >
            <form
                onSubmit={handleSubmit}
                className="space-y-4 max-h-[75vh] overflow-y-auto pr-1"
            >
                <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                        Task Title *
                    </label>
                    <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className={INPUT_CLASS}
                        placeholder="Create component button web"
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                            Category
                        </label>
                        <select
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                            className={INPUT_CLASS}
                        >
                            <option value="">No Category</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                            Progress
                        </label>
                        <select
                            value={status}
                            onChange={(e) =>
                                setStatus(e.target.value as TaskStatus)
                            }
                            className={INPUT_CLASS}
                        >
                            <option value="todo">Todo</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                            Start Time *
                        </label>
                        <input
                            type="datetime-local"
                            required
                            value={startTime}
                            onChange={(e) => setStartTime(e.target.value)}
                            className={INPUT_CLASS}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                            End Time *
                        </label>
                        <input
                            type="datetime-local"
                            required
                            value={endTime}
                            onChange={(e) => setEndTime(e.target.value)}
                            className={INPUT_CLASS}
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                        Labels (Comma separated)
                    </label>
                    <input
                        type="text"
                        value={labelsInput}
                        onChange={(e) => setLabelsInput(e.target.value)}
                        className={INPUT_CLASS}
                        placeholder="Urgent, Design System, UI"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                        Description
                    </label>
                    <textarea
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className={INPUT_CLASS}
                    />
                </div>

                {/* Subtasks Builder */}
                <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                        Checklist Subtasks
                    </label>
                    <div className="flex gap-2 mb-2">
                        <input
                            type="text"
                            value={newSubtask}
                            onChange={(e) => setNewSubtask(e.target.value)}
                            onKeyDown={(e) =>
                                e.key === "Enter" &&
                                (e.preventDefault(), handleAddSubtask())
                            }
                            className={INPUT_CLASS}
                            placeholder="Tambah item checklist..."
                        />
                        <button
                            type="button"
                            onClick={handleAddSubtask}
                            className="px-3 rounded-xl bg-surface border border-line hover:border-coral text-ink cursor-pointer"
                        >
                            <Plus size={16} />
                        </button>
                    </div>
                    <div className="space-y-1.5">
                        {subtasks.map((sub, idx) => (
                            <div
                                key={sub.id ?? idx}
                                className="flex items-center justify-between px-3 py-1.5 bg-canvas rounded-lg border border-line text-xs"
                            >
                                <span className="text-ink">{sub.title}</span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setSubtasks(
                                            subtasks.filter(
                                                (_, i) => i !== idx,
                                            ),
                                        )
                                    }
                                    className="text-ink-muted hover:text-red-500 cursor-pointer"
                                >
                                    <Trash2 size={13} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="pt-2 flex justify-end">
                    <DsButton
                        type="submit"
                        variant="coral"
                        disabled={isPending}
                    >
                        {isPending ? (
                            <Loader2 className="animate-spin" size={16} />
                        ) : initialData ? (
                            "Save Changes"
                        ) : (
                            "Create Task"
                        )}
                    </DsButton>
                </div>
            </form>
        </Modal>
    );
}
