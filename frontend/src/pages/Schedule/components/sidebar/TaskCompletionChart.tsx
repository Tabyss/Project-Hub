import type { TaskStats } from "../../../../types/schedule.types";

export default function TaskCompletionChart({ stats }: { stats?: TaskStats }) {
    const total = stats?.total || 0;
    const todo = stats?.todo || 0;
    const inProgress = stats?.in_progress || 0;
    const completed = stats?.completed || 0;

    const pct = (val: number) => (total > 0 ? `${(val / total) * 100}%` : "0%");

    return (
        <div className="bg-surface border border-line rounded-[24px] p-4 space-y-3">
            <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-ink">
                    Task Overview
                </span>
                <span className="text-[11px] text-ink-muted">All tasks</span>
            </div>

            <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-ink">
                    {completed}
                </span>
                <span className="text-xs text-ink-muted">
                    / {total} completed
                </span>
            </div>

            {/* Segmented Horizontal Progress Bar */}
            <div className="h-2.5 w-full bg-canvas rounded-full overflow-hidden flex gap-0.5 p-0.5 border border-line">
                {completed > 0 && (
                    <div
                        style={{ width: pct(completed) }}
                        className="h-full bg-emerald-500 rounded-full transition-all"
                    />
                )}
                {inProgress > 0 && (
                    <div
                        style={{ width: pct(inProgress) }}
                        className="h-full bg-coral rounded-full transition-all"
                    />
                )}
                {todo > 0 && (
                    <div
                        style={{ width: pct(todo) }}
                        className="h-full bg-amber-400 rounded-full transition-all"
                    />
                )}
            </div>

            <div className="space-y-1.5 pt-1 text-xs">
                <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-ink-muted">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        Completed
                    </span>
                    <span className="font-bold text-ink">{completed}</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-ink-muted">
                        <span className="w-2 h-2 rounded-full bg-coral" />
                        In Progress
                    </span>
                    <span className="font-bold text-ink">{inProgress}</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-ink-muted">
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        Todo
                    </span>
                    <span className="font-bold text-ink">{todo}</span>
                </div>
            </div>
        </div>
    );
}
