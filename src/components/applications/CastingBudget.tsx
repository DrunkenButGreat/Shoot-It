"use client";

import { useI18n } from "@/components/I18nProvider";

export function CastingBudget({ cents }: { cents: number | null }) {
  const { t, locale } = useI18n();
  if (cents == null) return null;
  return (
    <span className="inline-block w-fit text-balance rounded-md bg-blue-50 px-3 py-1.5 text-sm font-semibold tabular-nums text-blue-900">
      {cents === 0
        ? t("castingLaunch.free")
        : t("castingLaunch.paidDetails").replace(
            "{amount}",
            (cents / 100).toLocaleString(locale, {
              style: "currency",
              currency: "EUR",
            }),
          )}
    </span>
  );
}
