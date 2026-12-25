"use client";

import { useI18n } from "@/components/I18nProvider";
import { ModelFieldsDetails } from "@/components/auth/ModelFieldsForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CastingApplication, ModelListItem } from "@/lib/model-list";
import { Ban, ExternalLink, Mail, Phone, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type CastingImages = ModelListItem["images"];
const portrait = (images: CastingImages) =>
  images.find((image) => image.isPola) ?? images[0];

export function CastingPortrait({
  images,
  name,
}: {
  images: CastingImages;
  name: string;
}) {
  const image = portrait(images);
  const [unavailable, setUnavailable] = useState<string>();
  const source = image?.thumbnail || image?.path;
  return (
    <span
      aria-hidden="true"
      className="flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-lg bg-slate-100 font-semibold text-slate-500"
    >
      {source && unavailable !== source ? (
        <img
          src={source}
          alt=""
          loading="lazy"
          onError={() => setUnavailable(source)}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        name.slice(0, 1).toUpperCase()
      )}
    </span>
  );
}

function portfolioLink(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function ProfileLinks({ row }: { row: CastingApplication | ModelListItem }) {
  const { t } = useI18n();
  const portfolio = portfolioLink(row.portfolioUrl);
  const instagram = row.instagramUrl
    ?.trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .match(/^[a-zA-Z0-9._]+(?=[/?#]|$)/)?.[0];

  if (!portfolio && !instagram) return null;
  return (
    <div className="flex flex-wrap gap-4 text-sm text-blue-700">
      {portfolio && (
        <a
          href={portfolio}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1 hover:underline"
        >
          {t("applications.viewPortfolio")}
          <ExternalLink aria-hidden="true" className="h-3 w-3" />
        </a>
      )}
      {instagram && (
        <a
          href={`https://www.instagram.com/${encodeURIComponent(instagram)}/`}
          target="_blank"
          rel="noreferrer"
          className="break-all hover:underline"
        >
          @{instagram}
        </a>
      )}
    </div>
  );
}

const statusColors = {
  PENDING: "border-yellow-200 bg-yellow-50 text-yellow-800",
  ACCEPTED: "border-green-200 bg-green-50 text-green-800",
  REJECTED: "border-red-200 bg-red-50 text-red-800",
  WITHDRAWN: "border-slate-200 bg-slate-50 text-slate-700",
};

interface CastingCardProps {
  row: CastingApplication | ModelListItem;
  projectId?: string;
  categoryLabel: string;
  name: string;
  email: string | null;
}

export function CastingCard({
  row,
  projectId,
  categoryLabel,
  name,
  email,
}: CastingCardProps) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failedId, setFailedId] = useState<string>();
  const application = "status" in row ? row : null;
  const entry =
    "listEntry" in row ? row.listEntry : row.kind === "DIRECTORY" ? null : row;
  const contact = "user" in row ? row.user : row;
  const phone = contact?.phone?.trim();
  const dial = phone?.replace(/[\s()/.\-]/g, "");
  const favorite = entry?.kind === "FAVORITE";
  const blocked = entry?.kind === "BLOCKED";
  const canList =
    entry || (application?.status !== "WITHDRAWN" && (row.userId || email));
  const cover = portrait(row.images);
  const extraImages = row.images.filter((image) => image !== cover);

  function mutate(
    url: string,
    method: "DELETE" | "POST" | "PATCH",
    body?: object,
  ) {
    setFailedId(undefined);
    startTransition(async () => {
      try {
        const response = await fetch(url, {
          method,
          headers: body && { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!response.ok) throw new Error();
        startTransition(() => router.refresh());
      } catch {
        setFailedId(row.id);
      }
    });
  }

  function updateList(kind: "FAVORITE" | "BLOCKED") {
    if (entry?.kind === kind) {
      mutate(`/api/user/model-list/${entry.id}`, "DELETE");
      return;
    }
    if (kind === "BLOCKED") {
      const message = t(
        favorite ? "casting.blockFavoriteConfirm" : "casting.blockConfirm",
      );
      if (!confirm(message.replace("{name}", () => name))) return;
    }
    const source = entry
      ? { entryId: entry.id }
      : "applicationId" in row && !row.applicationId
        ? { modelId: row.userId }
        : { applicationId: row.id };
    mutate("/api/user/model-list", "POST", { ...source, kind });
  }

  function updateApplication(status: "ACCEPTED" | "REJECTED" | "DELETE") {
    const url = `/api/projects/${projectId}/applications/${row.id}`;
    if (status === "DELETE") {
      if (confirm(t("common.deleteConfirm"))) mutate(url, "DELETE");
    } else {
      mutate(url, "PATCH", { status });
    }
  }

  return (
    <article
      id="casting-details"
      className="studio-panel min-w-0 space-y-5 p-4 sm:p-5"
      aria-busy={pending}
    >
      <div className="grid items-start gap-5 sm:grid-cols-[minmax(0,38%)_minmax(0,1fr)]">
        <div className="mx-auto w-full max-w-[340px] space-y-3 text-5xl">
          {cover ? (
            <a
              href={cover.path}
              target="_blank"
              rel="noreferrer"
              className="block rounded-lg"
              aria-label={`${t("design.preview")} · ${name}`}
            >
              <CastingPortrait images={row.images} name={name} />
            </a>
          ) : (
            <CastingPortrait images={row.images} name={name} />
          )}
          {extraImages.length > 0 && (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(52px,1fr))] gap-2">
              {extraImages.map((image, index) => (
                <a
                  key={image.id}
                  href={image.path}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${t("design.preview")} · ${name} · ${index + 2}`}
                >
                  <img
                    src={image.thumbnail || image.path}
                    alt=""
                    loading="lazy"
                    className="aspect-[4/5] w-full rounded-md object-cover object-top"
                  />
                </a>
              ))}
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-4 [overflow-wrap:anywhere]">
          <div aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-slate-950">{name}</h2>
              {application && (
                <Badge
                  variant="outline"
                  className={statusColors[application.status]}
                >
                  {categoryLabel}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {application
                ? [
                    application.role,
                    `${t("applications.applicationDate")} ${new Date(application.createdAt).toLocaleDateString(locale)}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : "kind" in row && row.kind === "DIRECTORY"
                  ? t(row.applicationId ? "directory.own" : "directory.shared")
                  : t(row.userId ? "casting.byProfile" : "casting.byEmail")}
            </p>
          </div>
          <ModelFieldsDetails value={row.modelData} />
          {email && (
            <a
              className="flex w-fit max-w-full items-center gap-2 text-sm text-blue-700 hover:underline"
              href={`mailto:${encodeURIComponent(email).replace(/%40/g, "@")}`}
            >
              <Mail aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>{email}</span>
            </a>
          )}
          {phone && (
            <div className="flex items-center gap-2 text-sm">
              <Phone aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span className="sr-only">{t("casting.phone")} </span>
              {dial && /^\+?\d+$/.test(dial) ? (
                <a
                  className="text-blue-700 hover:underline"
                  href={`tel:${dial}`}
                >
                  {phone}
                </a>
              ) : (
                phone
              )}
            </div>
          )}
          <ProfileLinks row={row} />
          {canList && (
            <div className="flex flex-wrap gap-2">
              {!blocked && (
                <Button
                  variant="outline"
                  disabled={pending}
                  onClick={() => updateList("FAVORITE")}
                  className="h-auto min-h-11 whitespace-normal bg-white"
                >
                  <Star
                    aria-hidden="true"
                    className={favorite ? "fill-amber-400 text-amber-700" : ""}
                  />
                  {t(favorite ? "common.unfavorite" : "casting.addFavorite")}
                </Button>
              )}
              <Button
                variant="ghost"
                disabled={pending}
                onClick={() => updateList("BLOCKED")}
                className="h-auto min-h-11 whitespace-normal text-red-700 hover:bg-red-50 hover:text-red-800"
              >
                <Ban aria-hidden="true" />
                {t(blocked ? "casting.unblock" : "casting.block")}
              </Button>
            </div>
          )}
        </div>
      </div>
      {contact?.bio && (
        <section>
          <h3 className="mb-1 text-sm font-semibold">{t("casting.bio")}</h3>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600 [overflow-wrap:anywhere]">
            {contact.bio}
          </p>
        </section>
      )}
      {application?.message && (
        <section>
          <h3 className="mb-1 text-sm font-semibold">
            {t("applications.message")}
          </h3>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600 [overflow-wrap:anywhere]">
            {application.message}
          </p>
        </section>
      )}
      {pending && (
        <p role="status" className="text-sm text-slate-600">
          {t("common.saving")}
        </p>
      )}
      {failedId === row.id && (
        <p role="alert" className="text-sm text-red-700">
          {t("casting.updateFailed")}
        </p>
      )}
      {application && (
        <div className="flex flex-wrap gap-2 border-t pt-4">
          {["PENDING", "REJECTED"].includes(application.status) && (
            <Button
              className="flex-1"
              disabled={pending}
              onClick={() => updateApplication("ACCEPTED")}
            >
              {t("applications.accept")}
            </Button>
          )}
          {["PENDING", "ACCEPTED"].includes(application.status) && (
            <Button
              variant="outline"
              className="flex-1"
              disabled={pending}
              onClick={() => updateApplication("REJECTED")}
            >
              {t("applications.reject")}
            </Button>
          )}
          {application.status !== "PENDING" && (
            <Button
              variant="ghost"
              className="text-red-700"
              disabled={pending}
              onClick={() => updateApplication("DELETE")}
            >
              {t("applications.delete")}
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
