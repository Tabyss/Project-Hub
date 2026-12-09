import { useState } from "react";
import { Plus, CheckCircle2, Circle } from "lucide-react";
import type { ScheduleTask } from "../../../../types/schedule.types";

interface MonthCalendarProps {
    days: Date[]; // grid hari (kelipatan 7, mulai Senin)
    currentMonth: number; // 0-11, untuk meredupkan hari di luar bulan
    tasks: ScheduleTask[];
    selectedTaskId?: string;
    onSelectTask: (task: ScheduleTask) => void;
    onToggleDone: (task: ScheduleTask) => void;
    onCreateOnDate: (date: Date) => void;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MAX_VISIBLE = 3;

const startOfDay = (d: Date) => {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x.getTime();
};

const fmtTime = (iso: string) =>
    new Date(iso).toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });

export default function MonthCalendar({
    days,
    currentMonth,
    tasks,
    selectedTaskId,
    onSelectTask,
    onToggleDone,
    onCreateOnDate,
}: MonthCalendarProps) {
    const [expanded, setExpanded] = useState<Set<number>>(new Set());
    const todayKey = startOfDay(new Date());

    const toggleExpand = (key: number) =>
        setExpanded((prev) => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });

    const tasksForDay = (day: Date) => {
        const key = startOfDay(day);
        return tasks
            .filter((t) => {
                const s = startOfDay(new Date(t.start_time));
                const e = startOfDay(new Date(t.end_time));
                return key >= s && key <= Math.max(s, e);
            })
            .sort(
                (a, b) =>
                    new Date(a.start_time).getTime() -
                    new Date(b.start_time).getTime(),
            );
    };

    return (
        <div className="w-full flex-1 min-w-0 max-w-full border border-line/70 rounded-2xl bg-canvas overflow-hidden">
            <div className="w-full overflow-x-auto">
                <div className="min-w-[760px] p-3 sm:p-4">
                    {/* Header hari */}
                    <div className="grid grid-cols-7 gap-2 mb-2">
                        {WEEKDAYS.map((w) => (
                            <span
                                key={w}
                                className="text-center text-[11px] font-bold text-ink-muted"
                            >
                                {w}
                            </span>
                        ))}
                    </div>

                    {/* Grid tanggal */}
                    <div className="grid grid-cols-7 gap-2">
                        {days.map((day) => {
                            const key = startOfDay(day);
                            const isToday = key === todayKey;
                            const inMonth = day.getMonth() === currentMonth;
                            const dayTasks = tasksForDay(day);
                            const done = dayTasks.filter(
                                (t) => t.status === "completed",
                            ).length;
                            const isExpanded = expanded.has(key);
                            const visible = isExpanded
                                ? dayTasks
                                : dayTasks.slice(0, MAX_VISIBLE);
                            const hidden = dayTasks.length - visible.length;

                            return (
                                <div
                                    key={key}
                                    className={`group relative min-h-[118px] rounded-2xl border p-1.5 flex flex-col gap-1 transition-colors ${
                                        isToday
                                            ? "border-coral bg-coral/[0.04]"
                                            : "border-line bg-surface/40"
                                    } ${inMonth ? "" : "opacity-45"}`}
                                >
                                    {/* Baris atas: progress + tombol tambah + nomor */}
                                    <div className="flex items-center justify-between gap-1 px-0.5">
                                        <div className="flex items-center gap-1 min-w-0">
                                            <button
                                                type="button"
                                                title="Tambah jadwal di hari ini"
                                                onClick={() =>
                                                    onCreateOnDate(day)
                                                }
                                                className="w-5 h-5 rounded-md flex items-center justify-center text-ink-muted hover:text-coral hover:bg-surface opacity-100 xl:opacity-0 xl:group-hover:opacity-100 transition-opacity cursor-pointer"
                                            >
                                                <Plus size={12} />
                                            </button>
                                            {dayTasks.length > 0 && (
                                                <span
                                                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md ${
                                                        done === dayTasks.length
                                                            ? "bg-emerald-500/15 text-emerald-600"
                                                            : "bg-surface text-ink-muted"
                                                    }`}
                                                >
                                                    {done}/{dayTasks.length}
                                                </span>
                                            )}
                                        </div>
                                        <span
                                            className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                                                isToday
                                                    ? "bg-coral text-white"
                                                    : "text-ink"
                                            }`}
                                        >
                                            {day.getDate()}
                                        </span>
                                    </div>

                                    {/* Daftar task */}
                                    <div className="flex flex-col gap-1">
                                        {visible.map((task) => {
                                            const color =
                                                task.category?.color ||
                                                "#FF6B57";
                                            const isDone =
                                                task.status === "completed";
                                            const isSelected =
                                                task.id === selectedTaskId;
                                            return (
                                                <div
                                                    key={task.id}
                                                    style={{
                                                        backgroundColor:
                                                            isSelected
                                                                ? `${color}40`
                                                                : `${color}1F`,
                                                        borderLeft: `3px solid ${color}`,
                                                    }}
                                                    className={`flex items-center gap-1 rounded-md pl-1 pr-1.5 py-0.5 ${
                                                        isSelected
                                                            ? "ring-1 ring-coral/50"
                                                            : ""
                                                    }`}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onToggleDone(task)
                                                        }
                                                        title={
                                                            isDone
                                                                ? "Tandai belum selesai"
                                                                : "Tandai selesai"
                                                        }
                                                        className="shrink-0 cursor-pointer"
                                                    >
                                                        {isDone ? (
                                                            <CheckCircle2
                                                                size={13}
                                                                className="text-emerald-500"
                                                            />
                                                        ) : (
                                                            <Circle
                                                                size={13}
                                                                className="text-ink-muted hover:text-coral"
                                                            />
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onSelectTask(task)
                                                        }
                                                        className="flex-1 min-w-0 text-left cursor-pointer"
                                                    >
                                                        <span
                                                            className={`block truncate text-[10px] font-semibold leading-tight text-ink ${
                                                                isDone
                                                                    ? "line-through opacity-60"
                                                                    : ""
                                                            }`}
                                                        >
                                                            <span className="text-ink-muted font-medium mr-1">
                                                                {fmtTime(
                                                                    task.start_time,
                                                                )}
                                                            </span>
                                                            {task.title}
                                                        </span>
                                                    </button>
                                                </div>
                                            );
                                        })}

                                        {hidden > 0 && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleExpand(key)
                                                }
                                                className="text-left text-[10px] font-bold text-coral px-1 cursor-pointer"
                                            >
                                                +{hidden} lainnya
                                            </button>
                                        )}
                                        {isExpanded &&
                                            dayTasks.length > MAX_VISIBLE && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleExpand(key)
                                                    }
                                                    className="text-left text-[10px] font-bold text-ink-muted px-1 cursor-pointer"
                                                >
                                                    Ringkas
                                                </button>
                                            )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
