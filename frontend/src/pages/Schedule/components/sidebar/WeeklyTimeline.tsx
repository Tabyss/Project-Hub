import { useMemo, useState, useEffect, useRef } from "react";
import type { ScheduleTask } from "../../../../types/schedule.types";

interface WeeklyTimelineProps {
    weekDays: Date[];
    tasks: ScheduleTask[];
    selectedTaskId?: string;
    onSelectTask: (task: ScheduleTask) => void;
}

const START_HOUR = 0; // 00:00 (12 AM)
const END_HOUR = 23; // 23:00 (11 PM)
const HOUR_HEIGHT = 64; // 64px per jam
const MIN_CARD_HEIGHT = 28;

interface LayoutedTask {
    task: ScheduleTask;
    top: number;
    height: number;
    colIndex: number;
    totalCols: number;
}

function layoutDayTasks(dayTasks: ScheduleTask[]): LayoutedTask[] {
    if (dayTasks.length === 0) return [];

    const items = dayTasks
        .map((task) => {
            const start = new Date(task.start_time);
            const end = new Date(task.end_time);

            const startMins = Math.max(
                0,
                start.getHours() * 60 + start.getMinutes(),
            );
            let endMins = end.getHours() * 60 + end.getMinutes();

            if (
                end.toDateString() !== start.toDateString() ||
                endMins <= startMins
            ) {
                endMins = 24 * 60;
            }

            const durationMins = Math.max(15, endMins - startMins);
            const top = (startMins / 60) * HOUR_HEIGHT;
            const height = Math.max(
                MIN_CARD_HEIGHT,
                (durationMins / 60) * HOUR_HEIGHT,
            );

            return {
                task,
                startMins,
                endMins: startMins + durationMins,
                top,
                height,
                colIndex: 0,
                totalCols: 1,
            };
        })
        .sort((a, b) => a.startMins - b.startMins || b.endMins - a.endMins);

    const clusters: (typeof items)[] = [];
    let currentCluster: typeof items = [];
    let clusterEnd = -1;

    for (const item of items) {
        if (currentCluster.length === 0 || item.startMins < clusterEnd) {
            currentCluster.push(item);
            clusterEnd = Math.max(clusterEnd, item.endMins);
        } else {
            clusters.push(currentCluster);
            currentCluster = [item];
            clusterEnd = item.endMins;
        }
    }
    if (currentCluster.length > 0) {
        clusters.push(currentCluster);
    }

    for (const cluster of clusters) {
        const columns: number[] = [];
        for (const item of cluster) {
            let placedCol = columns.findIndex(
                (colEnd) => colEnd <= item.startMins,
            );
            if (placedCol === -1) {
                placedCol = columns.length;
                columns.push(item.endMins);
            } else {
                columns[placedCol] = item.endMins;
            }
            item.colIndex = placedCol;
        }
        for (const item of cluster) {
            item.totalCols = columns.length;
        }
    }

    return items;
}

