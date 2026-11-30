import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface MiniCalendarProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}

const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export default function MiniCalendar({
  selectedDate,
  onSelectDate,
}: MiniCalendarProps) {
  const [viewDate, setViewDate] = useState(
    new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const isSameDay = (day: number) =>
    selectedDate.getDate() === day &&
    selectedDate.getMonth() === month &&
    selectedDate.getFullYear() === year;

  return (
    <div className="bg-surface border border-line rounded-[24px] p-4">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => setViewDate(new Date(year, month - 1, 1))}
          className="p-1.5 rounded-lg border border-line hover:bg-canvas text-ink-muted hover:text-ink cursor-pointer"
        >
          <ChevronLeft size={14} />
        </button>
        <span className="text-xs font-bold text-ink">
          {viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </span>
        <button
          type="button"
          onClick={() => setViewDate(new Date(year, month + 1, 1))}
          className="p-1.5 rounded-lg border border-line hover:bg-canvas text-ink-muted hover:text-ink cursor-pointer"
        >
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
        {DAYS.map((d) => (
          <span key={d} className="text-[9px] font-bold text-ink-muted">
            {d}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {cells.map((day, idx) =>
          day === null ? (
            <span key={idx} className="h-7" />
          ) : (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectDate(new Date(year, month, day))}
              className={`h-7 w-7 mx-auto rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                isSameDay(day)
                  ? "bg-ink text-canvas font-bold"
                  : "text-ink hover:bg-canvas"
              }`}
            >
              {day}
            </button>
          )
        )}
      </div>
    </div>
  );
}