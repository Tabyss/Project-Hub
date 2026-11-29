import { useState, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import {
    Loader2,
    Save,
    LayoutGrid,
    BookOpen,
    Code2,
    CheckCircle2,
    ChevronRight,
} from "lucide-react";
import { useProjectForm } from "../../../../hooks/ui/useProjectForm";
import { DsButton } from "../../../DesignSystem/DesignSystemPage";
import MarkdownEditor from "./form/MarkdownEditor";
import BasicInfoSection from "./form/BasicInfoSection";
import MediaSection from "./form/MediaSection";

type FormTab = "essentials" | "story" | "docs";

const STORY_TEMPLATE = `## Overview
Briefly describe what this project is and why it matters.

## The Problem
What challenge or pain point were you solving?

## Solution & Approach
Key decisions, UX considerations, and how you built it.

## Impact & Results
Metrics, user feedback, or key learnings.`;

const DOCS_TEMPLATE = `## Architecture Overview
High-level system design and data flow.

## Tech Stack & Dependencies
- **Frontend:** 
- **Backend:** 
- **Database / Infra:** 

## Setup & Deployment
\`\`\`bash
# Installation steps
\`\`\``;

export default function ProjectFormPage() {
    const { slug } = useParams<{ slug: string }>();
    const [activeTab, setActiveTab] = useState<FormTab>("essentials");

    const {
        formData,
        isEditMode,
        isLoadingData,
        isPending,
        updateField,
        handleTitleChange,
        handleSubmit,
    } = useProjectForm(slug);

    // Hitung kelengkapan field wajib
    const essentialsComplete = useMemo(() => {
        return Boolean(
            formData.title?.trim() &&
                formData.slug?.trim() &&
                formData.tagline?.trim() &&
                formData.role?.trim() &&
                (formData.category?.length || 0) > 0,
        );
    }, [formData]);

    // Shortcut Ctrl+S / Cmd+S untuk simpan cepat
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                if (!isPending) {
                    const form = document.getElementById(
                        "project-editor-form",
                    ) as HTMLFormElement | null;
                    form?.requestSubmit();
                }
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isPending]);

    if (isEditMode && isLoadingData) {
        return (
            <div className="flex flex-col items-center justify-center py-24 gap-3 text-ink-muted">
                <Loader2 className="animate-spin text-coral w-9 h-9" />
                <span className="text-sm font-medium">Loading project workspace...</span>
            </div>
        );
    }

    const tabs: {
        id: FormTab;
        label: string;
        subtitle: string;
        icon: typeof LayoutGrid;
        isDone: boolean;
    }[] = [
        {
            id: "essentials",
            label: "1. Essentials & Media",
            subtitle: "Identity, tags & visuals",
            icon: LayoutGrid,
            isDone: essentialsComplete,
        },
        {
            id: "story",
            label: "2. Portfolio Story",
            subtitle: "Case study & impact",
            icon: BookOpen,
            isDone: Boolean(formData.portfolio_content?.trim()),
        },
        {
            id: "docs",
            label: "3. Technical Docs",
            subtitle: "Architecture & setup",
            icon: Code2,
            isDone: Boolean(formData.documentation_content?.trim()),
        },
    ];

    return (
        <form
            id="project-editor-form"
            onSubmit={handleSubmit}
            className="space-y-6 pb-16"
        >
            {/* Sticky Action Header */}
            <div className="sticky top-0 z-20 bg-canvas/90 backdrop-blur-md -mx-4 px-4 py-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h1 className="text-2xl font-bold tracking-tight text-ink">
                            {isEditMode ? "Edit Project" : "New Project"}
                        </h1>
                        {formData.title && (
                            <span className="hidden md:inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface border border-line text-ink-muted truncate max-w-[220px]">
                                {formData.title}
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-ink-muted mt-0.5">
                        Press <kbd className="px-1.5 py-0.5 bg-surface border border-line rounded text-[10px] font-mono">Ctrl + S</kbd> anytime to save
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <Link to={isEditMode ? `/project/${slug}` : "/"}>
                        <DsButton variant="secondary" type="button">
                            Cancel
                        </DsButton>
                    </Link>
                    <DsButton
                        type="submit"
                        variant="coral"
                        disabled={isPending}
                    >
                        {isPending ? (
                            <Loader2 className="animate-spin" size={16} />
                        ) : (
                            <>
                                <Save size={15} />{" "}
                                {isEditMode ? "Save Changes" : "Publish"}
                            </>
                        )}
                    </DsButton>
                </div>
            </div>

            {/* Step / Tab Switcher */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center justify-between p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                                isActive
                                    ? "bg-surface border-coral ring-2 ring-coral/15 shadow-xs"
                                    : "bg-surface/60 border-line hover:bg-surface hover:border-ink-muted/30"
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    className={`p-2.5 rounded-xl ${
                                        isActive
                                            ? "bg-coral text-white"
                                            : "bg-canvas text-ink-muted"
                                    }`}
                                >
                                    <Icon size={18} />
                                </div>
                                <div>
                                    <div className="text-sm font-bold text-ink">
                                        {tab.label}
                                    </div>
                                    <div className="text-xs text-ink-muted">
                                        {tab.subtitle}
                                    </div>
                                </div>
                            </div>
                            {tab.isDone && (
                                <CheckCircle2
                                    size={18}
                                    className="text-emerald-500 shrink-0"
                                />
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Tab 1: Essentials & Media */}
            {activeTab === "essentials" && (
                <div className="space-y-6 animate-fadeIn">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                        <BasicInfoSection
                            formData={formData}
                            updateField={updateField}
                            onTitleChange={handleTitleChange}
                        />
                        <MediaSection
                            formData={formData}
                            updateField={updateField}
                        />
                    </div>

                    <div className="flex justify-end">
                        <DsButton
                            type="button"
                            variant="secondary"
                            onClick={() => setActiveTab("story")}
                        >
                            Next: Portfolio Story <ChevronRight size={16} />
                        </DsButton>
                    </div>
                </div>
            )}

            {/* Tab 2: Portfolio Story */}
            {activeTab === "story" && (
                <section className="bg-surface p-6 rounded-[24px] border border-line space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
                        <div>
                            <h2 className="text-base font-bold text-ink">
                                Portfolio Case Study
                            </h2>
                            <p className="text-xs text-ink-muted">
                                Focus on storytelling, UX decisions, and business/user impact.
                            </p>
                        </div>
                        {!formData.portfolio_content?.trim() && (
                            <button
                                type="button"
                                onClick={() =>
                                    updateField(
                                        "portfolio_content",
                                        STORY_TEMPLATE,
                                    )
                                }
                                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-coral/10 text-coral hover:bg-coral/20 transition-colors cursor-pointer"
                            >
                                + Insert Story Structure
                            </button>
                        )}
                    </div>

                    <MarkdownEditor
                        label="Story Content"
                        value={formData.portfolio_content || ""}
                        onChange={(val) =>
                            updateField("portfolio_content", val)
                        }
                        placeholder="Write the problem, solution, methodology, and impact..."
                        rows={16}
                    />

                    <div className="flex justify-between pt-2">
                        <DsButton
                            type="button"
                            variant="secondary"
                            onClick={() => setActiveTab("essentials")}
                        >
                            Back to Essentials
                        </DsButton>
                        <DsButton
                            type="button"
                            variant="secondary"
                            onClick={() => setActiveTab("docs")}
                        >
                            Next: Technical Docs <ChevronRight size={16} />
                        </DsButton>
                    </div>
                </section>
            )}

            {/* Tab 3: Technical Documentation */}
            {activeTab === "docs" && (
                <section className="bg-surface p-6 rounded-[24px] border border-line space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
                        <div>
                            <h2 className="text-base font-bold text-ink">
                                Technical Documentation
                            </h2>
                            <p className="text-xs text-ink-muted">
                                System architecture, API notes, environment variables, and setup guide.
                            </p>
                        </div>
                        {!formData.documentation_content?.trim() && (
                            <button
                                type="button"
                                onClick={() =>
                                    updateField(
                                        "documentation_content",
                                        DOCS_TEMPLATE,
                                    )
                                }
                                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-coral/10 text-coral hover:bg-coral/20 transition-colors cursor-pointer"
                            >
                                + Insert Docs Template
                            </button>
                        )}
                    </div>

                    <MarkdownEditor
                        label="Documentation Content"
                        value={formData.documentation_content || ""}
                        onChange={(val) =>
                            updateField("documentation_content", val)
                        }
                        placeholder="Write architecture overviews, API specs, deployment notes..."
                        rows={16}
                    />

                    <div className="flex justify-start pt-2">
                        <DsButton
                            type="button"
                            variant="secondary"
                            onClick={() => setActiveTab("story")}
                        >
                            Back to Portfolio Story
                        </DsButton>
                    </div>
                </section>
            )}
        </form>
    );
}