"use client"

import { Check, X } from "lucide-react"
import { useI18n, useTimeZone } from "@/components/I18nProvider"

interface Slot {
  id: string
  startTime: Date
  endTime: Date
  accepted: number
  rejected: number
}

export function ScheduleTime({ date }: { date: Date }) {
  const { locale } = useI18n()
  const timeZone = useTimeZone()
  return (
    <time dateTime={date.toISOString()} className="shrink-0 tabular-nums">
      {date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", timeZone, timeZoneName: "short" })}
    </time>
  )
}

export function AppointmentPublicList({ slots }: { slots: Slot[] }) {
  const { t, locale } = useI18n()
  const timeZone = useTimeZone()
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone })
  const clock = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone, timeZoneName: "short" })
  return (
    <ul className="max-w-3xl space-y-3">
      {slots.map((slot, index) => {
        const date = day.format(slot.startTime)
        return (
          <li key={slot.id}>
            {(!index || date !== day.format(slots[index - 1].startTime)) && (
              <h3 className="mb-3 font-bold">{date}</h3>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 tabular-nums">
              {/* Node and mobile browsers can use different spaces around the dash and AM/PM. */}
              <span>{clock.formatRange(slot.startTime, slot.endTime).replace(/\s/g, " ")}</span>
              <span className="flex items-center gap-4 text-sm">
                <span className="flex items-center gap-1">
                  <Check className="h-5 w-5 text-green-700" aria-hidden="true" />
                  <span className="sr-only">{t("common.accepted")}</span> {slot.accepted}
                </span>
                <span className="flex items-center gap-1">
                  <X className="h-5 w-5 text-red-700" aria-hidden="true" />
                  <span className="sr-only">{t("common.rejected")}</span> {slot.rejected}
                </span>
              </span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
