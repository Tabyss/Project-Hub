import { useState, type DragEvent } from "react";
import { Loader2, UploadCloud, X, Plus, Link2 } from "lucide-react";
import { useMedia } from "../../../../../hooks/queries/useMedia";
import type { Project } from "../../../../../types";

interface MediaSectionProps {
    formData: Partial<Project>;
    updateField: <K extends keyof Project>(field: K, value: Project[K]) => void;
}

const INPUT_CLASS =
    "w-full px-4 py-2.5 bg-canvas border border-line rounded-xl text-sm text-ink outline-none focus:ring-2 focus:ring-coral/30 focus:border-coral transition-all";

export default function MediaSection({
    formData,
    updateField,
}: MediaSectionProps) {
    const { isUploading, coverInputRef, galleryInputRef, uploadSingleImage } =
        useMedia();
    const [isDraggingCover, setIsDraggingCover] = useState(false);

    const processCoverFile = async (file?: File) => {
        if (!file || !file.type.startsWith("image/")) return;
        const url = await uploadSingleImage(file);
        if (url) updateField("cover_img", url);
    };

    const handleCoverUpload = async (
        e: React.ChangeEvent<HTMLInputElement>,
    ) => {
        await processCoverFile(e.target.files?.[0]);
        e.target.value = "";
    };

    const handleCoverDrop = async (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDraggingCover(false);
        await processCoverFile(e.dataTransfer.files?.[0]);
    };

    const handleGalleryUpload = async (
        e: React.ChangeEvent<HTMLInputElement>,
    ) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        const uploadedUrls: string[] = [];
        for (const file of files) {
            const url = await uploadSingleImage(file);
            if (url) uploadedUrls.push(url);
        }

        if (uploadedUrls.length > 0) {
            updateField("media_urls", [
                ...(formData.media_urls || []),
                ...uploadedUrls,
            ]);
        }
        e.target.value = "";
    };

    const handleRemoveGalleryItem = (indexToRemove: number) => {
        updateField(
            "media_urls",
            (formData.media_urls || []).filter(
                (_, idx) => idx !== indexToRemove,
            ),
        );
    };

    return (
        <section className="bg-surface p-6 rounded-[24px] border border-line">
            <h2 className="text-base font-bold text-ink mb-6 pb-3 border-b border-line">
                Media & Links
            </h2>

            <div className="space-y-5">
                {/* Cover Image with Drag & Drop */}
                <div>
                    <label className="block text-xs font-semibold text-ink mb-2">
                        Cover Image
                    </label>
                    {formData.cover_img ? (
                        <div className="relative w-full h-44 rounded-xl overflow-hidden border border-line group">
                            <img
                                src={formData.cover_img}
                                alt="Cover Preview"
                                className="w-full h-full object-cover"
                            />
                            <button
                                type="button"
                                onClick={() => updateField("cover_img", "")}
                                className="absolute top-2.5 right-2.5 bg-red-500 hover:bg-red-600 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-sm cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    ) : (
                        <div
                            onClick={() => coverInputRef.current?.click()}
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDraggingCover(true);
                            }}
                            onDragLeave={() => setIsDraggingCover(false)}
                            onDrop={handleCoverDrop}
                            className={`w-full h-36 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all ${
                                isDraggingCover
                                    ? "border-coral bg-coral/10 text-coral scale-[1.01]"
                                    : "border-line text-ink-muted hover:bg-canvas hover:border-coral hover:text-coral"
                            }`}
                        >
                            {isUploading ? (
                                <Loader2
                                    className="animate-spin mb-2"
                                    size={24}
                                />
                            ) : (
                                <UploadCloud className="mb-2" size={24} />
                            )}
                            <span className="text-xs font-medium">
                                {isUploading
                                    ? "Uploading..."
                                    : "Drop image here or click to browse"}
                            </span>
                            <span className="text-[10px] text-ink-muted mt-0.5">
                                PNG, JPG, WEBP (16:9 recommended)
                            </span>
                            <input
                                type="file"
                                ref={coverInputRef}
                                onChange={handleCoverUpload}
                                accept="image/png, image/jpeg, image/webp"
                                className="hidden"
                            />
                        </div>
                    )}
                </div>

                {/* Multi-Upload Gallery */}
                <div>
                    <div className="flex justify-between items-center mb-2">
                        <label className="text-xs font-semibold text-ink">
                            Gallery Screenshots
                        </label>
                        <span className="text-[11px] text-ink-muted">
                            {(formData.media_urls || []).length} uploaded
                        </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                        {formData.media_urls?.map((url, idx) => (
                            <div
                                key={idx}
                                className="relative h-20 rounded-xl overflow-hidden border border-line group"
                            >
                                <img
                                    src={url}
                                    alt={`Screenshot ${idx + 1}`}
                                    className="w-full h-full object-cover"
                                />
                                <button
                                    type="button"
                                    onClick={() => handleRemoveGalleryItem(idx)}
                                    className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                >
                                    <X size={12} />
                                </button>
                            </div>
                        ))}

                        <div
                            onClick={() => galleryInputRef.current?.click()}
                            className="h-20 border-2 border-dashed border-line rounded-xl flex flex-col items-center justify-center text-ink-muted hover:text-coral hover:border-coral hover:bg-canvas cursor-pointer transition-colors"
                        >
                            <Plus size={18} />
                            <span className="text-[11px] font-medium mt-1">
                                Add Files
                            </span>
                            <input
                                type="file"
                                multiple
                                ref={galleryInputRef}
                                onChange={handleGalleryUpload}
                                accept="image/png, image/jpeg, image/webp"
                                className="hidden"
                            />
                        </div>
                    </div>
                </div>

                {/* Links */}
                <div className="space-y-3 pt-3 border-t border-line">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                        <Link2 size={14} className="text-coral" />
                        External Links
                    </div>
                    <div>
                        <label className="block text-[11px] font-medium text-ink-muted mb-1">
                            Repository URL
                        </label>
                        <input
                            type="url"
                            value={formData.repo_url || ""}
                            onChange={(e) =>
                                updateField("repo_url", e.target.value)
                            }
                            className={INPUT_CLASS}
                            placeholder="https://github.com/..."
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-medium text-ink-muted mb-1">
                            Live Demo URL
                        </label>
                        <input
                            type="url"
                            value={formData.live_url || ""}
                            onChange={(e) =>
                                updateField("live_url", e.target.value)
                            }
                            className={INPUT_CLASS}
                            placeholder="https://..."
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}