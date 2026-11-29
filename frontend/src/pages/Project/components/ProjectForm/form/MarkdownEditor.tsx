import { useRef, useState } from "react";
import {
    Heading1,
    Heading2,
    Heading3,
    Bold,
    Italic,
    List,
    ListOrdered,
    Code,
    Quote,
    Minus,
    Eye,
    PenLine,
    type LucideIcon,
} from "lucide-react";

interface MarkdownEditorProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    rows?: number;
}

type ToolbarItem =
    | { type: "divider" }
    | {
          type: "action";
          icon: LucideIcon;
          title: string;
          before: string;
          after?: string;
      };

const TOOLBAR_ITEMS: ToolbarItem[] = [
    { type: "action", icon: Heading1, title: "Heading 1 (#)", before: "# " },
    { type: "action", icon: Heading2, title: "Heading 2 (##)", before: "## " },
    {
        type: "action",
        icon: Heading3,
        title: "Heading 3 (###)",
        before: "### ",
    },
    { type: "divider" },
    {
        type: "action",
        icon: Bold,
        title: "Bold (**text**)",
        before: "**",
        after: "**",
    },
    {
        type: "action",
        icon: Italic,
        title: "Italic (*text*)",
        before: "*",
        after: "*",
    },
    { type: "divider" },
    { type: "action", icon: List, title: "Bullet List (- )", before: "- " },
    {
        type: "action",
        icon: ListOrdered,
        title: "Numbered List (1. )",
        before: "1. ",
    },
    { type: "divider" },
    { type: "action", icon: Quote, title: "Quote (> )", before: "> " },
    {
        type: "action",
        icon: Code,
        title: "Code Block",
        before: "```\n",
        after: "\n```",
    },
    {
        type: "action",
        icon: Minus,
        title: "Horizontal Rule (---)",
        before: "\n---\n",
    },
];

