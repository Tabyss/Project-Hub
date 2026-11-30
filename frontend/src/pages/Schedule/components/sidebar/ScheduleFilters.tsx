import { Plus, Pencil } from "lucide-react";
import type { ScheduleCategory, TaskStatus } from "../../../../types/schedule.types";

interface ScheduleFiltersProps {
  categories: ScheduleCategory[];
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  onOpenCategoryModal: (category?: ScheduleCategory) => void;
}

const PROGRESS_OPTIONS: { label: string; value: "" | TaskStatus }[] = [
  { label: "All", value: "" },
  { label: "Todo", value: "todo" },
  { label: "In Progress", value: "in_progress" },
  { label: "Completed", value: "completed" },
];

export default function ScheduleFilters({
  categories,
  selectedCategory,
  onSelectCategory,
  selectedStatus,
  onSelectStatus,
  onOpenCategoryModal,
}: ScheduleFiltersProps) {
  return (
    <div className="space-y-5 px-1">
      {/* Category Section */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-ink">Category</span>
          <button
            type="button"
            onClick={() => onOpenCategoryModal()}
            className="p-1 rounded-md text-ink-muted hover:text-coral hover:bg-surface transition-colors cursor-pointer"
            title="Tambah Category"
          >
            <Plus size={13} />
          </button>
        </div>

        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onSelectCategory("")}
            className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
              selectedCategory === ""
                ? "bg-surface text-coral font-bold border border-line"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            All Categories
          </button>

          {categories.map((cat) => (
            <div
              key={cat.id}
              className={`group flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition-colors ${
                selectedCategory === cat.id
                  ? "bg-surface text-coral font-bold border border-line"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="flex items-center gap-2 flex-1 text-left truncate cursor-pointer"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="truncate">{cat.name}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenCategoryModal(cat)}
                className="opacity-0 group-hover:opacity-100 p-0.5 text-ink-muted hover:text-ink transition-opacity cursor-pointer"
                title="Edit Category"
              >
                <Pencil size={11} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Progress Section */}
      <div>
        <span className="block text-[11px] font-bold text-ink mb-2">
          Progress
        </span>
        <div className="space-y-1">
          {PROGRESS_OPTIONS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onSelectStatus(item.value)}
              className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                selectedStatus === item.value
                  ? "bg-surface text-coral font-bold border border-line"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}