"use client";
import { useState } from "react";
import { imagePreviewSource } from "@/lib/image-preview";
import { useI18n } from "@/components/I18nProvider";
import { useProof } from "./PersonalSelection";
type Photo = {
  id: string;
  filename: string;
  path: string;
  thumbnail: string | null;
};
export function ContactSheet({ images }: { images: Photo[] }) {
  const { t } = useI18n(),
    proof = useProof(),
    [person, setPerson] = useState(""),
    [error, setError] = useState(false);
  const lists = proof?.state.editor
    ? proof.state.lists
    : proof?.state.mine
      ? [proof.state.mine]
      : [];
  async function print() {
    const win = window.open("", "_blank");
    if (!win) {
      setError(true);
      return;
    }
    win.opener = null;
    const d = win.document;
    d.title = t("studio.sheet");
    const style = d.createElement("style");
    style.textContent =
      "@page{size:A4;margin:12mm}body{font:12px system-ui;color:#222}section{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;break-after:page}section:last-child{break-after:auto}figure{margin:0;break-inside:avoid}img{width:100%;height:45mm;object-fit:contain}figcaption{overflow-wrap:anywhere}";
    d.head.append(style);
    const who = lists.find((l) => l.id === person),
      votes = new Map(who?.picks.map((p) => [p.imageId, p]));
    const heading = d.createElement("h1");
    heading.textContent =
      t("studio.sheet") + (who ? " · " + (who.name || t("proof.guest")) : "");
    d.body.append(heading);
    let section = d.createElement("section");
    const loads: Promise<void>[] = [];
    images.forEach((im, i) => {
      if (i % 12 === 0) {
        section = d.createElement("section");
        d.body.append(section);
      }
      const fig = d.createElement("figure"),
        img = d.createElement("img"),
        caption = d.createElement("figcaption"),
        vote = votes.get(im.id);
      img.src = new URL(imagePreviewSource(im), location.href).href;
      img.alt = im.filename;
      caption.textContent =
        im.filename +
        (who
          ? " · " +
            (vote?.stars ?? "–") +
            " ★ · " +
            (vote?.color ? t("selection." + vote.color.toLowerCase()) : "–")
          : "");
      fig.append(img, caption);
      section.append(fig);
      loads.push(img.decode());
    });
    try {
      await Promise.all(loads);
      win.focus();
      win.print();
    } catch {
      win.close();
      setError(true);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <button
        className="rounded border px-3 py-2"
        disabled={!images.length}
        onClick={() => {
          setError(false);
          void print();
        }}
      >
        {t("studio.sheet")} · PDF ({images.length})
      </button>
      {lists.length > 0 && (
        <select
          aria-label={t("studio.sheetRatings")}
          value={person}
          onChange={(e) => setPerson(e.target.value)}
        >
          <option value="">{t("studio.noRatings")}</option>
          {lists.map((l) => (
            <option value={l.id} key={l.id}>
              {l.name || t("proof.guest") + " · " + l.id.slice(-6)}
            </option>
          ))}
        </select>
      )}
      {error && <span role="alert">{t("studio.printError")}</span>}
    </div>
  );
}
