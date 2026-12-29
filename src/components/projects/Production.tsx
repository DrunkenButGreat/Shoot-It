"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useI18n, useTimeZone } from "@/components/I18nProvider";
import ImageUpload from "@/components/moodboard/ImageUpload";
import { imagePreviewSource } from "@/lib/image-preview";
import { suggestVersions } from "@/lib/result-matching";
type Photo = {
  id: string;
  filename: string;
  path: string;
  thumbnail: string | null;
};
type Version = {
  number: number;
  file: Photo;
  approvals: { mine: boolean; name: string | null; at: string }[];
};
type Shot = {
  id: string;
  title: string;
  subjectId: string | null;
  referenceId: string | null;
  done: boolean;
};
type Props = {
  initialTime: number;
  id: string;
  name: string;
  editor: boolean;
  ordered: string[];
  images: (Photo & { versions: Version[] })[];
  files: Pick<Photo, "id" | "filename">[];
  refs: (Photo & { label: string })[];
  people: { id: string; name: string }[];
  shots: Shot[];
  schedule: {
    time: string;
    activity: string;
    notes: string | null;
    duration: number | null;
  }[];
  call: string | null;
  location: string;
};
function Versions({
  im,
  approve,
  busy,
}: {
  im: Props["images"][number];
  approve: (v: string) => void;
  busy: boolean;
}) {
  const { t, locale } = useI18n(),
    tr = (k: string) => t("studio." + k);
  const timeZone = useTimeZone();
  const [previous, setPrevious] = useState("source"),
    [selected, setSelected] = useState(""),
    [split, move] = useState(50);
  const version =
      im.versions.find((v) => v.file.id === selected) ??
      im.versions[im.versions.length - 1],
    before = im.versions.find((v) => v.file.id === previous)?.file ?? im;
  if (!version) return null;
  return (
    <article className="studio-panel space-y-3 p-4">
      <h3 className="font-semibold">{im.filename}</h3>
      <div className="flex flex-wrap gap-4">
        <label>
          {tr("before")}{" "}
          <select
            value={previous}
            onChange={(e) => setPrevious(e.target.value)}
          >
            <option value="source">{tr("source")}</option>
            {im.versions.map((v) => (
              <option key={v.file.id} value={v.file.id}>
                V{v.number}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr("after")}{" "}
          <select
            value={version.file.id}
            onChange={(e) => setSelected(e.target.value)}
          >
            {im.versions.map((v) => (
              <option key={v.file.id} value={v.file.id}>
                V{v.number} · {v.file.filename}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="relative h-72 overflow-hidden rounded bg-slate-950">
        <img
          src={imagePreviewSource(before)}
          alt={before.filename}
          className="absolute inset-0 h-full w-full object-contain"
        />
        <div
          className="absolute inset-0 bg-slate-950"
          style={{ clipPath: "inset(0 0 0 " + split + "%)" }}
        >
          <img
            alt={version.file.filename}
            src={imagePreviewSource(version.file)}
            className="h-full w-full object-contain"
          />
        </div>
        <div
          className="absolute inset-y-0 border-l-2 border-white"
          style={{ left: split + "%" }}
        />
      </div>
      <input
        className="w-full"
        type="range"
        min="0"
        max="100"
        aria-label={tr("wipe")}
        value={split}
        onChange={(e) => move(+e.target.value)}
      />
      <div>
        {version.approvals.map((a, i) => (
          <p key={i}>
            {tr("approved")}: {a.name || tr("person")} ·{" "}
            {new Date(a.at).toLocaleString(locale, { timeZone })}
          </p>
        ))}
      </div>
      <button
        className="rounded border px-3 py-2"
        disabled={busy || version.approvals.some((a) => a.mine)}
        onClick={() => {
          if (
            confirm(
              tr("confirmApproval") +
                " V" +
                version.number +
                " · " +
                version.file.filename,
            )
          )
            approve(version.file.id);
        }}
      >
        {tr("approve")} · V{version.number}
      </button>
    </article>
  );
}
export function Production({
  initialTime,
  id,
  name,
  editor,
  ordered,
  images,
  files,
  refs,
  people,
  shots,
  schedule,
  call,
  location,
}: Props) {
  const { t, locale } = useI18n(),
    tr = (k: string) => t("studio." + k),
    router = useRouter();
  const timeZone = useTimeZone();
  const tab = useSearchParams().get("tab") === "delivery" ? "delivery" : "set";
  const [busy, wait] = useState(false),
    [message, msg] = useState(""),
    [now, clock] = useState(initialTime),
    [onlyOpen, filter] = useState(true);
  useEffect(() => {
    const h = setInterval(() => clock(Date.now()), 30000);
    return () => clearInterval(h);
  }, []);
  const [batch, setBatch] = useState(0);
  const page = Math.min(batch, Math.max(0, Math.ceil(files.length / 50) - 1)),
    batchFiles = files.slice(page * 50, page * 50 + 50);
  const next =
    now === null
      ? null
      : schedule.find(
          (s) => +new Date(s.time) + (s.duration ?? 0) * 60000 >= now,
        );
  const suggestions = useMemo(
    () => suggestVersions(images, files),
    [images, files],
  );
  const orderedIds = new Set(ordered),
    requested = images.filter((i) => orderedIds.has(i.id)),
    missing = requested.filter((i) => !i.versions.length);
  const format = (v: string) =>
    new Date(v).toLocaleString(locale, {
      dateStyle: "short",
      timeStyle: "short",
      timeZone,
    });
  async function send(body: unknown, endpoint = "production") {
    if (busy) return;
    wait(true);
    msg("");
    try {
      const r = await fetch("/api/projects/" + id + "/" + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw Error();
      router.refresh();
      msg(tr("saved"));
    } catch {
      msg(t("plan.error"));
    } finally {
      wait(false);
    }
  }
  async function offline() {
    wait(true);
    msg("");
    try {
      const d = document.implementation.createHTMLDocument(name),
        add = (tag: string, text: string) => {
          const el = d.createElement(tag);
          el.textContent = text;
          d.body.append(el);
          return el;
        };
      const meta = d.createElement("meta");
      meta.name = "viewport";
      meta.content = "width=device-width, initial-scale=1";
      d.head.append(meta);
      const style = d.createElement("style");
      style.textContent =
        "body{font:17px/1.5 system-ui;max-width:48rem;margin:auto;padding:1rem;color:#172333}img{max-width:100%;max-height:12rem}h3{border-top:1px solid #ddd;padding-top:1rem}";
      d.head.append(style);
      add("h1", name);
      add("p", tr("offlineCopy") + " · " + new Date().toLocaleString(locale));
      if (call) add("p", format(call));
      add("p", location);
      for (const s of schedule)
        add(
          "p",
          format(s.time) +
            " · " +
            s.activity +
            (s.notes ? " · " + s.notes : ""),
        );
      const cache = new Map<string, string>();
      for (const shot of shots) {
        add("h3", (shot.done ? "☑ " : "☐ ") + shot.title);
        add("p", people.find((p) => p.id === shot.subjectId)?.name ?? "");
        const ref = refs.find((r) => r.id === shot.referenceId);
        if (!ref) continue;
        if (!cache.has(ref.id)) {
          const url = new URL(imagePreviewSource(ref), window.location.origin);
          if (url.origin !== window.location.origin) throw Error();
          const response = await fetch(url);
          if (!response.ok) throw Error();
          const bmp = await createImageBitmap(await response.blob()),
            c = document.createElement("canvas"),
            ratio = Math.min(1, 600 / bmp.width, 600 / bmp.height);
          c.width = Math.max(1, Math.round(bmp.width * ratio));
          c.height = Math.max(1, Math.round(bmp.height * ratio));
          c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
          bmp.close();
          cache.set(ref.id, c.toDataURL("image/jpeg", 0.8));
        }
        const img = d.createElement("img");
        img.src = cache.get(ref.id)!;
        img.alt = ref.label;
        d.body.append(img);
      }
      const url = URL.createObjectURL(
        new Blob(["<!doctype html>", d.documentElement.outerHTML], {
          type: "text/html;charset=utf-8",
        }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = name + " - " + tr("set") + ".html";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      msg(tr("offlineCopy"));
    } catch {
      msg(tr("offlineError"));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap gap-2">
        {(["set", "delivery"] as const).map((v) => (
          <button
            key={v}
            aria-pressed={v === tab}
            className={
              "rounded border px-4 py-2 " +
              (v === tab ? "bg-slate-900 text-white" : "")
            }
            onClick={() => {
              const url = new URL(window.location.href);
              url.searchParams.set("tab", v);
              window.history.replaceState(null, "", url);
              msg("");
            }}
          >
            {tr(v)}
          </button>
        ))}
      </nav>
      {message && <p role="status">{message}</p>}
      {tab === "set" ? (
        <>
          <section className="studio-panel space-y-2 p-4">
            <h2 className="text-xl font-bold">{tr("next")}</h2>
            <p>
              {next ? format(next.time) + " · " + next.activity : tr("noNext")}
            </p>
            <p>
              {location}
              {call && " · " + format(call)}
            </p>
            <details>
              <summary>{tr("schedule")}</summary>
              {schedule.map((s, i) => (
                <p key={i}>
                  {format(s.time)} · {s.activity} {s.notes}
                </p>
              ))}
            </details>
            <button disabled={busy} className="underline" onClick={offline}>
              {tr("offline")}
            </button>
          </section>
          <div className="flex justify-between">
            <label>
              <input
                type="checkbox"
                checked={onlyOpen}
                onChange={(e) => filter(e.target.checked)}
              />{" "}
              {tr("onlyOpen")}
            </label>
            <Link href={"/project/" + id + "/plan"} className="underline">
              {t("plan.shot")} →
            </Link>
          </div>
          {!shots.some((s) => !onlyOpen || !s.done) && <p>{tr("noShots")}</p>}
          {shots
            .filter((s) => !onlyOpen || !s.done)
            .map((s) => {
              const ref = refs.find((r) => r.id === s.referenceId),
                person = people.find((p) => p.id === s.subjectId);
              return (
                <article key={s.id} className="studio-panel space-y-3 p-4">
                  <h3 className="text-xl font-semibold">{s.title}</h3>
                  {person && <p>{person.name}</p>}
                  {ref && (
                    <figure>
                      <img
                        src={imagePreviewSource(ref)}
                        alt={ref.label}
                        className="max-h-40 rounded"
                      />
                      <figcaption>{ref.label}</figcaption>
                    </figure>
                  )}
                  {editor && (
                    <>
                      <button
                        disabled={busy}
                        className="min-h-12 w-full rounded bg-slate-900 px-4 text-white"
                        onClick={() =>
                          send(
                            { action: "check", id: s.id, done: !s.done },
                            "plan",
                          )
                        }
                      >
                        {s.done ? t("proof.reopen") : tr("captured")}
                      </button>
                      <details>
                        <summary>{tr("assignReference")}</summary>
                        <form
                          className="mt-2 flex flex-wrap gap-3"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const f = new FormData(e.currentTarget);
                            void send({
                              action: "shot",
                              id: s.id,
                              referenceId: f.get("reference") || null,
                              subjectId: f.get("person") || null,
                            });
                          }}
                        >
                          <label>
                            {tr("reference")}{" "}
                            <select
                              name="reference"
                              defaultValue={s.referenceId ?? ""}
                            >
                              <option value="">–</option>
                              {refs.map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            {tr("person")}{" "}
                            <select
                              name="person"
                              defaultValue={s.subjectId ?? ""}
                            >
                              <option value="">–</option>
                              {people.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name}
                                </option>
                              ))}
                            </select>
                          </label>
                          <button disabled={busy} className="underline">
                            {t("common.save")}
                          </button>
                        </form>
                      </details>
                    </>
                  )}
                </article>
              );
            })}
        </>
      ) : (
        <>
          {editor && (
            <section className="studio-panel space-y-3 p-4">
              <h2 className="text-xl font-bold">{tr("balance")}</h2>
              <p>
                {requested.length} {tr("ordered")} ·{" "}
                {requested.length - missing.length} {tr("delivered")} ·{" "}
                {missing.length} {tr("missing")}
              </p>
              {!!missing.length && (
                <details>
                  <summary>{tr("missing")}</summary>
                  <ul>
                    {missing.map((i) => (
                      <li key={i.id}>{i.filename}</li>
                    ))}
                  </ul>
                </details>
              )}
              <details>
                <summary>{tr("upload")}</summary>
                <ImageUpload
                  uploadUrl={"/api/projects/" + id + "/results/images"}
                  onSuccess={() => router.refresh()}
                />
              </details>
              {files.length > 50 && (
                <nav className="flex gap-4">
                  <button disabled={!page} onClick={() => setBatch(page - 1)}>
                    {t("plan.prev")}
                  </button>
                  {page + 1} / {Math.ceil(files.length / 50)}
                  <button
                    disabled={(page + 1) * 50 >= files.length}
                    onClick={() => setBatch(page + 1)}
                  >
                    {t("plan.next")}
                  </button>
                </nav>
              )}
              {files.length > 0 && (
                <form
                  key={page}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const links = Array.from(new FormData(e.currentTarget))
                      .filter(([, v]) => v)
                      .map(([fileId, imageId]) => ({ fileId, imageId }));
                    if (links.length) void send({ action: "versions", links });
                    else msg(tr("chooseSource"));
                  }}
                >
                  <p>{tr("matchHint")}</p>
                  {batchFiles.map((f) => (
                    <label
                      className="flex flex-wrap justify-between gap-2 border-b py-2"
                      key={f.id}
                    >
                      {f.filename}
                      <select
                        name={f.id}
                        aria-label={f.filename}
                        defaultValue={suggestions[f.id] ?? ""}
                      >
                        <option value="">{tr("skip")}</option>
                        {images.map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.filename}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                  <button
                    className="mt-3 rounded border px-3 py-2"
                    disabled={busy}
                  >
                    {tr("confirmLinks")}
                  </button>
                </form>
              )}
            </section>
          )}
          {!images.some((i) => i.versions.length) && <p>{tr("noVersions")}</p>}
          {images
            .filter((i) => i.versions.length)
            .map((im) => (
              <Versions
                key={im.id}
                im={im}
                busy={busy}
                approve={(fileId) => send({ action: "approve", fileId })}
              />
            ))}
        </>
      )}
    </div>
  );
}
