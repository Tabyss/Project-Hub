import React, { useMemo } from "react";
import ReactMarkdown from "react-markdown";

export const slugify = (text: string) =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

const getNodeText = (node: React.ReactNode): string => {
    if (typeof node === "string" || typeof node === "number")
        return String(node);
    if (Array.isArray(node)) return node.map(getNodeText).join("");
    if (
        React.isValidElement<{ children?: React.ReactNode }>(node) &&
        node.props.children
    ) {
        return getNodeText(node.props.children);
    }
    return "";
};

export const createMarkdownComponents = () => {
    const slugCounts = new Map<string, number>();

    const getUniqueSlug = (text: string) => {
        const base = slugify(text) || "section";
        const count = slugCounts.get(base) ?? 0;
        slugCounts.set(base, count + 1);
        return count === 0 ? base : `${base}-${count}`;
    };

    const createHeading = (Tag: "h1" | "h2" | "h3", className: string) => {
        return ({ children }: { children?: React.ReactNode }) => {
            const id = getUniqueSlug(getNodeText(children));
            return (
                <Tag id={id} className={`${className} scroll-mt-28`}>
                    {children}
                </Tag>
            );
        };
    };

    return {
        h1: createHeading("h1", "text-xl font-bold text-ink mt-5 mb-2"),
        h2: createHeading(
            "h2",
            "text-lg font-bold text-ink mt-5 mb-2 pb-1 border-b border-line",
        ),
        h3: createHeading("h3", "text-base font-bold text-ink mt-4 mb-1.5"),
        p: ({ children }: { children?: React.ReactNode }) => (
            <p className="my-1.5 leading-relaxed">{children}</p>
        ),
        strong: ({ children }: { children?: React.ReactNode }) => (
            <strong className="font-bold text-ink">{children}</strong>
        ),
        em: ({ children }: { children?: React.ReactNode }) => (
            <em className="italic">{children}</em>
        ),
        ul: ({ children }: { children?: React.ReactNode }) => (
            <ul className="list-disc pl-5 my-2 space-y-1">{children}</ul>
        ),
        ol: ({ children }: { children?: React.ReactNode }) => (
            <ol className="list-decimal pl-5 my-2 space-y-1">{children}</ol>
        ),
        li: ({ children }: { children?: React.ReactNode }) => (
            <li>{children}</li>
        ),
        blockquote: ({ children }: { children?: React.ReactNode }) => (
            <blockquote className="border-l-3 border-coral pl-3.5 py-0.5 my-2.5 text-ink-muted italic">
                {children}
            </blockquote>
        ),
        // Fenced code block (``` ... ```)
        pre: ({ children }: { children?: React.ReactNode }) => (
            <pre className="bg-surface border border-line rounded-xl p-3.5 my-3 overflow-x-auto text-xs font-mono text-ink">
                {children}
            </pre>
        ),
        // Inline code (`...`) vs code di dalam <pre>
        code: ({
            className,
            children,
        }: {
            className?: string;
            children?: React.ReactNode;
        }) => {
            const isBlock = Boolean(className?.includes("language-"));
            if (isBlock) {
                return <code>{children}</code>;
            }
            return (
                <code className="px-1.5 py-0.5 bg-surface border border-line rounded text-xs font-mono text-coral">
                    {children}
                </code>
            );
        },
        a: ({
            href,
            children,
        }: {
            href?: string;
            children?: React.ReactNode;
        }) => (
            <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-coral underline hover:opacity-80"
            >
                {children}
            </a>
        ),
        hr: () => <hr className="my-4 border-line" />,
    };
};

function normalizeMarkdown(raw: string): string {
    if (!raw) return "";
    let text = raw.trim();

    // Hapus tanda kutip luar jika string tersimpan dalam format JSON stringified
    if (
        (text.startsWith('"') && text.endsWith('"')) ||
        (text.startsWith("'") && text.endsWith("'"))
    ) {
        try {
            text = JSON.parse(text);
        } catch {
            text = text.slice(1, -1);
        }
    }

    // Ubah literal "\n" dan "\"" menjadi karakter baris baru dan kutip asli
    return text.replace(/\\n/g, "\n").replace(/\\"/g, '"');
}

export default function MarkdownRenderer({ content }: { content: string }) {
    const normalizedContent = useMemo(
        () => normalizeMarkdown(content),
        [content],
    );
    const components = useMemo(
        () => createMarkdownComponents(),
        [normalizedContent],
    );

    return (
        <div className="text-sm text-ink">
            <ReactMarkdown components={components}>
                {normalizedContent}
            </ReactMarkdown>
        </div>
    );
}