"use client";

import { Camera, UserRound } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import type { ProfileType } from "@prisma/client";

export function ProfileTypePicker({
  value,
  onChange,
  disabled,
}: {
  value: ProfileType;
  onChange: (choice: ProfileType) => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-2 text-sm font-medium text-slate-700">
        {t("modelProfile.type")}
      </legend>
      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
        {(["STUDIO", "MODEL"] as const).map((type) => {
          const Icon = type === "MODEL" ? UserRound : Camera;
          return (
            <label
              key={type}
              className={
                "flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 text-sm font-medium focus-within:ring-2 focus-within:ring-blue-600 " +
                (value === type
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-600")
              }
            >
              <input
                type="radio"
                name="profileType"
                value={type}
                className="sr-only"
                checked={value === type}
                onChange={() => onChange(type)}
              />
              <Icon aria-hidden className="h-4 w-4" />
              {t("modelProfile." + type)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
