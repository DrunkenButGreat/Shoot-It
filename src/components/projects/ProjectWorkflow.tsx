"use client";

import { useI18n } from "@/components/I18nProvider";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FilePenLine,
  Folder,
  Images,
  UserRoundSearch,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import styles from "./ProjectOverview.module.css";

type Props = {
  projectId: string;
  shootStarted: boolean;
  selectionCount: number;
  previews: string[];
  resultCount: number;
  appointmentCount?: number;
  participantCount: number;
  contractCount: number;
  pendingApplications?: number;
  casting?: ReactNode;
};

const phases = ["plan", "shoot", "select", "deliver"] as const;

export function ProjectWorkflow({
  projectId,
  shootStarted,
  selectionCount,
  previews,
  resultCount,
  appointmentCount,
  participantCount,
  contractCount,
  pendingApplications,
  casting,
}: Props) {
  const { t, locale } = useI18n();
  const phase = useSearchParams().get("phase");
  const selected = phases.find((key) => key === phase);
  const suggested = resultCount
    ? "deliver"
    : selectionCount
      ? "select"
      : shootStarted
        ? "shoot"
        : "plan";
  const current = phases.indexOf(selected ?? suggested);
  const base = `/project/${projectId}`;
  function choosePhase(key: string) {
    const url = new URL(window.location.href);
    url.searchParams.set("phase", key);
    window.history.replaceState(null, "", url);
  }

  function count(key: string, value: number, singular: string) {
    return value === 1
      ? t("overview." + singular)
      : t(key).replace("{count}", value.toLocaleString(locale));
  }

  function entry(path: string, Icon: LucideIcon, label: string, hint: string) {
    return (
      <Link href={`${base}/${path}`} prefetch={false} className={styles.entry}>
        <Icon aria-hidden="true" />
        <span>
          <strong>{t(label)}</strong>
          <small>{hint}</small>
        </span>
        <ChevronRight aria-hidden="true" />
      </Link>
    );
  }

  const content = {
    plan: (
      <>
        {entry("plan", ClipboardList, "plan.title", t("overview.planHint"))}
        {entry(
          "moodboard",
          Images,
          "project.moodboard",
          t("overview.moodHint"),
        )}
        {appointmentCount !== undefined &&
          entry(
            "appointments",
            CalendarDays,
            "project.appointments",
            count("overview.appointments", appointmentCount, "oneAppointment"),
          )}
      </>
    ),
    shoot: (
      <>
        {entry(
          "callsheet",
          CalendarClock,
          "project.callsheet",
          t("overview.callHint"),
        )}
        {entry(
          "production?tab=set",
          Camera,
          "studio.set",
          t("overview.setHint"),
        )}
      </>
    ),
    select: (
      <Link href={base + "/selection"} prefetch={false} className={styles.pick}>
        <span className={styles.strip}>
          {previews.length ? (
            previews.map((src, index) => <img key={index} src={src} alt="" />)
          ) : (
            <Images aria-hidden="true" />
          )}
        </span>
        <strong>
          {selectionCount
            ? count("project.imagesCount", selectionCount, "oneImage")
            : t("common.noImages")}
        </strong>
        <span className={styles.go}>
          {t("overview.openSelection")} <ArrowRight aria-hidden="true" />
        </span>
      </Link>
    ),
    deliver: (
      <>
        {entry(
          "production?tab=delivery",
          BadgeCheck,
          "studio.delivery",
          t("overview.approvalHint"),
        )}
        {entry("results", Folder, "project.results", t("overview.resultsHint"))}
      </>
    ),
  };

  return (
    <>
      <section className={styles.phases} aria-label={t("overview.phases")}>
        {phases.map((key, index) => (
          <section
            className={styles.phase}
            data-current={index === current}
            key={key}
          >
            <h2>
              <button
                type="button"
                className={styles.step}
                aria-pressed={index === current}
                aria-controls={`phase-${key}`}
                onClick={() => choosePhase(key)}
              >
                <span
                  className={styles.disc}
                  data-done={index < current}
                  aria-hidden="true"
                >
                  {index < current ? <Check /> : index + 1}
                </span>
                {t("overview." + key)}
                {index === current && (
                  <span className={styles.pill}>{t("overview.current")}</span>
                )}
                {index < phases.length - 1 && (
                  <span className={styles.flow} aria-hidden="true" />
                )}
                <ChevronDown className={styles.fold} aria-hidden="true" />
              </button>
            </h2>
            <div className={styles.work} id={`phase-${key}`}>
              {content[key]}
            </div>
          </section>
        ))}
      </section>
      <section className={styles.team}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2>{t("overview.team")}</h2>
          {casting}
        </div>
        <div className={styles.people}>
          {pendingApplications !== undefined &&
            entry(
              "applications",
              UserRoundSearch,
              "overview.applications",
              pendingApplications
                ? t("overview.open").replace(
                    "{count}",
                    pendingApplications.toLocaleString(locale),
                  )
                : t("overview.noneOpen"),
            )}
          {entry(
            "participants",
            UsersRound,
            "project.participants",
            count("project.people", participantCount, "onePerson"),
          )}
          {entry(
            "contracts",
            FilePenLine,
            "project.contracts",
            count("project.contractsCount", contractCount, "oneContract"),
          )}
        </div>
      </section>
    </>
  );
}
