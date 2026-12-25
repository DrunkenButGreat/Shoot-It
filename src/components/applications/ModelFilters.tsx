"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DAILY_FEE_PATTERN,
  parseDailyFee,
  type ModelFields,
} from "@/lib/model-fields";
import { modelDistances } from "@/lib/model-locations";

const empty = {
  place: "",
  center: "",
  km: "",
  heightMin: "",
  heightMax: "",
  clothingSize: "",
  hair: "",
  eyes: "",
  tfp: "",
  feeMin: "",
  feeMax: "",
  from: "",
  to: "",
};
const sorts = ["name", "city", "distance", "height", "fee"];
const selectClass =
  "h-11 min-w-0 rounded-lg border bg-white px-3 text-base text-slate-900 md:text-sm";
type Row = {
  modelData: ModelFields | null;
  name?: string | null;
  user?: { name: string | null } | null;
};

function normalize(text?: string) {
  return (text ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss");
}

function decimal(text?: string) {
  return text && /^\d+([.,]\d+)?$/.test(text)
    ? Number(text.replace(",", "."))
    : null;
}

function inRange(value: number | null, min: number | null, max: number | null) {
  return (
    (min === null || (value !== null && value >= min)) &&
    (max === null || (value !== null && value <= max))
  );
}

// Adjacent or overlapping periods may together cover the requested dates.
function available(
  periods: ModelFields["availability"],
  from: string,
  to: string,
) {
  if (!from && !to) return true;
  if (!periods?.length) return false;
  let next = Date.parse(from || to);
  const end = Date.parse(to || from);
  for (const period of [...periods].sort((a, b) =>
    a.from.localeCompare(b.from),
  )) {
    if (Date.parse(period.from) > next) return false;
    next = Math.max(next, Date.parse(period.to) + 86_400_000);
    if (next > end) return true;
  }
  return false;
}

export function useModelFilters<T extends Row>(rows: T[]) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState(empty);
  const [sort, setSort] = useState("");
  const [descending, setDescending] = useState(false);
  const [lookup, setLookup] = useState<{
    rows: T[];
    center: string;
    values: Map<T, number | null> | null;
    failed?: boolean;
  }>();
  const center = filters.center.trim();
  const current =
    lookup?.center === center && lookup.rows === rows ? lookup : null;
  const distance = (row: T) => current?.values?.get(row) ?? null;

  useEffect(() => {
    if (!center) return;
    let cancelled = false;
    const timeout = setTimeout(async () => {
      try {
        const km = await modelDistances(
          center,
          rows.map((row) => row.modelData?.city ?? ""),
        );
        if (!cancelled)
          setLookup({
            center,
            rows,
            values: km && new Map(rows.map((row, i) => [row, km[i]])),
          });
      } catch {
        if (!cancelled) setLookup({ center, rows, values: null, failed: true });
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [center, rows]);

  const count = Object.values(filters).filter((value) => value.trim()).length;
  const min = decimal(filters.heightMin),
    max = decimal(filters.heightMax);
  const low = parseDailyFee(filters.feeMin),
    high = parseDailyFee(filters.feeMax);
  const radius = decimal(filters.km);
  const place = normalize(filters.place);
  const size = normalize(filters.clothingSize);
  const hair = normalize(filters.hair);
  const eyes = normalize(filters.eyes);

  let invalid = "";
  if (
    (filters.heightMin && min === null) ||
    (filters.heightMax && max === null) ||
    (min !== null && max !== null && min > max)
  )
    invalid = "invalidHeight";
  else if (
    (filters.feeMin && low === null) ||
    (filters.feeMax && high === null) ||
    (low !== null && high !== null && low > high)
  )
    invalid = "invalidFee";
  else if (filters.to && filters.from > filters.to) invalid = "invalidDates";
  else if (filters.km && radius === null) invalid = "invalidKm";

  let geoNotice = "";
  if (!center) {
    if (radius !== null || sort === "distance") geoNotice = "needCenter";
  } else if (!current) geoNotice = "calculating";
  else if (current.failed) geoNotice = "lookupFailed";
  else if (!current.values) geoNotice = "unknownCenter";

  function matches(row: T) {
    const data = row.modelData;
    const clothing = normalize(data?.clothingSize);
    return (
      (!place || normalize(data?.city).includes(place)) &&
      inRange(distance(row), null, radius) &&
      inRange(decimal(data?.height), min, max) &&
      (!size ||
        clothing === size ||
        clothing.split(/[\s,;/–-]+/).includes(size)) &&
      (!hair || normalize(data?.hair).includes(hair)) &&
      (!eyes || normalize(data?.eyes).includes(eyes)) &&
      (!filters.tfp || data?.tfp === filters.tfp) &&
      inRange(parseDailyFee(data?.fee), low, high) &&
      available(data?.availability, filters.from, filters.to)
    );
  }

  const filtered = invalid ? [] : count ? rows.filter(matches) : [...rows];

  function sortValue(row: T) {
    switch (sort) {
      case "distance":
        return distance(row);
      case "height":
        return decimal(row.modelData?.height);
      case "fee":
        return parseDailyFee(row.modelData?.fee);
      case "city":
        return row.modelData?.city?.trim().replace(/^\d{5}\s+/, "") || null;
      default:
        return row.user?.name?.trim() || row.name?.trim() || null;
    }
  }

  if (sort) {
    const collator = new Intl.Collator(locale, {
      sensitivity: "base",
      numeric: true,
    });
    filtered.sort((a, b) => {
      const first = sortValue(a),
        second = sortValue(b);
      if (first === null || second === null)
        return Number(first === null) - Number(second === null);
      const order =
        typeof first === "number" && typeof second === "number"
          ? first - second
          : collator.compare(String(first), String(second));
      return descending ? -order : order;
    });
  }

  function field(key: keyof typeof empty, label = "modelFilters." + key) {
    const date = key === "from" || key === "to";
    const price = key.startsWith("fee");
    const numeric = price || key.startsWith("height") || key === "km";
    return (
      <label className="grid min-w-0 content-end gap-1.5 text-sm font-medium">
        {t(label)}
        <Input
          name={key}
          type={date ? "date" : "text"}
          inputMode={numeric ? "decimal" : undefined}
          pattern={price ? DAILY_FEE_PATTERN : undefined}
          placeholder={key === "center" ? t("modelFilters.example") : undefined}
          maxLength={numeric ? 10 : 100}
          value={filters[key]}
          onChange={(event) =>
            setFilters({ ...filters, [key]: event.target.value })
          }
          className="h-11 min-w-0 bg-white font-normal"
        />
      </label>
    );
  }
  const direction = t(
    descending ? "modelFilters.ascending" : "modelFilters.descending",
  );
  const controls = (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="bg-white"
        >
          <SlidersHorizontal aria-hidden="true" />
          {t("modelFilters.filters")}
          {count > 0 && ` (${count})`}
          <ChevronDown
            aria-hidden="true"
            className={open ? "rotate-180" : ""}
          />
        </Button>
        <div className="flex min-w-0 max-w-full items-center gap-2">
          <select
            aria-label={t("common.sortBy")}
            value={sort}
            className={selectClass}
            onChange={(event) => {
              const key = event.target.value;
              setSort(key);
              setDescending(false);
              if (key === "distance" && !center) setOpen(true);
            }}
          >
            <option value="">{t("modelFilters.default")}</option>
            {sorts.map((key) => (
              <option key={key} value={key}>
                {t("modelFilters." + key)}
              </option>
            ))}
          </select>
          {sort && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="shrink-0 bg-white"
              aria-label={direction}
              title={direction}
              onClick={() => setDescending(!descending)}
            >
              {descending ? (
                <ArrowDown aria-hidden="true" />
              ) : (
                <ArrowUp aria-hidden="true" />
              )}
            </Button>
          )}
        </div>
        {(count > 0 || sort) && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setFilters(empty);
              setSort("");
              setDescending(false);
            }}
          >
            {t("modelFilters.reset")}
          </Button>
        )}
      </div>
      {open && (
        <div className="studio-panel space-y-4 p-4">
          <div className="grid gap-3 md:grid-cols-3">
            {field("place")}
            {field("center")}
            {field("km")}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {field("heightMin")}
            {field("heightMax")}
            {field("clothingSize", "modelProfile.clothingSize")}
            {field("hair", "modelProfile.hair")}
            {field("eyes", "modelProfile.eyes")}
            <label className="grid min-w-0 content-end gap-1.5 text-sm font-medium">
              {t("modelProfile.tfp")}
              <select
                name="tfp"
                className={selectClass}
                value={filters.tfp}
                onChange={(event) =>
                  setFilters({ ...filters, tfp: event.target.value })
                }
              >
                <option value="">{t("design.all")}</option>
                {["YES", "NO", "ASK"].map((key) => (
                  <option key={key} value={key}>
                    {t("modelProfile.tfpOptions." + key)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {field("feeMin")}
            {field("feeMax")}
            {field("from")}
            {field("to")}
          </div>
          <p className="text-sm text-slate-600">{t("modelFilters.dateHint")}</p>
        </div>
      )}
      {(invalid || geoNotice) && (
        <p
          role="status"
          className={
            invalid || geoNotice !== "calculating"
              ? "text-sm text-red-700"
              : "text-sm text-slate-600"
          }
        >
          {t("modelFilters." + (invalid || geoNotice))}
        </p>
      )}
      {(open || center) && (
        <p className="text-xs leading-relaxed text-slate-600">
          {t("modelFilters.locationHint")}{" "}
          <a
            href="https://www.geonames.org/"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            {t("modelFilters.geo")}
          </a>
          {" · "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            {t("modelFilters.license")}
          </a>
        </p>
      )}
    </div>
  );

  return { filtered, controls, distance, active: count > 0 };
}