function parseSimpleMarkdown(md: string): string {
    const escapeHtml = (str: string) =>
        str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

    // 1. Amankan fenced code blocks dulu
    const codeBlocks: string[] = [];
    let html = md.replace(/```(\w*)\n([\s\S]*?)```/g, (_, _lang, code) => {
        const placeholder = `__CODE_BLOCK_${codeBlocks.length}__`;
        codeBlocks.push(
            `<pre class="bg-surface border border-line rounded-xl p-3.5 my-3 overflow-x-auto text-xs font-mono text-ink"><code>${escapeHtml(code.trimEnd())}</code></pre>`,
        );
        return placeholder;
    });

    html = escapeHtml(html);

    // 2. Block-level elements per baris
    const lines = html.split("\n");
    const processed: string[] = [];
    let inUl = false;
    let inOl = false;

    const closeLists = () => {
        if (inUl) {
            processed.push("</ul>");
            inUl = false;
        }
        if (inOl) {
            processed.push("</ol>");
            inOl = false;
        }
    };

    for (const line of lines) {
        const trimmed = line.trim();

        if (/^__CODE_BLOCK_\d+__$/.test(trimmed)) {
            closeLists();
            processed.push(trimmed);
        } else if (/^---+$/.test(trimmed)) {
            closeLists();
            processed.push('<hr class="my-4 border-line" />');
        } else if (trimmed.startsWith("### ")) {
            closeLists();
            processed.push(
                `<h3 class="text-base font-bold text-ink mt-4 mb-1.5">${trimmed.slice(4)}</h3>`,
            );
        } else if (trimmed.startsWith("## ")) {
            closeLists();
            processed.push(
                `<h2 class="text-lg font-bold text-ink mt-5 mb-2 pb-1 border-b border-line">${trimmed.slice(3)}</h2>`,
            );
        } else if (trimmed.startsWith("# ")) {
            closeLists();
            processed.push(
                `<h1 class="text-xl font-bold text-ink mt-5 mb-2">${trimmed.slice(2)}</h1>`,
            );
        } else if (trimmed.startsWith("&gt; ")) {
            closeLists();
            processed.push(
                `<blockquote class="border-l-3 border-coral pl-3.5 py-0.5 my-2.5 text-ink-muted italic">${trimmed.slice(5)}</blockquote>`,
            );
        } else if (/^[-*]\s+/.test(trimmed)) {
            if (inOl) {
                processed.push("</ol>");
                inOl = false;
            }
            if (!inUl) {
                processed.push('<ul class="list-disc pl-5 my-2 space-y-1">');
                inUl = true;
            }
            processed.push(`<li>${trimmed.replace(/^[-*]\s+/, "")}</li>`);
        } else if (/^\d+\.\s+/.test(trimmed)) {
            if (inUl) {
                processed.push("</ul>");
                inUl = false;
            }
            if (!inOl) {
                processed.push('<ol class="list-decimal pl-5 my-2 space-y-1">');
                inOl = true;
            }
            processed.push(`<li>${trimmed.replace(/^\d+\.\s+/, "")}</li>`);
        } else if (trimmed === "") {
            closeLists();
            processed.push('<div class="h-2"></div>');
        } else {
            closeLists();
            processed.push(`<p class="my-1.5 leading-relaxed">${line}</p>`);
        }
    }
    closeLists();

    html = processed.join("\n");

    // 3. Inline formatting (inline code, bold, italic, links)
    html = html
        .replace(
            /`([^`]+)`/g,
            '<code class="px-1.5 py-0.5 bg-surface border border-line rounded text-xs font-mono text-coral">$1</code>',
        )
        .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-bold text-ink">$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em class="italic">$1</em>')
        .replace(
            /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
            '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-coral underline hover:opacity-80">$1</a>',
        );

    // 4. Kembalikan code blocks
    codeBlocks.forEach((block, i) => {
        html = html.replace(`__CODE_BLOCK_${i}__`, block);
    });

    return html;
}

export default function MarkdownEditor({
    label,
    value,
    onChange,
    placeholder,
    rows = 10,
}: MarkdownEditorProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [mode, setMode] = useState<"write" | "preview">("write");

    const wordCount = value?.trim() ? value.trim().split(/\s+/).length : 0;
    const readMinutes = Math.max(1, Math.ceil(wordCount / 200));

    const applyFormat = (before: string, after = "") => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const currentText = value || "";
        const selectedText = currentText.substring(start, end);

        const newText =
            currentText.substring(0, start) +
            before +
            selectedText +
            after +
            currentText.substring(end);

        onChange(newText);

        requestAnimationFrame(() => {
            textarea.focus();
            textarea.setSelectionRange(
                start + before.length,
                start + before.length + selectedText.length,
            );
        });
    };

    return (
        <div className="flex flex-col">
            <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-ink">
                    {label}
                </label>
                <span className="text-[11px] text-ink-muted">
                    {wordCount} words · ~{readMinutes} min read
                </span>
            </div>

            <div className="border border-line rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-coral/30 focus-within:border-coral transition-all bg-canvas">
                {/* Header Bar: Mode Switcher + Formatting Tools */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-surface/60 border-b border-line px-2.5 py-1.5">
                    <div className="flex items-center gap-1 bg-canvas p-0.5 rounded-lg border border-line">
                        <button
                            type="button"
                            onClick={() => setMode("write")}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                                mode === "write"
                                    ? "bg-surface text-ink shadow-2xs"
                                    : "text-ink-muted hover:text-ink"
                            }`}
                        >
                            <PenLine size={13} /> Write
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("preview")}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                                mode === "preview"
                                    ? "bg-surface text-ink shadow-2xs"
                                    : "text-ink-muted hover:text-ink"
                            }`}
                        >
                            <Eye size={13} /> Preview
                        </button>
                    </div>

                    {mode === "write" && (
                        <div className="flex flex-wrap items-center gap-0.5">
                            {TOOLBAR_ITEMS.map((item, idx) => {
                                if (item.type === "divider") {
                                    return (
                                        <div
                                            key={idx}
                                            className="w-px h-4 bg-line mx-1"
                                        />
                                    );
                                }
                                const Icon = item.icon;
                                return (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() =>
                                            applyFormat(item.before, item.after)
                                        }
                                        className="p-1.5 text-ink-muted hover:bg-surface hover:text-coral rounded-lg transition-colors cursor-pointer"
                                        title={item.title}
                                    >
                                        <Icon size={14} strokeWidth={2.5} />
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {mode === "write" ? (
                    <textarea
                        ref={textareaRef}
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        rows={rows}
                        placeholder={placeholder}
                        className="w-full px-4 py-3.5 outline-none resize-y bg-canvas text-ink text-sm leading-relaxed placeholder:text-ink-muted font-mono"
                    />
                ) : (
                    <div className="min-h-[260px] px-5 py-4 text-sm text-ink">
                        {value?.trim() ? (
                            <div
                                dangerouslySetInnerHTML={{
                                    __html: parseSimpleMarkdown(value),
                                }}
                            />
                        ) : (
                            <span className="text-ink-muted italic">
                                Nothing to preview yet...
                            </span>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}