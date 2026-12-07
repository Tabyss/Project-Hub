import React, { useRef, useEffect, useState, useCallback } from "react";
import {
    Loader2,
    Image as ImageIcon,
    Save,
    Check,
    Mic,
    Square,
    Copy,
} from "lucide-react";

interface NotebookEditorProps {
    initialTitle?: string;
    initialContent?: string;
    onSave: (title: string, content: string) => Promise<void>;
    placeholder?: string;
    draftKey?: string;
}

type SpeechLang = "id-ID" | "en-US";

// Perintah suara -> simbol.
// close   : menempel ke kata sebelumnya, spasi setelahnya  (koma, titik, dst)
// open    : spasi sebelumnya, menempel ke kata berikutnya  (buka kurung, dst)
// newline : baris baru
type VoiceKind = "close" | "open" | "newline";
interface VoiceCommand {
    phrases: string[];
    symbol: string;
    kind: VoiceKind;
}

const VOICE_COMMANDS: Record<SpeechLang, VoiceCommand[]> = {
    "id-ID": [
        // Chrome sering menulis "dua" sebagai angka "2"
        { phrases: ["titik dua", "titik 2", ".2"], symbol: ":", kind: "close" },
        { phrases: ["titik koma"], symbol: ";", kind: "close" },
        { phrases: ["koma"], symbol: ",", kind: "close" },
        { phrases: ["titik"], symbol: ".", kind: "close" },
        { phrases: ["tanda tanya"], symbol: "?", kind: "close" },
        { phrases: ["tanda seru"], symbol: "!", kind: "close" },
        { phrases: ["tutup kurung"], symbol: ")", kind: "close" },
        { phrases: ["buka kurung"], symbol: "(", kind: "open" },
        { phrases: ["buka kutip"], symbol: '"', kind: "open" },
        { phrases: ["tutup kutip"], symbol: '"', kind: "close" },
        { phrases: ["tanda hubung", "strip"], symbol: "-", kind: "close" },
        { phrases: ["garis miring"], symbol: "/", kind: "close" },
        { phrases: ["paragraf baru"], symbol: "\n\n", kind: "newline" },
        { phrases: ["baris baru", "enter"], symbol: "\n", kind: "newline" },
    ],
    "en-US": [
        { phrases: ["colon"], symbol: ":", kind: "close" },
        { phrases: ["semicolon", "semi colon"], symbol: ";", kind: "close" },
        { phrases: ["comma"], symbol: ",", kind: "close" },
        { phrases: ["period", "full stop"], symbol: ".", kind: "close" },
        { phrases: ["question mark"], symbol: "?", kind: "close" },
        {
            phrases: ["exclamation mark", "exclamation point"],
            symbol: "!",
            kind: "close",
        },
        {
            phrases: ["close parenthesis", "close bracket"],
            symbol: ")",
            kind: "close",
        },
        {
            phrases: ["open parenthesis", "open bracket"],
            symbol: "(",
            kind: "open",
        },
        { phrases: ["open quote"], symbol: '"', kind: "open" },
        { phrases: ["close quote"], symbol: '"', kind: "close" },
        { phrases: ["hyphen", "dash"], symbol: "-", kind: "close" },
        { phrases: ["slash"], symbol: "/", kind: "close" },
        { phrases: ["new paragraph"], symbol: "\n\n", kind: "newline" },
        { phrases: ["new line", "newline"], symbol: "\n", kind: "newline" },
    ],
};

const applyVoiceCommands = (text: string, lang: SpeechLang): string => {
    // Frasa terpanjang diproses dulu ("titik dua" sebelum "titik")
    const entries = VOICE_COMMANDS[lang]
        .flatMap((c) => c.phrases.map((p) => ({ phrase: p, cmd: c })))
        .sort((a, b) => b.phrase.length - a.phrase.length);

    let out = text;
    for (const { phrase, cmd } of entries) {
        // Spasi di frasa dibuat fleksibel agar "titik2" / "titik  2" tetap cocok
        const escaped = phrase
            .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
            .replace(/ /g, "\\s*");
        const re = new RegExp(`\\s*\\b${escaped}\\b\\s*`, "gi");
        const replacement =
            cmd.kind === "close"
                ? `${cmd.symbol} `
                : cmd.kind === "open"
                  ? ` ${cmd.symbol}`
                  : cmd.symbol;
        out = out.replace(re, replacement);
    }
    return out;
};

