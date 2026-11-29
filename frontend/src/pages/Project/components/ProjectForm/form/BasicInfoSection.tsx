import { useState, type KeyboardEvent } from "react";
import { Star, X, Globe, Lock } from "lucide-react";
import type { Project, Visibility, Status } from "../../../../../types";

interface BasicInfoSectionProps {
    formData: Partial<Project>;
    updateField: <K extends keyof Project>(field: K, value: Project[K]) => void;
    onTitleChange: (title: string) => void;
}

const INPUT_CLASS =
    "w-full px-4 py-2.5 bg-canvas border border-line rounded-xl text-sm text-ink outline-none focus:ring-2 focus:ring-coral/30 focus:border-coral transition-all";

const STATUS_OPTIONS: { value: Status; label: string; dot: string }[] = [
    { value: "Active", label: "Active", dot: "bg-emerald-500" },
    { value: "Maintained", label: "Maintained", dot: "bg-blue-500" },
    { value: "In Development", label: "In Development", dot: "bg-amber-500" },
    { value: "Idea", label: "Idea / Concept", dot: "bg-purple-500" },
    { value: "Paused", label: "Paused", dot: "bg-orange-400" },
    { value: "Archived", label: "Archived", dot: "bg-gray-400" },
];

export default function BasicInfoSection({
    formData,
    updateField,
    onTitleChange,
}: BasicInfoSectionProps) {
    const [categoryInput, setCategoryInput] = useState("");
    const [toolInput, setToolInput] = useState("");

    const categories = formData.category || [];
    const tools = formData.tools || [];

    const addTag = (
        field: "category" | "tools",
        raw: string,
        reset: () => void,
        limit?: number,
    ) => {
        const cleaned = raw.replace(/,/g, "").trim();
        if (!cleaned) return;
        const current = formData[field] || [];
        if (limit && current.length >= limit) return;
        if (!current.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
            updateField(field, [...current, cleaned]);
        }
        reset();
    };

    const removeTag = (field: "category" | "tools", index: number) => {
        const current = formData[field] || [];
        updateField(
            field,
            current.filter((_, idx) => idx !== index),
        );
    };

    const handleTagKeyDown = (
        e: KeyboardEvent<HTMLInputElement>,
        field: "category" | "tools",
        value: string,
        reset: () => void,
        limit?: number,
    ) => {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            addTag(field, value, reset, limit);
        } else if (e.key === "Backspace" && !value) {
            const current = formData[field] || [];
            if (current.length > 0) {
                removeTag(field, current.length - 1);
            }
        }
    };

    const taglineLength = (formData.tagline || "").length;

    return (
        <section className="lg:col-span-2 bg-surface p-6 rounded-[24px] border border-line">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-line">
                <h2 className="text-base font-bold text-ink">
                    Project Identity
                </h2>
                <button
                    type="button"
                    onClick={() =>
                        updateField("is_favorite", !formData.is_favorite)
                    }
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                        formData.is_favorite
                            ? "bg-amber-400/20 text-amber-600 border border-amber-400/40 shadow-2xs"
                            : "bg-canvas text-ink-muted border border-line hover:text-ink"
                    }`}
                >
                    <Star
                        size={14}
                        className={
                            formData.is_favorite
                                ? "fill-amber-500 text-amber-500"
                                : ""
                        }
                    />
                    {formData.is_favorite
                        ? "Featured Project"
                        : "Mark as Favorite"}
                </button>
            </div>

            <div className="space-y-5">
                {/* Title & Slug */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-ink mb-1.5">
                            Project Name <span className="text-coral">*</span>
                        </label>
                        <input
                            type="text"
                            required
                            value={formData.title || ""}
                            onChange={(e) => onTitleChange(e.target.value)}
                            className={INPUT_CLASS}
                            placeholder="e.g. ThabReader"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-ink mb-1.5">
                            Slug URL <span className="text-coral">*</span>
                        </label>
                        <div className="flex items-center bg-canvas border border-line rounded-xl px-3 focus-within:ring-2 focus-within:ring-coral/30 focus-within:border-coral transition-all">
                            <span className="text-xs text-ink-muted font-mono select-none">
                                /project/
                            </span>
                            <input
                                type="text"
                                required
                                value={formData.slug || ""}
                                onChange={(e) =>
                                    updateField("slug", e.target.value)
                                }
                                className="w-full py-2.5 pl-1 bg-transparent text-xs font-mono text-ink outline-none"
                            />
                        </div>
                    </div>
                </div>

                {/* Tagline with character counter */}
                <div>
                    <div className="flex justify-between items-center mb-1.5">
                        <label className="text-xs font-semibold text-ink">
                            Short Tagline <span className="text-coral">*</span>
                        </label>
                        <span
                            className={`text-[11px] font-mono ${
                                taglineLength > 120
                                    ? "text-amber-500"
                                    : "text-ink-muted"
                            }`}
                        >
                            {taglineLength}/140
                        </span>
                    </div>
                    <input
                        type="text"
                        required
                        maxLength={140}
                        value={formData.tagline || ""}
                        onChange={(e) => updateField("tagline", e.target.value)}
                        className={INPUT_CLASS}
                        placeholder="One-liner elevator pitch for project cards..."
                    />
                </div>

                {/* Role */}
                <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                        Your Role <span className="text-coral">*</span>
                    </label>
                    <input
                        type="text"
                        required
                        value={formData.role || ""}
                        onChange={(e) => updateField("role", e.target.value)}
                        className={INPUT_CLASS}
                        placeholder="e.g. Lead Frontend Engineer & UI Designer"
                    />
                </div>

                {/* Visibility Segmented Control & Status */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-ink mb-1.5">
                            Visibility
                        </label>
                        <div className="grid grid-cols-2 gap-2 p-1 bg-canvas border border-line rounded-xl">
                            {(
                                [
                                    {
                                        val: "Public",
                                        label: "Public",
                                        icon: Globe,
                                    },
                                    {
                                        val: "Private",
                                        label: "Private",
                                        icon: Lock,
                                    },
                                ] as const
                            ).map((item) => {
                                const Icon = item.icon;
                                const active =
                                    (formData.visibility || "Public") ===
                                    item.val;
                                return (
                                    <button
                                        key={item.val}
                                        type="button"
                                        onClick={() =>
                                            updateField(
                                                "visibility",
                                                item.val as Visibility,
                                            )
                                        }
                                        className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                            active
                                                ? "bg-surface text-ink shadow-2xs border border-line"
                                                : "text-ink-muted hover:text-ink"
                                        }`}
                                    >
                                        <Icon size={13} />
                                        {item.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-ink mb-1.5">
                            Project Status
                        </label>
                        <select
                            value={formData.status || "Active"}
                            onChange={(e) =>
                                updateField("status", e.target.value as Status)
                            }
                            className={INPUT_CLASS}
                        >
                            {STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Interactive Categories Chip Input */}
                <div>
                    <div className="flex justify-between items-center mb-1.5">
                        <label className="text-xs font-semibold text-ink">
                            Categories <span className="text-coral">*</span>
                        </label>
                        <span className="text-[11px] text-ink-muted">
                            {categories.length}/3 selected (press Enter)
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 bg-canvas border border-line rounded-xl focus-within:ring-2 focus-within:ring-coral/30 focus-within:border-coral transition-all min-h-[44px]">
                        {categories.map((cat, idx) => (
                            <span
                                key={cat}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-coral/15 text-coral"
                            >
                                {cat}
                                <button
                                    type="button"
                                    onClick={() => removeTag("category", idx)}
                                    className="hover:text-ink cursor-pointer"
                                >
                                    <X size={12} />
                                </button>
                            </span>
                        ))}
                        {categories.length < 3 && (
                            <input
                                type="text"
                                value={categoryInput}
                                onChange={(e) =>
                                    setCategoryInput(e.target.value)
                                }
                                onKeyDown={(e) =>
                                    handleTagKeyDown(
                                        e,
                                        "category",
                                        categoryInput,
                                        () => setCategoryInput(""),
                                        3,
                                    )
                                }
                                onBlur={() =>
                                    addTag(
                                        "category",
                                        categoryInput,
                                        () => setCategoryInput(""),
                                        3,
                                    )
                                }
                                className="flex-1 min-w-[120px] bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
                                placeholder={
                                    categories.length === 0
                                        ? "Type & press Enter (e.g. Web App)..."
                                        : "Add category..."
                                }
                            />
                        )}
                    </div>
                </div>

                {/* Interactive Tools Chip Input */}
                <div>
                    <div className="flex justify-between items-center mb-1.5">
                        <label className="text-xs font-semibold text-ink">
                            Tech Stack & Tools
                        </label>
                        <span className="text-[11px] text-ink-muted">
                            {tools.length} items
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 bg-canvas border border-line rounded-xl focus-within:ring-2 focus-within:ring-coral/30 focus-within:border-coral transition-all min-h-[44px]">
                        {tools.map((tool, idx) => (
                            <span
                                key={tool}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-surface border border-line text-ink"
                            >
                                {tool}
                                <button
                                    type="button"
                                    onClick={() => removeTag("tools", idx)}
                                    className="text-ink-muted hover:text-coral cursor-pointer"
                                >
                                    <X size={12} />
                                </button>
                            </span>
                        ))}
                        <input
                            type="text"
                            value={toolInput}
                            onChange={(e) => setToolInput(e.target.value)}
                            onKeyDown={(e) =>
                                handleTagKeyDown(e, "tools", toolInput, () =>
                                    setToolInput(""),
                                )
                            }
                            onBlur={() =>
                                addTag("tools", toolInput, () =>
                                    setToolInput(""),
                                )
                            }
                            className="flex-1 min-w-[140px] bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
                            placeholder="React, TypeScript, FastAPI..."
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}