export default function WeeklyTimeline({
    weekDays,
    tasks,
    selectedTaskId,
    onSelectTask,
}: WeeklyTimelineProps) {
    const [now, setNow] = useState(() => new Date());
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const timer = setInterval(() => {
            setNow(new Date());
        }, 15_000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!scrollContainerRef.current) return;
        const currentHour = new Date().getHours();
        const targetHour = Math.max(0, currentHour - 2);
        scrollContainerRef.current.scrollTop = targetHour * HOUR_HEIGHT;
    }, []);

    const hours = useMemo(
        () =>
            Array.from(
                { length: END_HOUR - START_HOUR + 1 },
                (_, i) => START_HOUR + i,
            ),
        [],
    );

    const totalTimelineHeight = hours.length * HOUR_HEIGHT;

    const currentMinutesFromMidnight = now.getHours() * 60 + now.getMinutes();
    const currentLineTop = (currentMinutesFromMidnight / 60) * HOUR_HEIGHT;

    const isCurrentWeekDisplayed = weekDays.some(
        (d) => d.toDateString() === now.toDateString(),
    );

    const timezoneLabel = useMemo(() => {
        const offsetMinutes = -now.getTimezoneOffset();
        const sign = offsetMinutes >= 0 ? "+" : "-";
        const hoursOffset = Math.floor(Math.abs(offsetMinutes) / 60);
        return `GMT ${sign}${hoursOffset}`;
    }, [now]);

    const formatHourLabel = (hour: number) => {
        if (hour === 0) return "12 AM";
        if (hour === 12) return "12 PM";
        return hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
    };

    const formatTimeRange = (startStr: string, endStr: string) => {
        const opts: Intl.DateTimeFormatOptions = {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
        };
        const s = new Date(startStr).toLocaleTimeString("en-GB", opts);
        const e = new Date(endStr).toLocaleTimeString("en-GB", opts);
        return `${s} – ${e}`;
    };

    const currentTimeBadge = now.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });

    return (
        <div className="w-full flex-1 min-w-0 max-w-full border border-line/70 rounded-2xl bg-canvas overflow-hidden">
            {/* Single Scroll Viewport (Hanya isi tabel timeline yang scroll X & Y) */}
            <div
                ref={scrollContainerRef}
                className="w-full h-[65vh] min-h-[460px] max-h-[680px] overflow-auto relative scroll-smooth overscroll-contain"
            >
                <div
                    className="min-w-[740px] flex flex-col"
                    style={{ width: "100%" }}
                >
                    {/* Sticky Top Header (Tanggal & Hari) */}
                    <div
                        className="sticky top-0 z-30 grid items-center py-3 border-b border-line bg-surface/95 backdrop-blur-xs"
                        style={{
                            gridTemplateColumns: `68px repeat(${weekDays.length}, minmax(96px, 1fr))`,
                        }}
                    >
                        {/* Pojok Kiri Atas Sticky (Timezone) */}
                        <div className="sticky h-full left-0 z-40 bg-surface items-center text-center text-[10px] font-bold uppercase tracking-wider text-ink-muted py-1">
                            {timezoneLabel}
                        </div>

                        {weekDays.map((day) => {
                            const isToday =
                                day.toDateString() === now.toDateString();
                            return (
                                <div
                                    key={day.toISOString()}
                                    className="flex flex-col items-center justify-center gap-0.5 px-1"
                                >
                                    <span
                                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-extrabold transition-colors ${
                                            isToday
                                                ? "bg-coral text-white shadow-xs"
                                                : "text-ink"
                                        }`}
                                    >
                                        {String(day.getDate()).padStart(2, "0")}
                                    </span>
                                    <span
                                        className={`text-[11px] font-semibold ${
                                            isToday
                                                ? "text-coral font-bold"
                                                : "text-ink-muted"
                                        }`}
                                    >
                                        {day.toLocaleDateString("en-US", {
                                            weekday: "short",
                                        })}
                                    </span>
                                </div>
                            );
                        })}
                    </div>

                    {/* Body Grid 24 Jam */}
                    <div
                        className="relative grid"
                        style={{
                            height: totalTimelineHeight,
                            gridTemplateColumns: `68px repeat(${weekDays.length}, minmax(96px, 1fr))`,
                        }}
                    >
                        {/* Sticky Left Column: Sumbu Jam 24 Jam */}
                        <div className="sticky left-0 z-20 relative border-r border-line bg-canvas/95 backdrop-blur-xs select-none">
                            {hours.map((hour, idx) => (
                                <div
                                    key={hour}
                                    style={{ top: idx * HOUR_HEIGHT }}
                                    className={`absolute inset-x-0 text-center text-[11px] font-semibold text-ink-muted ${
                                        idx === 0
                                            ? "top-1.5"
                                            : "-translate-y-1/2"
                                    }`}
                                >
                                    {formatHourLabel(hour)}
                                </div>
                            ))}

                            {/* Badge Jam Realtime */}
                            {isCurrentWeekDisplayed && (
                                <div
                                    style={{ top: currentLineTop }}
                                    className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 px-1.5 py-0.5 rounded-md bg-coral text-white text-[10px] font-bold shadow-xs pointer-events-none"
                                >
                                    {currentTimeBadge}
                                </div>
                            )}
                        </div>

                        {/* Kolom Per Hari */}
                        {weekDays.map((day) => {
                            const isToday =
                                day.toDateString() === now.toDateString();
                            const dayTasks = tasks.filter(
                                (t) =>
                                    new Date(t.start_time).toDateString() ===
                                    day.toDateString(),
                            );
                            const layoutedTasks = layoutDayTasks(dayTasks);

                            return (
                                <div
                                    key={day.toISOString()}
                                    className={`relative border-r border-line/50 last:border-r-0 ${
                                        isToday ? "bg-coral/[0.025]" : ""
                                    }`}
                                >
                                    {/* Garis Grid Horizontal Per Jam & 30 Menit */}
                                    {hours.map((hour, idx) => (
                                        <div
                                            key={hour}
                                            style={{
                                                top: idx * HOUR_HEIGHT,
                                                height: HOUR_HEIGHT,
                                            }}
                                            className="absolute inset-x-0 border-b border-line/50 pointer-events-none"
                                        >
                                            <div className="w-full h-1/2 border-b border-dashed border-line/25" />
                                        </div>
                                    ))}

                                    {/* Garis Realtime Horizontal */}
                                    {isCurrentWeekDisplayed && (
                                        <div
                                            style={{ top: currentLineTop }}
                                            className={`absolute inset-x-0 z-10 pointer-events-none flex items-center ${
                                                isToday
                                                    ? "opacity-100"
                                                    : "opacity-35"
                                            }`}
                                        >
                                            {isToday && (
                                                <span className="w-2.5 h-2.5 -ml-[5px] rounded-full bg-coral ring-2 ring-canvas shrink-0" />
                                            )}
                                            <div
                                                className={`w-full ${
                                                    isToday
                                                        ? "h-[2px] bg-coral"
                                                        : "border-t border-dashed border-coral"
                                                }`}
                                            />
                                        </div>
                                    )}

                                    {/* Blok Kartu Task */}
                                    {layoutedTasks.map(
                                        ({
                                            task,
                                            top,
                                            height,
                                            colIndex,
                                            totalCols,
                                        }) => {
                                            const isSelected =
                                                task.id === selectedTaskId;
                                            const accentColor =
                                                task.category?.color ||
                                                "#FF6B57";
                                            const widthPercent =
                                                100 / totalCols;
                                            const leftPercent =
                                                colIndex * widthPercent;
                                            const isCompact = height < 46;

                                            return (
                                                <button
                                                    key={task.id}
                                                    type="button"
                                                    onClick={() =>
                                                        onSelectTask(task)
                                                    }
                                                    style={{
                                                        top: `${top + 1}px`,
                                                        height: `${height - 2}px`,
                                                        left: `calc(${leftPercent}% + 4px)`,
                                                        width: `calc(${widthPercent}% - 8px)`,
                                                        backgroundColor:
                                                            isSelected
                                                                ? accentColor
                                                                : `${accentColor}1F`,
                                                        borderLeft: `3.5px solid ${accentColor}`,
                                                    }}
                                                    className={`group absolute z-10 rounded-xl px-2.5 py-1.5 text-left transition-all cursor-pointer overflow-hidden flex flex-col justify-between ${
                                                        isSelected
                                                            ? "text-white shadow-md ring-2 ring-offset-1 ring-coral/40"
                                                            : "text-ink hover:brightness-95"
                                                    }`}
                                                >
                                                    <div className="min-w-0">
                                                        <p
                                                            className={`text-[11px] font-bold leading-tight truncate ${
                                                                task.status ===
                                                                "completed"
                                                                    ? "line-through opacity-75"
                                                                    : ""
                                                            }`}
                                                        >
                                                            {task.title}
                                                        </p>

                                                        {!isCompact && (
                                                            <p
                                                                className={`text-[10px] font-medium mt-0.5 truncate ${
                                                                    isSelected
                                                                        ? "text-white/90"
                                                                        : "text-ink-muted"
                                                                }`}
                                                            >
                                                                {formatTimeRange(
                                                                    task.start_time,
                                                                    task.end_time,
                                                                )}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {height >= 68 &&
                                                        task.category && (
                                                            <span
                                                                className={`self-start text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md truncate max-w-full ${
                                                                    isSelected
                                                                        ? "bg-white/20 text-white"
                                                                        : "bg-canvas/80 text-ink-muted"
                                                                }`}
                                                            >
                                                                {
                                                                    task
                                                                        .category
                                                                        .name
                                                                }
                                                            </span>
                                                        )}
                                                </button>
                                            );
                                        },
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