export default function NotebookEditor({
    initialTitle = "",
    initialContent = "",
    onSave,
    placeholder = "Write a note... (Use __underline__, **bold**, *italic*, # Header, - list)",
    draftKey = "notebook_draft_new",
}: NotebookEditorProps) {
    const [title, setTitle] = useState(initialTitle);
    const editorRef = useRef<HTMLDivElement>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isDraftSaved, setIsDraftSaved] = useState(false);

    // --- Speech to Text state ---
    const [isListening, setIsListening] = useState(false);
    const [speechLang, setSpeechLang] = useState<SpeechLang>("id-ID");
    const [interimText, setInterimText] = useState("");
    const [speechError, setSpeechError] = useState("");
    const [isCopied, setIsCopied] = useState(false);
    const [voiceCommands, setVoiceCommands] = useState(true);
    const voiceCommandsRef = useRef(true);
    voiceCommandsRef.current = voiceCommands;
    const recognitionRef = useRef<any>(null);
    const wantListeningRef = useRef(false);

    const SpeechRecognitionAPI: any =
        typeof window !== "undefined"
            ? (window as any).SpeechRecognition ||
              (window as any).webkitSpeechRecognition
            : null;
    const isSpeechSupported = !!SpeechRecognitionAPI;

    const saveCaretPosition = (context: HTMLElement) => {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return null;
        if (!context.contains(selection.anchorNode)) return null;

        const range = selection.getRangeAt(0);
        const preCaretRange = range.cloneRange();
        preCaretRange.selectNodeContents(context);
        preCaretRange.setEnd(range.endContainer, range.endOffset);
        return preCaretRange.toString().length;
    };

    const restoreCaretPosition = (
        context: HTMLElement,
        chars: number | null,
    ) => {
        if (chars === null) return;
        const selection = window.getSelection();
        if (!selection) return;

        const createRange = (
            node: Node,
            charsState: { count: number },
        ): Range | null => {
            if (charsState.count === 0) {
                const range = document.createRange();
                range.setStart(node, 0);
                range.setEnd(node, 0);
                return range;
            }
            if (node.nodeType === Node.TEXT_NODE) {
                if (node.textContent!.length >= charsState.count) {
                    const range = document.createRange();
                    range.setStart(node, charsState.count);
                    range.setEnd(node, charsState.count);
                    charsState.count = 0;
                    return range;
                } else {
                    charsState.count -= node.textContent!.length;
                }
            } else {
                for (let i = 0; i < node.childNodes.length; i++) {
                    const range = createRange(node.childNodes[i], charsState);
                    if (charsState.count === 0) return range;
                }
            }
            return null;
        };

        const range = createRange(context, { count: chars });
        if (range) {
            selection.removeAllRanges();
            selection.addRange(range);
        }
    };

    const parseMarkdownHighlight = (rawText: string) => {
        let html = rawText
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

        // Inline Styles (Bold, Italic, Underline)
        html = html.replace(
            /\*\*([^\n]+?)\*\*/g,
            '<strong class="font-bold text-slate-900"><span class="text-slate-400 font-normal opacity-50">**</span>$1<span class="text-slate-400 font-normal opacity-50">**</span></strong>',
        );

        html = html.replace(
            /(?<!<[^>]*>)\*([^\n*]+?)\*(?![^<]*>)/g,
            '<em class="italic text-slate-800"><span class="text-slate-400 not-italic opacity-50">*</span>$1<span class="text-slate-400 not-italic opacity-50">*</span></em>',
        );

        html = html.replace(
            /____([^\n]+?)__/g,
            '<u class="underline decoration-slate-900 underline-offset-2"><span class="text-slate-400 no-underline opacity-50">__</span>$1<span class="text-slate-400 no-underline opacity-50">__</span></u>',
        );

        // Block Styles
        html = html.replace(
            /^###\s([^\n]*)/gm,
            '<span class="text-lg font-bold text-slate-800"><span class="text-slate-400 opacity-50">### </span>$1</span>',
        );
        html = html.replace(
            /^##\s([^\n]*)/gm,
            '<span class="text-xl font-bold text-slate-900"><span class="text-slate-400 opacity-50">## </span>$1</span>',
        );
        html = html.replace(
            /^#\s([^\n]*)/gm,
            '<span class="text-2xl font-extrabold text-slate-900"><span class="text-slate-400 opacity-50"># </span>$1</span>',
        );

        // Line Break
        html = html.replace(
            /^---$/gm,
            '<span class="text-slate-300 font-bold tracking-[0.5em] line-through decoration-slate-300 decoration-2 select-all">---</span>',
        );

        // Checkbox
        html = html.replace(
            /^-\s\[x\]\s([^\n]*)/gm,
            '<span class="text-slate-500 line-through decoration-slate-400"><span class="text-emerald-600 bg-emerald-50 rounded px-1 mr-1 font-mono font-bold">- [x]</span>$1</span>',
        );
        html = html.replace(
            /^-\s\[\s\]\s([^\n]*)/gm,
            '<span class="text-slate-800"><span class="text-slate-400 bg-slate-100 rounded px-1 mr-1 font-mono font-bold">- [ ]</span>$1</span>',
        );

        // Lists
        html = html.replace(
            /^-\s(?!(?:\[x\]|\[\s\]))([^\n]*)/gm,
            '<span class="text-slate-800"><span class="text-slate-400 font-bold mr-1">- </span>$1</span>',
        );
        html = html.replace(
            /^(\d+)\.\s([^\n]*)/gm,
            '<span class="text-slate-800"><span class="text-slate-400 font-bold mr-1">$1. </span>$2</span>',
        );

        // Image
        html = html.replace(/!\[([^\n]*)\]\(([^\n]*)\)/g, (alt, url) => {
            return `<span class="inline-flex flex-col items-start my-2">
                  <span class="text-blue-500 text-sm font-mono bg-blue-50/50 px-1 rounded break-all">![${alt}](${url})</span>
                  <img src="${url}" alt="${alt}" class="max-h-64 rounded-lg mt-1 border border-slate-200 shadow-sm" contenteditable="false" />
                </span>`;
        });

        if (html.endsWith("\n")) {
            html += "<br>";
        }

        return html;
    };

    const extractMarkdown = useCallback(() => {
        return editorRef.current?.textContent || "";
    }, []);

    const handleInput = () => {
        if (!editorRef.current) return;
        const caretPos = saveCaretPosition(editorRef.current);
        const rawMd = extractMarkdown();
        const newHtml = parseMarkdownHighlight(rawMd);

        if (editorRef.current.innerHTML !== newHtml) {
            editorRef.current.innerHTML = newHtml;
            restoreCaretPosition(editorRef.current, caretPos);
        }

        localStorage.setItem(
            draftKey,
            JSON.stringify({ title, content: rawMd }),
        );
        setIsDraftSaved(true);
        setTimeout(() => setIsDraftSaved(false), 2000);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            e.preventDefault();
            if (!editorRef.current) return;

            const selection = window.getSelection();
            if (!selection || selection.rangeCount === 0) return;

            const range = selection.getRangeAt(0);
            range.deleteContents();

            let textToInsert = "\n";

            const fullText = editorRef.current.textContent || "";
            const caretPos = saveCaretPosition(editorRef.current) || 0;

            const textBeforeCaret = fullText.substring(0, caretPos);
            const lastNewLineIndex = textBeforeCaret.lastIndexOf("\n");
            const currentLineText = textBeforeCaret.substring(
                lastNewLineIndex + 1,
            );

            if (
                /^-\s$/.test(currentLineText) ||
                /^-\s\[\s\]\s$/.test(currentLineText) ||
                /^-\s\[x\]\s$/.test(currentLineText) ||
                /^\d+\.\s$/.test(currentLineText)
            ) {
                const textNode = document.createTextNode("");
                range.insertNode(textNode);

                const newText =
                    fullText.substring(0, caretPos - currentLineText.length) +
                    "\n" +
                    fullText.substring(caretPos);
                editorRef.current.innerHTML = parseMarkdownHighlight(newText);
                restoreCaretPosition(
                    editorRef.current,
                    caretPos - currentLineText.length + 1,
                );
                return;
            }

            const bulletMatch = currentLineText.match(/^-\s/);
            const checkboxEmptyMatch = currentLineText.match(/^-\s\[\s\]\s/);
            const checkboxCheckedMatch = currentLineText.match(/^-\s\[x\]\s/);
            const numberMatch = currentLineText.match(/^(\d+)\.\s/);

            if (checkboxEmptyMatch || checkboxCheckedMatch) {
                textToInsert = "\n[ ] ";
            } else if (bulletMatch) {
                textToInsert = "\n";
            } else if (numberMatch) {
                const nextNumber = parseInt(numberMatch[1], 10) + 1;
                textToInsert = `\n${nextNumber}. `;
            }

            const textNode = document.createTextNode(textToInsert);
            range.insertNode(textNode);
            range.setStartAfter(textNode);
            range.collapse(true);

            selection.removeAllRanges();
            selection.addRange(range);

            handleInput();
        }
    };

    // Posisi awal & akhir seleksi dalam hitungan karakter textContent
    const getSelectionOffsets = (context: HTMLElement) => {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return null;
        if (!context.contains(selection.anchorNode)) return null;

        const range = selection.getRangeAt(0);
        const pre = range.cloneRange();
        pre.selectNodeContents(context);
        pre.setEnd(range.startContainer, range.startOffset);
        const start = pre.toString().length;

        const preEnd = range.cloneRange();
        preEnd.selectNodeContents(context);
        preEnd.setEnd(range.endContainer, range.endOffset);
        const end = preEnd.toString().length;

        return { start, end };
    };

    // Sisipkan teks mentah (termasuk \n, spasi, tab) di posisi caret/seleksi.
    // Tidak memakai execCommand supaya baris baru tidak diubah jadi <div>/<br>
    // yang hilang saat textContent dibaca.
    const insertRawText = (rawText: string) => {
        const editor = editorRef.current;
        if (!editor) return;

        const text = rawText.replace(/\r\n?/g, "\n");
        const full = editor.textContent || "";
        const offsets = getSelectionOffsets(editor) ?? {
            start: full.length,
            end: full.length,
        };

        const newFull =
            full.slice(0, offsets.start) + text + full.slice(offsets.end);

        editor.innerHTML = parseMarkdownHighlight(newFull);
        restoreCaretPosition(editor, offsets.start + text.length);

        // Simpan draft & update status (HTML sudah sama, hanya persist)
        handleInput();
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const text = e.clipboardData.getData("text/plain");
        insertRawText(text);
    };

    // ---------------------------------------------------------------
    // Speech to Text
    // Hasil dictation dimasukkan ke editor yang sama (di posisi caret),
    // jadi bisa langsung dikoreksi manual seperti teks biasa.
    // ---------------------------------------------------------------
    const insertTextAtCaret = (text: string) => {
        const editor = editorRef.current;
        if (!editor || !text) return;

        editor.focus();

        const selection = window.getSelection();
        const caretInside =
            selection &&
            selection.rangeCount > 0 &&
            editor.contains(selection.anchorNode);

        // Kalau caret tidak ada di editor, taruh di akhir teks
        if (!caretInside && selection) {
            const range = document.createRange();
            range.selectNodeContents(editor);
            range.collapse(false);
            selection.removeAllRanges();
            selection.addRange(range);
        }

        // Tambah spasi pemisah jika karakter sebelum caret bukan spasi/baris baru
        const pos = saveCaretPosition(editor) ?? 0;
        const before = (editor.textContent || "").substring(0, pos);
        // Hanya trim spasi/tab, newline dari perintah suara tetap dipertahankan
        const clean = text.replace(/^[ \t]+|[ \t]+$/g, "");
        if (!clean) return;

        // Tidak perlu spasi jika: awal teks, setelah spasi/baris baru/"(",
        // atau teks yang masuk diawali tanda baca penutup / baris baru
        const needsSpace =
            before.length > 0 &&
            !/[\s(]$/.test(before) &&
            !/^[,.:;?!)\n]/.test(clean);

        insertRawText((needsSpace ? " " : "") + clean);
    };

    const stopListening = useCallback(() => {
        wantListeningRef.current = false;
        setIsListening(false);
        setInterimText("");
        try {
            recognitionRef.current?.stop();
        } catch (e) {}
        recognitionRef.current = null;
    }, []);

    const startListening = useCallback(
        (lang: SpeechLang) => {
            if (!SpeechRecognitionAPI) return;
            setSpeechError("");

            const recognition = new SpeechRecognitionAPI();
            recognition.lang = lang;
            recognition.continuous = true;
            recognition.interimResults = true;

            recognition.onresult = (event: any) => {
                let interim = "";
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const result = event.results[i];
                    const transcript: string = result[0].transcript;
                    if (result.isFinal) {
                        insertTextAtCaret(
                            voiceCommandsRef.current
                                ? applyVoiceCommands(transcript, lang)
                                : transcript,
                        );
                    } else {
                        interim += transcript;
                    }
                }
                setInterimText(interim);
            };

            recognition.onerror = (event: any) => {
                if (event.error === "no-speech" || event.error === "aborted") {
                    return;
                }
                if (
                    event.error === "not-allowed" ||
                    event.error === "service-not-allowed"
                ) {
                    setSpeechError(
                        "Akses mikrofon ditolak. Izinkan mikrofon di browser.",
                    );
                } else if (event.error === "network") {
                    setSpeechError("Koneksi bermasalah untuk speech-to-text.");
                } else {
                    setSpeechError(`Speech error: ${event.error}`);
                }
                wantListeningRef.current = false;
                setIsListening(false);
                setInterimText("");
            };

            // Browser sering menghentikan sesi otomatis setelah hening; lanjutkan
            recognition.onend = () => {
                if (wantListeningRef.current) {
                    try {
                        recognition.start();
                    } catch (e) {}
                } else {
                    setIsListening(false);
                    setInterimText("");
                }
            };

            recognitionRef.current = recognition;
            wantListeningRef.current = true;
            try {
                recognition.start();
                setIsListening(true);
            } catch (e) {
                wantListeningRef.current = false;
                setIsListening(false);
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [SpeechRecognitionAPI],
    );

    const toggleListening = () => {
        if (isListening) {
            stopListening();
        } else {
            startListening(speechLang);
        }
    };

    const handleChangeLang = (lang: SpeechLang) => {
        if (lang === speechLang) return;
        setSpeechLang(lang);
        if (isListening) {
            // Restart dengan bahasa baru
            wantListeningRef.current = false;
            try {
                recognitionRef.current?.stop();
            } catch (e) {}
            recognitionRef.current = null;
            setTimeout(() => startListening(lang), 250);
        }
    };

    // Matikan mic saat komponen di-unmount
    useEffect(() => {
        return () => {
            wantListeningRef.current = false;
            try {
                recognitionRef.current?.stop();
            } catch (e) {}
        };
    }, []);

    const handleCopy = async () => {
        const text = extractMarkdown();
        if (!text.trim()) return;
        try {
            await navigator.clipboard.writeText(text);
        } catch (e) {
            // Fallback untuk browser lama / konteks non-HTTPS
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
        }
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    useEffect(() => {
        const savedDraft = localStorage.getItem(draftKey);
        let contentToLoad = initialContent;
        let titleToLoad = initialTitle;

        if (savedDraft && !initialContent && !initialTitle) {
            try {
                const parsed = JSON.parse(savedDraft);
                titleToLoad = parsed.title || "";
                contentToLoad = parsed.content || "";
            } catch (e) {}
        }

        setTitle(titleToLoad);
        if (editorRef.current) {
            editorRef.current.innerHTML = parseMarkdownHighlight(contentToLoad);
        }
    }, [initialContent, initialTitle, draftKey]);

    const handleManualSave = async () => {
        const currentMarkdown = extractMarkdown();
        if (!currentMarkdown.trim() && !title.trim()) return;

        if (isListening) stopListening();

        setIsSaving(true);
        try {
            await onSave(title, currentMarkdown);
            localStorage.removeItem(draftKey);
            setTitle("");
            if (editorRef.current) editorRef.current.innerHTML = "";
        } finally {
            setIsSaving(false);
        }
    };

    // Cegah tombol mencuri fokus/caret dari editor
    const keepFocus = (e: React.MouseEvent) => e.preventDefault();

    return (
        <div className="max-w-5xl bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <input
                type="text"
                placeholder="Title (optional)"
                value={title}
                onChange={(e) => {
                    setTitle(e.target.value);
                    localStorage.setItem(
                        draftKey,
                        JSON.stringify({
                            title: e.target.value,
                            content: extractMarkdown(),
                        }),
                    );
                }}
                className="w-full px-4 pt-3 pb-1 text-base font-bold text-slate-900 outline-none border-b border-transparent focus:border-slate-100 placeholder:text-slate-400"
            />

            <div className="relative min-h-[140px]">
                <div
                    ref={editorRef}
                    contentEditable
                    onInput={handleInput}
                    onKeyDown={handleKeyDown}
                    onPaste={handlePaste}
                    onDragOver={(e) => e.preventDefault()}
                    data-placeholder={placeholder}
                    className="w-full whitespace-pre-wrap [tab-size:4] break-words min-h-[120px] max-h-[400px] overflow-y-auto px-4 py-2 text-slate-800 text-sm leading-relaxed outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none focus:outline-none"
                />
            </div>

            {/* Status speech-to-text */}
            {(isListening || speechError) && (
                <div className="px-4 py-1.5 text-xs border-t border-slate-100 bg-white">
                    {speechError ? (
                        <span className="text-red-600">{speechError}</span>
                    ) : (
                        <span className="flex items-center gap-2 text-slate-500">
                            <span className="relative flex h-2 w-2 shrink-0">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
                            </span>
                            <span className="italic truncate">
                                {interimText ||
                                    `Mendengarkan (${
                                        speechLang === "id-ID"
                                            ? "Indonesia"
                                            : "English"
                                    })...`}
                            </span>
                        </span>
                    )}
                </div>
            )}

            <div className="flex items-center justify-between gap-2 px-4 py-2 bg-slate-50 border-t border-slate-100 text-xs text-slate-500">
                <div className="flex items-center gap-2 flex-wrap min-w-0">
                    {/* Mic */}
                    <button
                        type="button"
                        onMouseDown={keepFocus}
                        onClick={toggleListening}
                        disabled={!isSpeechSupported}
                        title={
                            isSpeechSupported
                                ? isListening
                                    ? "Stop dictation"
                                    : "Mulai dictation (speech to text)"
                                : "Browser tidak mendukung speech-to-text (gunakan Chrome/Edge/Safari)"
                        }
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                            isListening
                                ? "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                    >
                        {isListening ? <Square size={13} /> : <Mic size={14} />}
                        <span>{isListening ? "Stop" : "Dictate"}</span>
                    </button>

                    {/* Pilih bahasa */}
                    <div
                        className="inline-flex rounded-lg border border-slate-200 overflow-hidden bg-white"
                        role="group"
                        aria-label="Bahasa speech to text"
                    >
                        {(
                            [
                                { code: "id-ID", label: "ID" },
                                { code: "en-US", label: "EN" },
                            ] as { code: SpeechLang; label: string }[]
                        ).map((l) => (
                            <button
                                key={l.code}
                                type="button"
                                onMouseDown={keepFocus}
                                onClick={() => handleChangeLang(l.code)}
                                className={`px-2.5 py-1.5 font-semibold transition-colors ${
                                    speechLang === l.code
                                        ? "bg-slate-900 text-white"
                                        : "text-slate-600 hover:bg-slate-100"
                                }`}
                            >
                                {l.label}
                            </button>
                        ))}
                    </div>

                    {/* Perintah tanda baca */}
                    <button
                        type="button"
                        onMouseDown={keepFocus}
                        onClick={() => setVoiceCommands((v) => !v)}
                        title='Ucapkan "koma", "titik dua", "baris baru", dst. untuk jadi simbol'
                        className={`px-2.5 py-1.5 rounded-lg font-semibold border transition-colors ${
                            voiceCommands
                                ? "bg-teal-50 text-teal-700 border-teal-200"
                                : "bg-white text-slate-400 border-slate-200 hover:bg-slate-100"
                        }`}
                    >
                        , . : Tanda baca
                    </button>

                    {/* Copy */}
                    <button
                        type="button"
                        onMouseDown={keepFocus}
                        onClick={handleCopy}
                        title="Copy teks"
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                        {isCopied ? (
                            <Check size={14} className="text-emerald-600" />
                        ) : (
                            <Copy size={14} />
                        )}
                        <span>{isCopied ? "Copied" : "Copy"}</span>
                    </button>

                    <span className="hidden sm:flex items-center gap-1">
                        <ImageIcon size={14} /> Drag & drop image
                    </span>
                    {isDraftSaved && (
                        <span className="text-emerald-600 flex items-center gap-1">
                            <Check size={12} /> Saved
                        </span>
                    )}
                </div>

                <button
                    onClick={handleManualSave}
                    disabled={isSaving}
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-slate-900 text-white font-semibold rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50 shrink-0"
                >
                    {isSaving ? (
                        <Loader2 size={14} className="animate-spin" />
                    ) : (
                        <Save size={14} />
                    )}
                    <span>Save Note</span>
                </button>
            </div>
        </div>
    );
}