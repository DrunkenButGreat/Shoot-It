"use client";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { galleryDownloadUrl } from "@/lib/gallery-download-url";
import { imagePreviewSource } from "@/lib/image-preview";
import {
  OriginalImageButton,
  useIOSDevice,
} from "@/components/OriginalImageButton";
import { RatingControls } from "./RatingControls";
import {
  ProofFeedback,
  ReviewerLabels,
  useNotes,
  useProof,
} from "./PersonalSelection";

type Photo = {
  id: string;
  filename: string;
  path: string;
  thumbnail: string | null;
  ratings: { id: string; stars: number | null; color: string | null } | null;
};
type Point = { x: number; y: number };
const center = { x: 0.5, y: 0.5 };
const clamp = (n: number) => Math.min(1, Math.max(0, n));
function Pane({
  photo,
  projectId,
  zoom,
  focus,
  pan,
  allowOriginal,
  publicGallery = false,
}: {
  photo: Photo;
  projectId: string;
  zoom: boolean;
  focus: Point;
  pan: (p: Point) => void;
  allowOriginal: boolean;
  publicGallery?: boolean;
}) {
  const { t } = useI18n(),
    proof = useProof(),
    notes = useNotes(photo.id),
    ios = useIOSDevice();
  const box = useRef<HTMLDivElement>(null),
    drag = useRef<{ x: number; y: number; p: Point } | null>(null);
  const [size, resize] = useState([1, 1]),
    [natural, measure] = useState([1, 1]),
    [pin, setPin] = useState(false),
    [point, setPoint] = useState<Point>();
  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() =>
      resize([el.clientWidth, el.clientHeight]),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = zoom ? 1 : Math.min(size[0] / natural[0], size[1] / natural[1]);
  const w = natural[0] * scale,
    h = natural[1] * scale;
  const offset = (box: number, img: number, f: number) =>
    img <= box
      ? (box - img) / 2
      : Math.min(0, Math.max(box - img, box / 2 - img * f));
  return (
    <article className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
      <p className="truncate text-sm font-medium">{photo.filename}</p>
      <div
        ref={box}
        className="relative min-h-0 flex-1 touch-none overflow-hidden rounded bg-black"
        onPointerDown={(e) => {
          if (!pin && zoom) {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, p: focus };
          }
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d)
            pan({
              x: clamp(d.p.x - (e.clientX - d.x) / w),
              y: clamp(d.p.y - (e.clientY - d.y) / h),
            });
        }}
      >
        <div
          className={
            "absolute " + (pin ? "cursor-crosshair" : zoom ? "cursor-grab" : "")
          }
          style={{
            width: w,
            height: h,
            left: offset(size[0], w, focus.x),
            top: offset(size[1], h, focus.y),
          }}
          onClick={(e) => {
            if (!pin) return;
            const r = e.currentTarget.getBoundingClientRect();
            setPoint({
              x: clamp((e.clientX - r.left) / r.width),
              y: clamp((e.clientY - r.top) / r.height),
            });
            setPin(false);
          }}
        >
          <img
            className="h-full w-full select-none"
            draggable={false}
            alt={photo.filename}
            src={zoom && allowOriginal ? photo.path : imagePreviewSource(photo)}
            onLoad={(e) =>
              measure([
                e.currentTarget.naturalWidth,
                e.currentTarget.naturalHeight,
              ])
            }
          />
          {notes.map(
            (n, i) =>
              n.x !== null &&
              n.y !== null && (
                <span
                  key={n.id}
                  title={n.text}
                  className={
                    "pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2 text-sm " +
                    (n.done ? "bg-slate-600" : "bg-blue-700")
                  }
                  style={{ left: n.x * 100 + "%", top: n.y * 100 + "%" }}
                >
                  {i + 1}
                </span>
              ),
          )}
          {point && (
            <span
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-xl text-orange-400"
              style={{ left: point.x * 100 + "%", top: point.y * 100 + "%" }}
            >
              ●
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {proof && (
          <span className="text-xs text-slate-300">{t("studio.myRating")}</span>
        )}
        <RatingControls
          personal
          projectId={projectId}
          imageId={photo.id}
          initialRating={photo.ratings ?? undefined}
        />
        <ReviewerLabels imageId={photo.id} />
        {proof && !proof.state.mine?.submittedAt && (
          <button
            aria-pressed={pin}
            className="underline"
            onClick={() => {
              setPin(!pin);
              setPoint(undefined);
            }}
          >
            {t(pin ? "studio.placePin" : "studio.pin")}
          </button>
        )}
        {allowOriginal &&
          (ios ? (
            <OriginalImageButton image={photo} publicGallery={publicGallery} />
          ) : (
            <a
              download={photo.filename}
              className="underline"
              href={publicGallery ? galleryDownloadUrl(photo.path) : photo.path}
            >
              {t("selection.download")}
            </a>
          ))}
      </div>
      <ProofFeedback
        imageId={photo.id}
        point={point}
        clear={() => setPoint(undefined)}
      />
    </article>
  );
}
export function SightingViewer({
  images,
  active,
  setActive,
  projectId,
  allowOriginal,
  publicGallery = false,
}: {
  images: Photo[];
  active: string;
  setActive: (id: string | null) => void;
  projectId: string;
  allowOriginal: boolean;
  publicGallery?: boolean;
}) {
  const { t } = useI18n(),
    dialog = useRef<HTMLDialogElement>(null),
    strip = useRef<HTMLElement>(null);
  const [candidate, setCandidate] = useState<string | null>(null),
    [compareNext, arm] = useState(false),
    [zoom, setZoom] = useState(false),
    [linked, link] = useState(true),
    [left, panLeft] = useState(center),
    [right, panRight] = useState(center);
  const a = images.find((i) => i.id === active),
    b = images.find((i) => i.id === candidate && i.id !== active);
  useEffect(() => {
    const d = dialog.current!;
    const scroll = {
      left: window.scrollX,
      top: window.scrollY,
      behavior: "instant" as const,
    };
    d.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = overflow;
      window.scrollTo(scroll);
    };
  }, []);
  useEffect(() => {
    strip.current
      ?.querySelector('[data-current="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active, candidate]);
  function pick(id: string, compare: boolean) {
    if (compare) {
      setCandidate(id === active ? null : id);
      arm(false);
    } else {
      setCandidate(null);
      setActive(id);
      arm(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-label={t("studio.viewer")}
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none bg-slate-950 p-0 text-white backdrop:bg-black"
      onCancel={(e) => {
        e.preventDefault();
        setActive(null);
      }}
      onKeyDown={(e) => {
        if (
          (e.target instanceof Element &&
            e.target.closest("input,textarea,select,[contenteditable=true]")) ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey
        )
          return;
        if (e.key.toLowerCase() === "g") {
          e.preventDefault();
          setActive(null);
        }
        if (
          ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key) &&
          images.length
        ) {
          e.preventDefault();
          const ix = images.findIndex((i) => i.id === (b?.id || active));
          pick(
            images[
              (ix +
                images.length +
                (["ArrowUp", "ArrowLeft"].includes(e.key) ? -1 : 1)) %
                images.length
            ].id,
            !!b,
          );
        }
      }}
    >
      <div className="flex h-full flex-col p-2 sm:p-4">
        <header className="mb-3 flex flex-wrap items-center gap-4 text-sm">
          <button
            className="rounded border border-slate-500 px-3 py-2"
            onClick={() => setActive(null)}
          >
            ← {t("studio.gallery")} (G)
          </button>
          <button
            aria-pressed={compareNext}
            className="underline"
            onClick={() => arm(!compareNext)}
          >
            {t(compareNext ? "studio.choose" : "studio.compareNext")}
          </button>
          <button aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
            {zoom ? t("studio.fit") : "100 %"}
          </button>
          {b && (
            <label>
              <input
                type="checkbox"
                checked={linked}
                onChange={(e) => {
                  link(e.target.checked);
                  panRight(left);
                }}
              />{" "}
              {t("studio.linkZoom")}
            </label>
          )}
          <span className="text-slate-300">{t("studio.shiftHint")}</span>
        </header>
        <div className="flex min-h-0 flex-1 gap-2">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 sm:flex-row">
            {a && (
              <Pane
                key={a.id}
                photo={a}
                projectId={projectId}
                zoom={zoom}
                focus={left}
                pan={(p) => {
                  panLeft(p);
                  if (linked) panRight(p);
                }}
                allowOriginal={allowOriginal}
                publicGallery={publicGallery}
              />
            )}
            {b && (
              <Pane
                key={b.id}
                photo={b}
                projectId={projectId}
                zoom={zoom}
                focus={linked ? left : right}
                pan={(p) => {
                  panRight(p);
                  if (linked) panLeft(p);
                }}
                allowOriginal={allowOriginal}
                publicGallery={publicGallery}
              />
            )}
          </div>
          <aside
            aria-label={t("studio.strip")}
            ref={strip}
            className="w-20 shrink-0 space-y-2 overflow-y-auto sm:w-36"
          >
            {images.map((i) => (
              <button
                key={i.id}
                data-current={i.id === (b?.id || active)}
                aria-pressed={i.id === active || i.id === b?.id}
                className={
                  "block w-full rounded border-2 p-1 text-left text-xs " +
                  (i.id === active
                    ? "border-white"
                    : i.id === b?.id
                      ? "border-blue-400"
                      : "border-transparent")
                }
                onClick={(e) => pick(i.id, e.shiftKey || compareNext)}
              >
                <img
                  loading="lazy"
                  src={imagePreviewSource(i)}
                  alt=""
                  className="h-16 w-full object-contain sm:h-20"
                />
                <span className="block truncate">{i.filename}</span>
              </button>
            ))}
          </aside>
        </div>
      </div>
    </dialog>
  );
}
