"use client";

import { useI18n } from "@/components/I18nProvider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DAILY_FEE_PATTERN,
  MAX_AVAILABILITY,
  parseDailyFee,
  type ModelFields,
} from "@/lib/model-fields";

const sections = [
  {
    title: "sizes",
    fields: [
      "height",
      "bust",
      "waist",
      "hips",
      "clothingSize",
      "shoeSize",
      "hair",
      "eyes",
    ],
  },
  {
    title: "booking",
    fields: ["city", "travel", "fee", "tfp", "usage", "experience"],
  },
  { title: "links", fields: ["portfolioUrl", "instagramUrl"] },
] as const;
const cm = new Set(["height", "bust", "waist", "hips"]);
const hints = new Set(["travel", "fee", "usage", "experience"]);
type TextField = (typeof sections)[number]["fields"][number];
const limits: Partial<Record<TextField, number>> = {
  clothingSize: 30,
  shoeSize: 30,
  hair: 50,
  eyes: 50,
  city: 100,
  travel: 150,
  fee: 10,
  usage: 250,
  experience: 500,
  portfolioUrl: 500,
  instagramUrl: 500,
};

export function ModelFieldsForm({
  value,
  onChange,
  idPrefix,
  hideLinks = false,
  requireMeasurements = false,
}: {
  value: ModelFields;
  onChange: (value: ModelFields) => void;
  idPrefix: string;
  hideLinks?: boolean;
  requireMeasurements?: boolean;
}) {
  const { t } = useI18n();
  const dates = value.availability ?? [];

  return (
    <div className="space-y-6">
      {sections.map(({ title, fields }) =>
        hideLinks && title === "links" ? null : (
          <fieldset
            key={title}
            className="min-w-0 border-t border-slate-200 pt-4"
          >
            <legend className="pr-3 text-base font-semibold">
              {t("modelProfile." + title)}
            </legend>
            {title === "sizes" && (
              <p className="mb-4 text-sm text-slate-500">
                {t("modelProfile.sizesHint")}
              </p>
            )}
            <div
              className={
                title === "sizes"
                  ? "grid grid-cols-2 gap-4 min-[1200px]:grid-cols-4"
                  : "grid gap-4 sm:grid-cols-2"
              }
            >
              {fields.map((key) => {
                const id = idPrefix + "-" + key;
                const update = (next: string) =>
                  onChange({ ...value, [key]: next });
                const props = {
                  id,
                  value: value[key] ?? "",
                  maxLength: limits[key],
                  placeholder: hints.has(key)
                    ? t("modelProfile." + key + "Hint")
                    : undefined,
                };
                return (
                  <div
                    key={key}
                    className={
                      "flex min-w-0 flex-col justify-end gap-2 " +
                      (key === "usage" || key === "experience"
                        ? "sm:col-span-2"
                        : "")
                    }
                  >
                    <Label htmlFor={id} className="leading-snug text-slate-700">
                      {t("modelProfile." + key)}
                      {requireMeasurements && cm.has(key) && " *"}
                    </Label>
                    {key === "tfp" ? (
                      <select
                        id={id}
                        value={value[key] ?? ""}
                        onChange={(e) => update(e.target.value)}
                        className="h-10 w-full rounded-md border bg-white px-2 text-sm"
                      >
                        {["", "YES", "NO", "ASK"].map((option) => (
                          <option key={option} value={option}>
                            {t(
                              "modelProfile.tfpOptions." + (option || "unset"),
                            )}
                          </option>
                        ))}
                      </select>
                    ) : key === "fee" ? (
                      <div className="relative">
                        <Input
                          {...props}
                          inputMode="decimal"
                          pattern={DAILY_FEE_PATTERN}
                          title={t("modelProfile.feeFormat")}
                          aria-describedby={id + "-format"}
                          className="peer pr-10"
                          onChange={(event) => update(event.target.value)}
                        />
                        <span
                          className="pointer-events-none absolute right-3 top-2.5 text-sm text-slate-600"
                          aria-hidden="true"
                        >
                          €
                        </span>
                        <p
                          id={id + "-format"}
                          className="mt-1 hidden text-sm text-red-700 peer-invalid:block"
                        >
                          {t("modelProfile.feeFormat")}
                        </p>
                      </div>
                    ) : key === "experience" ? (
                      <Textarea
                        {...props}
                        rows={3}
                        onChange={(e) => update(e.target.value)}
                      />
                    ) : cm.has(key) ? (
                      <Input
                        {...props}
                        required={requireMeasurements}
                        inputMode="decimal"
                        maxLength={5}
                        pattern="[0-9]{1,3}([.,][0-9])?"
                        title={t("modelProfile.measureHint")}
                        onChange={(e) => update(e.target.value)}
                      />
                    ) : (
                      <Input
                        {...props}
                        type={title === "links" ? "url" : "text"}
                        onChange={(e) => update(e.target.value)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </fieldset>
        ),
      )}
      <fieldset className="min-w-0 space-y-3 border-t border-slate-200 pt-4">
        <legend className="pr-3 text-base font-semibold">
          {t("modelProfile.availability")}
        </legend>
        <p className="text-sm text-slate-600">
          {t("modelProfile.availabilityHint").replace(
            "{count}",
            String(MAX_AVAILABILITY),
          )}
        </p>
        {dates.map((range, index) => {
          const id = idPrefix + "-period-" + index;
          const reversed = !!range.to && range.to < range.from;
          function update(key: "from" | "to", next: string) {
            const availability = [...dates];
            availability[index] = { ...range, [key]: next };
            if (key === "from" && (!range.to || range.to === range.from)) {
              availability[index].to = next;
            }
            onChange({ ...value, availability });
          }

          return (
            <div
              key={id}
              className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
            >
              {(["from", "to"] as const).map((key) => (
                <div
                  key={key}
                  className="col-start-1 min-w-0 space-y-2 sm:col-start-auto"
                >
                  <Label htmlFor={id + key}>{t("modelProfile." + key)}</Label>
                  <Input
                    id={id + key}
                    type="date"
                    className="min-h-11 min-w-0"
                    required
                    value={range[key]}
                    min={(key === "to" && range.from) || "0001-01-01"}
                    max="9999-12-31"
                    aria-invalid={key === "to" && reversed}
                    aria-describedby={
                      key === "to" && reversed ? id + "-error" : undefined
                    }
                    onChange={(event) => update(key, event.target.value)}
                  />
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t("modelProfile.removePeriod").replace(
                  "{number}",
                  String(index + 1),
                )}
                onClick={() =>
                  onChange({
                    ...value,
                    availability: dates.filter((_, n) => n !== index),
                  })
                }
              >
                <Trash2 aria-hidden="true" />
              </Button>
              {reversed && (
                <p
                  id={id + "-error"}
                  role="alert"
                  className="col-span-full text-sm text-red-700"
                >
                  {t("modelProfile.invalidPeriod")}
                </p>
              )}
            </div>
          );
        })}
        <Button
          type="button"
          variant="outline"
          disabled={dates.length >= MAX_AVAILABILITY}
          onClick={() =>
            onChange({
              ...value,
              availability: [...dates, { from: "", to: "" }],
            })
          }
        >
          <Plus aria-hidden="true" />
          {t("modelProfile.addPeriod")}
        </Button>
      </fieldset>
    </div>
  );
}

export function ModelFieldsDetails({ value }: { value: ModelFields | null }) {
  const { t, locale } = useI18n();
  if (!value) return null;
  const dates = value.availability ?? [];
  const fee = parseDailyFee(value.fee);
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  const keys = sections
    .flatMap<TextField>(({ fields }) => [...fields])
    .filter(
      (key) => value[key] && key !== "instagramUrl" && key !== "portfolioUrl",
    );
  if (!keys.length && !dates.length) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
      {keys.map((key) => (
        <div
          key={key}
          className={
            key === "usage" || key === "experience" ? "col-span-2" : ""
          }
        >
          <dt className="text-xs text-slate-500">
            {t(
              (key === "city" || key === "fee"
                ? "modelFilters."
                : "modelProfile.") + key,
            )}
          </dt>
          <dd className="whitespace-pre-line break-words font-medium tabular-nums text-slate-900">
            {key === "tfp"
              ? t("modelProfile.tfpOptions." + value.tfp)
              : key === "fee" && fee !== null
                ? fee.toLocaleString(locale, {
                    style: "currency",
                    currency: "EUR",
                  })
                : value[key]}
          </dd>
        </div>
      ))}
      {dates.length > 0 && (
        <div className="col-span-2">
          <dt className="text-xs text-slate-500">
            {t("modelProfile.availability")}
          </dt>
          <dd className="font-medium tabular-nums text-slate-900">
            <ul>
              {dates.map(({ from, to }, index) => (
                <li key={index}>
                  {date(from)}
                  {from !== to && " – " + date(to)}
                </li>
              ))}
            </ul>
          </dd>
        </div>
      )}
    </dl>
  );
}
