"use client"

import { useState, useRef } from "react"
import { ZoomIn, Play } from "lucide-react"
import Lightbox, { useLightboxState } from "yet-another-react-lightbox"
import Video from "yet-another-react-lightbox/plugins/video"
import "yet-another-react-lightbox/styles.css"
import { GallerySizeControl } from "@/components/GallerySizeControl"
import { GalleryLoadMore } from "@/components/GalleryLoadMore"
import { LightboxOriginalImageButton } from "@/components/LightboxOriginalImageButton"
import { useI18n } from "@/components/I18nProvider"
import { imagePreviewSource } from "@/lib/image-preview"

interface Image {
    id: string
    path: string
    filename: string
    thumbnail?: string | null
    width?: number | null
    height?: number | null
    isVideo?: boolean
    duration?: number | null
}

function formatDuration(seconds: number): string {
    const total = Math.round(seconds)
    const m = Math.floor(total / 60)
    const s = total % 60
    return `${m}:${s.toString().padStart(2, "0")}`
}

// Renders a public gallery item as an image or a hover-playable video.
function PublicMedia({ image, className }: { image: Image; className: string }) {
    const videoRef = useRef<HTMLVideoElement>(null)

    if (image.isVideo) {
        return (
            <>
                <video
                    ref={videoRef}
                    src={`${image.path}#t=0.1`}
                    poster={image.thumbnail || undefined}
                    muted
                    loop
                    playsInline
                    preload="none"
                    className={className}
                    draggable={false}
                    onMouseEnter={() => {
                        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) videoRef.current?.play().catch(() => {})
                    }}
                    onMouseLeave={() => {
                        const v = videoRef.current
                        if (v) { v.pause(); v.currentTime = 0 }
                    }}
                />
                <span className="absolute inset-0 flex items-center justify-center pointer-events-none group-hover:opacity-0 transition-opacity duration-200">
                    <span className="bg-black/50 rounded-full p-3 backdrop-blur-sm">
                        <Play className="w-6 h-6 text-white fill-white" />
                    </span>
                </span>
                {image.duration ? (
                    <span className="absolute bottom-2 right-2 bg-black/70 text-white text-xs font-medium px-1.5 py-0.5 rounded pointer-events-none">
                        {formatDuration(image.duration)}
                    </span>
                ) : null}
            </>
        )
    }

    return (
        <img
            src={imagePreviewSource(image)}
            alt={image.filename}
            loading="lazy"
            decoding="async"
            className={className}
        />
    )
}

function PhotoInfo({ images }: { images: Image[] }) {
    const { currentIndex } = useLightboxState()
    return (
        <span className="my-auto max-w-[36vw] truncate text-sm text-white">
            {currentIndex + 1} / {images.length} · {images[currentIndex].filename}
        </span>
    )
}

export function PublicGallery({ images, layout }: { images: Image[]; layout: string }) {
    const { t } = useI18n()
    const [index, setIndex] = useState(-1)
    const [visibleLimit, setVisibleLimit] = useState(100)
    const visibleImages = images.slice(0, visibleLimit)
    const justified = layout === "justified"
    const grid = justified ? "shootit-gallery-justified" : layout === "grid" ? "shootit-gallery-grid" : "shootit-gallery-masonry"
    if (!images.length) return null

    return (
        <>
            <GallerySizeControl />
            <div className={grid}>
                {visibleImages.map((image, i) => {
                    const aspect = (image.width || 400) / (image.height || 300)
                    return (
                        <button
                            key={image.id}
                            type="button"
                            aria-label={`${t("design.preview")} · ${image.filename}`}
                            className="shootit-gallery-media shootit-gallery-item group relative overflow-hidden rounded-lg bg-slate-50"
                            style={justified ? {
                                flexGrow: aspect * 100,
                                flexBasis: `calc(${aspect} * var(--gallery-item-base-width))`,
                            } : undefined}
                            onClick={() => setIndex(i)}
                        >
                            <PublicMedia image={image} className="block h-auto w-full object-contain" />
                            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                                <ZoomIn aria-hidden="true" className="h-8 w-8 text-white" />
                            </span>
                        </button>
                    )
                })}
                {justified && <div className="h-0 flex-[1000]" />}
            </div>

            {visibleImages.length < images.length && (
                <GalleryLoadMore
                    className="mt-4 w-full"
                    onLoadMore={() => setVisibleLimit(limit => limit + 100)}
                />
            )}

            {index >= 0 && (
                <Lightbox
                    open
                    index={index}
                    close={() => setIndex(-1)}
                    labels={{ Close: t("common.close"), Previous: t("design.previousImage"), Next: t("design.nextImage") }}
                    toolbar={{ buttons: [
                        <PhotoInfo key="info" images={images} />,
                        <LightboxOriginalImageButton key="original" images={images} />,
                        "close",
                    ] }}
                    carousel={{ preload: 0 }}
                    plugins={[Video]}
                    video={{ autoPlay: true }}
                    slides={images.map(image => {
                        if (!image.isVideo) return { src: imagePreviewSource(image), alt: image.filename }
                        const ext = image.path.split(/[?#]/)[0].split(".").pop()?.toLowerCase()
                        const type = ext === "webm" ? "video/webm" : ext === "mov" ? "video/quicktime" : "video/mp4"
                        return {
                            type: "video" as const, poster: image.thumbnail || undefined,
                            width: image.width || undefined, height: image.height || undefined,
                            sources: [{ src: image.path, type }],
                        }
                    })}
                />
            )}
        </>
    )
}
