"use client";

import { useI18n } from "@/components/I18nProvider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  CalendarDays,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  Lock,
  MapPin,
  Share2,
  UserRound,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import styles from "./ProjectOverview.module.css";

type Props = {
  date: string;
  location: string;
  address: string | null;
  owner: string;
  isPublic: boolean;
  publicUrl: string;
  activity?: ReactNode;
};

export function ProjectDetails({
  date,
  location,
  address,
  owner,
  isPublic,
  publicUrl,
  activity,
}: Props) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const [url, setUrl] = useState(publicUrl);
  const [copied, setCopied] = useState<boolean | null>(null);
  const badge = (
    <span className={styles.pill} data-public={isPublic}>
      {isPublic ? <Globe aria-hidden="true" /> : <Lock aria-hidden="true" />}
      {t(isPublic ? "projectForm.public" : "projectForm.private")}
    </span>
  );
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <aside className={styles.details} data-activity={activity ? true : undefined}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={expanded}
        aria-controls="shoot-details"
        onClick={() => setExpanded(!expanded)}
      >
        {t("project.shootingDetails")} {badge}{" "}
        <ChevronDown aria-hidden="true" />
      </button>
      <div id="shoot-details" className={styles.info}>
        <h2>{t("project.shootingDetails")}</h2>
        <dl>
          <div>
            <dt>
              <CalendarDays aria-hidden="true" />
              {t("projectForm.date")}
            </dt>
            <dd>{date}</dd>
          </div>
          <div>
            <dt>
              <MapPin aria-hidden="true" />
              {t("projectForm.location")}
            </dt>
            <dd>
              {location}
              {address && (
                <span className="block text-xs text-slate-600">{address}</span>
              )}
            </dd>
          </div>
          <div>
            <dt>
              <UserRound aria-hidden="true" />
              {t("common.owner")}
            </dt>
            <dd>{owner}</dd>
          </div>
        </dl>
        <div className={styles.access}>
          <div className="flex items-center justify-between gap-2">
            <h2>{t("projectForm.projectAccess")}</h2>
            {badge}
          </div>
          <Dialog
            onOpenChange={(open) => {
              if (open) {
                setUrl(new URL(publicUrl, window.location.origin).href);
                setCopied(null);
              }
            }}
          >
            <DialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="mt-2.5 w-full border-slate-200 bg-slate-50 text-[13px] text-primary hover:text-blue-800"
              >
                <Link2 aria-hidden="true" />
                {t("overview.share")}
                <Share2 className="ml-auto" aria-hidden="true" />
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl bg-white">
              <DialogTitle>{t("overview.share")}</DialogTitle>
              <DialogDescription>
                {t(
                  isPublic
                    ? "overview.publicHint"
                    : "projectForm.publicDisabledNote",
                )}
              </DialogDescription>
              <input
                className="min-w-0 rounded-lg border bg-slate-50 p-3 text-sm"
                readOnly
                value={url}
                aria-label={t("overview.share")}
                onFocus={(event) => event.target.select()}
              />
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={copy}>
                  {copied ? (
                    <Check aria-hidden="true" />
                  ) : (
                    <Copy aria-hidden="true" />
                  )}
                  <span aria-live="polite">
                    {t(copied ? "selection.copied" : "design.copyLink")}
                  </span>
                </Button>
                <Button variant="outline" asChild>
                  <a href={url} target="_blank" rel="noreferrer">
                    <ExternalLink aria-hidden="true" />
                    {t("projectForm.open")}
                  </a>
                </Button>
              </div>
              {copied === false && (
                <p role="alert">{t("castingLaunch.copyFailed")}</p>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </div>
      {activity && <div className={styles.activity}>{activity}</div>}
    </aside>
  );
}
