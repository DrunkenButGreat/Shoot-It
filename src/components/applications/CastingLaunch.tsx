"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, ExternalLink, Megaphone } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { parseDailyFee } from "@/lib/model-fields";
import { CastingBudget } from "./CastingBudget";

interface CastingLaunchProps {
  projectId: string;
  isPublic: boolean;
  inactive: boolean;
  initialText: string | null;
  initialBudgetCents: number | null;
  initialUrl: string | null;
}

export function CastingLaunch({
  projectId,
  isPublic,
  inactive,
  initialText,
  initialBudgetCents,
  initialUrl,
}: CastingLaunchProps) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [{ text, url, budgetCents }, setCasting] = useState({
    text: initialText ?? "",
    url: initialUrl,
    budgetCents: initialBudgetCents,
  });
  const [draft, setDraft] = useState<string | null>(null);
  const [payment, setPayment] = useState<"paid" | "free" | null>(null);
  const [amount, setAmount] = useState("");
  const [touched, setTouched] = useState(false);
  const [publishProject, setPublishProject] = useState(false);
  const euros = parseDailyFee(amount.trim());
  const draftCents =
    payment === "free"
      ? 0
      : payment === "paid" && euros
        ? Math.round(euros * 100)
        : null;
  const invalidAmount = payment === "paid" && draftCents === null;
  const canPublish =
    draft?.trim() && draftCents !== null && (isPublic || publishProject);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const title = t(url ? "castingLaunch.edit" : "castingLaunch.launch");
  const field = `casting-text-${projectId}`;

  function toggle(open: boolean) {
    if (busy) return;
    setNotice("");
    setPublishProject(false);
    setPayment(
      budgetCents == null ? null : budgetCents === 0 ? "free" : "paid",
    );
    setAmount(
      budgetCents
        ? (budgetCents / 100).toLocaleString(locale, { useGrouping: false })
        : "",
    );
    setTouched(false);
    setDraft(open ? text : null);
  }

  async function update(method: "PUT" | "DELETE") {
    const ending = method === "DELETE";
    if (
      busy ||
      (ending ? !confirm(t("castingLaunch.confirmEnd")) : !canPublish)
    )
      return;
    setBusy(true);
    setNotice("");
    try {
      const result = await fetch(
        `/api/projects/${projectId}/casting`,
        ending
          ? { method }
          : {
              method,
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                text: draft?.trim(),
                budgetCents: draftCents,
                publishProject: !isPublic ? publishProject : undefined,
              }),
            },
      );
      if (!result.ok) throw new Error();
      setCasting(
        ending
          ? { text: "", url: null, budgetCents: null }
          : await result.json(),
      );
      setDraft(null);
      setNotice(ending ? "ended" : url ? "saved" : "published");
      router.refresh();
    } catch {
      setNotice(ending ? "endFailed" : "failed");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(
        new URL(url, window.location.origin).href,
      );
      setNotice("copied");
    } catch {
      setNotice("copyFailed");
    }
  }

  return (
    <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
      {url && budgetCents != null && (
        <div className="w-full sm:text-right">
          <CastingBudget cents={budgetCents} />
        </div>
      )}
      {url && (!isPublic || inactive) && (
        <p role="status" className="w-full text-sm text-amber-800">
          {t("castingLaunch.paused")}
        </p>
      )}
      {url && isPublic && !inactive && (
        <>
          <Button type="button" disabled={busy} onClick={copyLink}>
            <Copy aria-hidden="true" />
            {t("castingLaunch.copy")}
          </Button>
          <Button variant="outline" asChild>
            <a href={url} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden="true" />
              {t("castingLaunch.open")}
            </a>
          </Button>
        </>
      )}
      <Dialog open={draft !== null} onOpenChange={toggle}>
        <DialogTrigger asChild>
          <Button
            type="button"
            disabled={busy || inactive}
            variant="outline"
            size="sm"
            className="rounded-lg border-slate-200 bg-white px-2 text-xs text-primary hover:text-blue-800 sm:px-3 sm:text-[13px] [@media(pointer:coarse)]:min-h-11"
          >
            <Megaphone aria-hidden="true" />
            {title}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg bg-white sm:max-w-xl">
          <DialogHeader className="pr-6 text-left">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className="text-slate-600">
              {t("castingLaunch.visibility")}
            </DialogDescription>
          </DialogHeader>
          <form
            className="min-w-0 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void update("PUT");
            }}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={field}>{t("castingLaunch.text")} *</Label>
                <span className="text-xs tabular-nums text-slate-600">
                  {draft?.length ?? 0} / 5000
                </span>
              </div>
              <Textarea
                id={field}
                required
                maxLength={5000}
                rows={5}
                disabled={busy}
                aria-describedby={field + "-hint"}
                value={draft ?? ""}
                onChange={(event) => setDraft(event.target.value)}
                className="resize-y bg-white text-base"
              />
              <p id={field + "-hint"} className="text-sm text-slate-600">
                {t("castingLaunch.hint")}
              </p>
            </div>
            <fieldset disabled={busy} className="min-w-0 space-y-3">
              <legend className="text-sm font-medium">
                {t("castingLaunch.compensation")} *
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(["paid", "free"] as const).map((option) => (
                  <label
                    key={option}
                    className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium focus-within:ring-2 focus-within:ring-blue-600 ${payment === option ? "border-blue-600 bg-blue-50 text-blue-900" : "border-slate-300 text-slate-800"}`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={option}
                      required
                      checked={payment === option}
                      onChange={() => setPayment(option)}
                      className="h-4 w-4 shrink-0 accent-blue-700"
                    />
                    <span className="text-balance">
                      {t("castingLaunch." + option)}
                    </span>
                  </label>
                ))}
              </div>
              {payment === "paid" && (
                <div className="space-y-2">
                  <Label
                    htmlFor={field + "-budget"}
                    className="block text-balance leading-snug"
                  >
                    {t("castingLaunch.budget")} *
                  </Label>
                  <Input
                    id={field + "-budget"}
                    required
                    inputMode="decimal"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    onBlur={() => setTouched(true)}
                    aria-invalid={touched && invalidAmount}
                    aria-describedby={
                      touched && invalidAmount
                        ? field + "-budget-error"
                        : undefined
                    }
                    className="h-11 bg-white tabular-nums"
                  />
                  {touched && invalidAmount && (
                    <p
                      id={field + "-budget-error"}
                      role="alert"
                      className="text-sm text-red-700"
                    >
                      {t("castingLaunch.invalidBudget")}
                    </p>
                  )}
                </div>
              )}
            </fieldset>
            {!isPublic && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
                <p id={field + "-warning"}>{t("castingLaunch.warning")}</p>
                <label className="mt-2 flex min-h-11 cursor-pointer items-start gap-3 py-1 font-semibold">
                  <input
                    type="checkbox"
                    required
                    checked={publishProject}
                    disabled={busy}
                    aria-describedby={field + "-warning"}
                    onChange={(event) =>
                      setPublishProject(event.target.checked)
                    }
                    className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
                  />
                  {t("castingLaunch.confirmPublish")}
                </label>
              </div>
            )}
            {notice === "failed" && (
              <p role="alert" className="text-sm text-red-700">
                {t("castingLaunch.failed")}
              </p>
            )}
            <DialogFooter className="gap-2 sm:space-x-0">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => toggle(false)}
              >
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={busy || !canPublish}>
                {t(
                  busy
                    ? "common.saving"
                    : url
                      ? "common.saveChanges"
                      : "castingLaunch.publish",
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {url && (
        <Button
          type="button"
          variant="ghost"
          className="text-red-700 hover:bg-red-50 hover:text-red-800"
          disabled={busy}
          onClick={() => update("DELETE")}
        >
          {t(busy && draft === null ? "common.updating" : "castingLaunch.end")}
        </Button>
      )}
      {notice && draft === null && (
        <p
          role="status"
          className={`w-full text-sm ${notice === "endFailed" ? "text-red-700" : "text-slate-700"}`}
        >
          {t("castingLaunch." + notice)}
        </p>
      )}
      {notice === "copyFailed" && url && isPublic && !inactive && (
        <Input
          readOnly
          aria-label={t("castingLaunch.link")}
          className="h-11 bg-white"
          value={new URL(url, window.location.origin).href}
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </div>
  );
}
