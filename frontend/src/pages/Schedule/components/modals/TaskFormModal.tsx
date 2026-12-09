import { useState, useEffect } from "react";
import { Loader2, Plus, Trash2, Repeat } from "lucide-react";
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
    RepeatRule,
} from "../../../../types/schedule.types";

interface TaskFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    categories: ScheduleCategory[];
    initialData?: ScheduleTask | null;
    /** ISO string tanggal yang diklik di kalender (default jam 09:00) */
    defaultDate?: string;
}

interface SubtaskDraft {
    id?: string;
    title: string;
    is_completed: boolean;
}

type RepeatMode = "none" | "daily" | "weekdays" | "weekly" | "custom";

const INPUT_CLASS =
    "w-full px-3.5 py-2 bg-canvas border border-line rounded-xl text-sm text-ink outline-none focus:border-coral";

// Index 0 = Senin ... 6 = Minggu (sama dengan weekday() di Python)
const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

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
    defaultDate,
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

    // Repeat (hanya untuk task baru)
    const [repeatMode, setRepeatMode] = useState<RepeatMode>("none");
    const [repeatDays, setRepeatDays] = useState<number[]>([]);
    const [repeatCount, setRepeatCount] = useState(7);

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
            const base = defaultDate ? new Date(defaultDate) : new Date();
            if (defaultDate) base.setHours(9, 0, 0, 0);
            const oneHourLater = new Date(base.getTime() + 60 * 60 * 1000);
            setTitle("");
            setDescription("");
            setStatus("todo");
            setCategoryId(categories[0]?.id || "");
            setLabelsInput("");
            setStartTime(toLocalDatetimeInput(base.toISOString()));
            setEndTime(toLocalDatetimeInput(oneHourLater.toISOString()));
            setSubtasks([]);
        }
        setNewSubtask("");
        setRepeatMode("none");
        setRepeatDays([]);
        setRepeatCount(7);
    }, [initialData, isOpen, categories, defaultDate]);

    const handleAddSubtask = () => {
        if (!newSubtask.trim()) return;
        setSubtasks([
            ...subtasks,
            { title: newSubtask.trim(), is_completed: false },
        ]);
        setNewSubtask("");
    };

    const toggleRepeatDay = (idx: number) =>
        setRepeatDays((prev) =>
            prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx],
        );

    const buildRepeat = (): RepeatRule | null => {
        if (repeatMode === "none") return null;
        const tz = -new Date().getTimezoneOffset();
        const occurrences = Math.min(120, Math.max(2, repeatCount || 2));

        if (repeatMode === "daily") {
            return { frequency: "daily", occurrences, tz_offset_minutes: tz };
        }
        if (repeatMode === "weekly") {
            return { frequency: "weekly", occurrences, tz_offset_minutes: tz };
        }
        if (repeatMode === "weekdays") {
            return {
                frequency: "custom",
                days_of_week: [0, 1, 2, 3, 4],
                occurrences,
                tz_offset_minutes: tz,
            };
        }
        return {
            frequency: "custom",
            days_of_week: [...repeatDays].sort(),
            occurrences,
            tz_offset_minutes: tz,
        };
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;

        const start = new Date(startTime);
        const end = new Date(endTime);
        if (end <= start) {
            window.alert("Waktu selesai harus setelah waktu mulai.");
            return;
        }
        if (
            !initialData &&
            repeatMode === "custom" &&
            repeatDays.length === 0
        ) {
            window.alert("Pilih minimal satu hari untuk pengulangan.");
            return;
        }

        const payload = {
            title: title.trim(),
            description: description.trim() || null,
            status,
            category_id: categoryId || null,
            labels: labelsInput
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            start_time: start.toISOString(),
            end_time: end.toISOString(),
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
            const createPayload = { ...payload, repeat: buildRepeat() };
            createTask.mutate(
                createPayload,
                { onSuccess: onClose },
            );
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
                        placeholder="Upload konten / Belajar React"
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

                {/* Repeat — hanya saat membuat task baru */}
                {!initialData && (
                    <div className="space-y-2.5 rounded-xl border border-line bg-surface/40 p-3">
                        <div className="flex items-center gap-2">
                            <Repeat size={14} className="text-coral" />
                            <label className="text-xs font-semibold text-ink">
                                Repeat
                            </label>
                        </div>

                        <select
                            value={repeatMode}
                            onChange={(e) =>
                                setRepeatMode(e.target.value as RepeatMode)
                            }
                            className={INPUT_CLASS}
                        >
                            <option value="none">Tidak berulang</option>
                            <option value="daily">Setiap hari</option>
                            <option value="weekdays">Senin – Jumat</option>
                            <option value="weekly">Setiap minggu (hari yang sama)</option>
                            <option value="custom">Pilih hari sendiri</option>
                        </select>

                        {repeatMode === "custom" && (
                            <div className="flex flex-wrap gap-1.5">
                                {DAY_LABELS.map((label, idx) => {
                                    const active = repeatDays.includes(idx);
                                    return (
                                        <button
                                            key={label}
                                            type="button"
                                            onClick={() => toggleRepeatDay(idx)}
                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                                                active
                                                    ? "bg-coral text-white border-coral"
                                                    : "bg-canvas text-ink-muted border-line hover:text-ink"
                                            }`}
                                        >
                                            {label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {repeatMode !== "none" && (
                            <div className="flex items-center gap-2 text-xs text-ink-muted">
                                <span>Total</span>
                                <input
                                    type="number"
                                    min={2}
                                    max={120}
                                    value={repeatCount}
                                    onChange={(e) =>
                                        setRepeatCount(Number(e.target.value))
                                    }
                                    className="w-20 px-2.5 py-1.5 bg-canvas border border-line rounded-lg text-sm text-ink outline-none focus:border-coral"
                                />
                                <span>jadwal (termasuk yang pertama)</span>
                            </div>
                        )}

                        <p className="text-[11px] text-ink-muted">
                            Untuk belajar beberapa kali sehari, cukup buat
                            beberapa task di hari yang sama (mis. 08:00, 13:00,
                            19:00).
                        </p>
                    </div>
                )}

                <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                        Labels (Comma separated)
                    </label>
                    <input
                        type="text"
                        value={labelsInput}
                        onChange={(e) => setLabelsInput(e.target.value)}
                        className={INPUT_CLASS}
                        placeholder="Urgent, Content, Study"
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
                        ) : repeatMode !== "none" ? (
                            "Create Tasks"
                        ) : (
                            "Create Task"
                        )}
                    </DsButton>
                </div>
            </form>
        </Modal>
    );
}