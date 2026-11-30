import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import Modal from "../../../../components/common/Modal";
import { DsButton } from "../../../DesignSystem/DesignSystemPage";
import { useCreateCategory, useUpdateCategory } from "../../../../hooks/queries/useSchedule";
import type { ScheduleCategory } from "../../../../types/schedule.types";


interface CategoryFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialData?: ScheduleCategory | null;
}

const COLOR_PRESETS = ["#6366F1", "#10B981", "#F59E0B", "#E13B5A", "#0EA5E9"];

export default function CategoryFormModal({
    isOpen,
    onClose,
    initialData,
}: CategoryFormModalProps) {
    const [name, setName] = useState("");
    const [color, setColor] = useState("#6366F1");

    const createCategory = useCreateCategory();
    const updateCategory = useUpdateCategory();
    const isPending = createCategory.isPending || updateCategory.isPending;

    useEffect(() => {
        setName(initialData?.name || "");
        setColor(initialData?.color || "#6366F1");
    }, [initialData, isOpen]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedName = name.trim();
        if (!trimmedName) return;

        if (initialData?.id) {
            updateCategory.mutate(
                {
                    id: initialData.id,
                    payload: { name: trimmedName, color },
                },
                { onSuccess: onClose },
            );
        } else {
            createCategory.mutate(
                { name: trimmedName, color },
                { onSuccess: onClose },
            );
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={initialData ? "Edit Category" : "New Category"}
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                        Category Name
                    </label>
                    <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-4 py-2.5 bg-canvas border border-line rounded-xl text-sm text-ink outline-none focus:border-coral"
                        placeholder="e.g., Design System, Backend..."
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                        Timeline Block Color
                    </label>
                    <div className="flex items-center gap-2.5">
                        {COLOR_PRESETS.map((hex) => (
                            <button
                                key={hex}
                                type="button"
                                onClick={() => setColor(hex)}
                                style={{ backgroundColor: hex }}
                                className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                                    color === hex
                                        ? "scale-110 ring-2 ring-offset-2 ring-ink"
                                        : ""
                                }`}
                            />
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
                        ) : (
                            "Save Category"
                        )}
                    </DsButton>
                </div>
            </form>
        </Modal>
    );
}