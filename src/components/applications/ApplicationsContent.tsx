"use client";

import { useI18n } from "@/components/I18nProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CastingApplication, ModelListItem } from "@/lib/model-list";
import { Ban, Search, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useModelFilters } from "./ModelFilters";
import { CastingCard, CastingPortrait } from "./CastingCard";

type Row = CastingApplication | ModelListItem;

export function ApplicationsContent({
  projectId,
  applications,
}: {
  projectId: string;
  applications: CastingApplication[];
}) {
  const { t } = useI18n();
  return (
    <main className="mx-auto max-w-[1500px] space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="studio-page-title">
            {t("applications.manageApplications")}
          </h1>
          <p className="studio-page-subtitle">
            {t("applications.retentionNote")}
          </p>
        </div>
        <Button asChild variant="outline" className="bg-white">
          <Link href="/dashboard/models">
            <Star aria-hidden="true" />
            {t("casting.title")}
          </Link>
        </Button>
      </div>
      <CastingList rows={applications} projectId={projectId} />
    </main>
  );
}

export function ModelListContent({ entries }: { entries: ModelListItem[] }) {
  const filters = useModelFilters(entries);
  return <CastingList rows={filters.filtered} filters={filters} />;
}

function CastingList({
  rows,
  projectId,
  filters,
}: {
  rows: Row[];
  projectId?: string;
  filters?: ReturnType<typeof useModelFilters<ModelListItem>>;
}) {
  const { locale, t } = useI18n();
  const tabs = projectId
    ? ["PENDING", "ACCEPTED", "REJECTED", "WITHDRAWN"]
    : ["ALL", "FAVORITE", "BLOCKED"];
  const [tab, setTab] = useState(tabs[0]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  function label(key: string) {
    if (key === "ALL") return t("directory.all");
    if (key === "FAVORITE") return t("casting.favorites");
    if (key === "BLOCKED") return t("casting.blocked");
    return t(`applications.${key.toLowerCase()}`);
  }

  const matchesTab = (row: Row, key: string) => {
    if ("status" in row) return row.status === key;
    return key === "ALL"
      ? row.kind !== "BLOCKED" && Boolean(row.email || row.name)
      : row.kind === key;
  };
  const search = query.trim().toLocaleLowerCase(locale);
  const matches = rows
    .filter((row) => matchesTab(row, tab))
    .map((row) => {
      const user = "user" in row ? row.user : null;
      const email = user?.email || row.email;
      const name =
        user?.name ||
        row.name ||
        email ||
        t(row.userId ? "directory.closed" : "casting.noName");
      return { row, name, email };
    })
    .filter(({ row, name, email }) =>
      [name, email, row.modelData?.city].some((value) =>
        value?.toLocaleLowerCase(locale).includes(search),
      ),
    );
  const current =
    matches.find(({ row }) => row.id === selectedId) ?? matches[0];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b">
        <div
          className={`grid w-full gap-1 sm:flex sm:w-auto sm:gap-2 ${projectId ? "grid-cols-2" : "grid-cols-3"}`}
        >
          {tabs.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => {
                setTab(key);
                setSelectedId(null);
              }}
              className={`flex flex-wrap items-center justify-center gap-1.5 border-b-2 py-3 text-xs focus-visible:ring-inset sm:px-3 sm:text-sm ${tab === key ? "border-blue-600 font-medium text-blue-700" : "border-transparent text-slate-600 hover:text-slate-950"}`}
            >
              {label(key)}
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs tabular-nums">
                {rows.filter((row) => matchesTab(row, key)).length}
              </span>
            </button>
          ))}
        </div>
        <label className="relative mb-2 w-full sm:w-64">
          <Search
            aria-hidden="true"
            className="absolute left-3 top-3 h-4 w-4 text-slate-400"
          />
          <span className="sr-only">{t("casting.search")}</span>
          <Input
            type="search"
            className="pl-9"
            placeholder={t("casting.search")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      {filters?.controls}
      {!current ? (
        <div
          role="status"
          className="studio-panel p-10 text-center text-sm text-slate-600"
        >
          {search || filters?.active
            ? t("common.noResults")
            : projectId
              ? t("applications.noApplications")
              : tab === "ALL"
                ? t("directory.empty")
                : tab === "FAVORITE"
                  ? t("casting.noFavorites")
                  : t("casting.noBlocked")}
        </div>
      ) : (
        <div className="grid min-w-0 items-start gap-5 md:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[310px_minmax(0,1fr)]">
          <div className="flex min-w-0 snap-x gap-2 overflow-auto pb-2 md:grid md:max-h-[calc(100vh-15rem)] md:min-h-32 md:grid-cols-1 md:pr-1">
            {matches.map(({ row, name }) => {
              const selected = row.id === current.row.id;
              const kind = "listEntry" in row ? row.listEntry?.kind : row.kind;
              const { height, bust, waist, hips, city } = row.modelData ?? {};
              const km = "kind" in row ? filters?.distance(row) : null;
              return (
                <button
                  key={row.id}
                  type="button"
                  aria-pressed={selected}
                  aria-controls="casting-details"
                  onClick={() => setSelectedId(row.id)}
                  className={`flex w-[min(90%,275px)] shrink-0 snap-start items-center gap-3 rounded-lg border p-2 text-left focus-visible:ring-inset md:w-full ${selected ? "border-blue-500 bg-blue-50" : "border-slate-200 bg-white hover:border-slate-400"}`}
                >
                  <span className="w-16 shrink-0 xl:w-20">
                    <CastingPortrait images={row.images} name={name} />
                  </span>
                  <span className="min-w-0 flex-1 space-y-0.5 text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <strong className="truncate text-sm text-slate-950">
                        {name}
                      </strong>
                      {kind === "FAVORITE" && (
                        <Star
                          aria-label={t("common.favorite")}
                          role="img"
                          className="h-4 w-4 shrink-0 fill-amber-400 text-amber-700"
                        />
                      )}
                      {kind === "BLOCKED" && (
                        <Ban
                          aria-label={t("casting.blocked")}
                          role="img"
                          className="h-4 w-4 shrink-0 text-red-700"
                        />
                      )}
                    </span>
                    <span className="block truncate">
                      {[height && `${height} cm`, city]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    {km != null && (
                      <span className="block tabular-nums">
                        {km.toLocaleString(locale, {
                          maximumFractionDigits: 1,
                        })}{" "}
                        km
                      </span>
                    )}
                    {(bust || waist || hips) && (
                      <span
                        className="block tabular-nums"
                        title={t("casting.measurements")}
                      >
                        <span className="sr-only">
                          {t("casting.measurements")}{" "}
                        </span>
                        {[bust, waist, hips]
                          .map((value) => value || "–")
                          .join(" / ")}{" "}
                        cm
                      </span>
                    )}
                    {"status" in row && (
                      <span className="block truncate">
                        {[
                          row.role,
                          new Date(row.createdAt).toLocaleDateString(locale),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <CastingCard
            {...current}
            projectId={projectId}
            categoryLabel={label(tab)}
          />
        </div>
      )}
    </>
  );
}
