"use client";

import { useI18n } from "@/components/I18nProvider";

export function CastingBudget({ cents, inline = false }: { cents: number | null; inline?: boolean }) {
  const { t, locale } = useI18n();
  if (cents == null) return null;
  const amount = (cents / 100).toLocaleString(locale, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: inline && cents % 100 === 0 ? 0 : 2,
  });
  if (inline) {
    const [before, after] = t("castingLaunch.paidDetails").split("{amount}");
    return cents === 0 ? <span>{t("castingLaunch.free")}</span> : (
      <span>{before}<strong>{amount}</strong>{after}</span>
    );
  }
  return (
    <span className="inline-block w-fit text-balance rounded-md bg-blue-50 px-3 py-1.5 text-sm font-semibold tabular-nums text-blue-900">
      {cents === 0
        ? t("castingLaunch.free")
        : t("castingLaunch.paidDetails").replace("{amount}", amount)}
    </span>
  );
}
