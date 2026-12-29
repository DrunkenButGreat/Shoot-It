"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowRight, CheckCircle2, ExternalLink, Loader2, RefreshCw } from "lucide-react"
import { useI18n } from "@/components/I18nProvider"
import { ModelFieldsDetails, ModelFieldsForm } from "@/components/auth/ModelFieldsForm"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { hasRequiredMeasurements, isModelRole, type ModelFields } from "@/lib/model-fields"
import type { OwnProfile } from "@/lib/user-profile"
import { ApplicationPhotos, type PhotoSelection } from "./ApplicationPhotos"

interface ApplicationFormProps {
  projectId: string
  projectName: string
  maxImages?: number
  siteKey?: string
  castingCode?: string
  loginHref: string
  className: string
  initialData?: { name?: string; email?: string }
}

const emptyPhotos: PhotoSelection = { pola: null, additional: [] }

async function captchaToken(siteKey?: string) {
  const { grecaptcha } = window as Window & {
    grecaptcha?: { execute: (key: string, params: { action: string }) => Promise<string> }
  }
  if (!siteKey || !grecaptcha) return ""
  return grecaptcha.execute(siteKey, { action: "application" }).catch(() => "")
}

export function ApplicationForm({ projectId, projectName, initialData, siteKey, castingCode, loginHref, className, maxImages = 10 }: ApplicationFormProps) {
  const { t } = useI18n()
  const signedIn = !!initialData?.email
  const [open, setOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [profile, setProfile] = useState<OwnProfile | null>(null)
  const [model, setModel] = useState(!signedIn)
  const [fields, setFields] = useState<ModelFields>({})
  const [photos, setPhotos] = useState<PhotoSelection>(emptyPhotos)
  const [otherPhotos, setOtherPhotos] = useState<PhotoSelection>(emptyPhotos)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const [revision, setRevision] = useState(0)
  const liveProfile = model && profile?.profileType === "MODEL"
  const primary = liveProfile && profile.modelImages.find(image => image.kind === "POLA" && image.isPrimary)
  const missingMeasurements = liveProfile && !hasRequiredMeasurements(profile.modelData)
  const incomplete = liveProfile && (!primary || missingMeasurements)
  const loginRequired = !signedIn && !siteKey

  useEffect(() => {
    if (!open) return
    if (!signedIn) {
      if (siteKey && !document.getElementById("application-recaptcha")) {
        const script = document.createElement("script")
        script.id = "application-recaptcha"
        script.src = `https://www.google.com/recaptcha/api.js?render=${siteKey}`
        script.async = true
        document.body.appendChild(script)
      }
      return
    }
    const controller = new AbortController()
    async function prefill() {
      try {
        const response = await fetch("/api/user/profile", { cache: "no-store", signal: controller.signal })
        if (!response.ok) throw new Error()
        const data: OwnProfile = await response.json()
        if (controller.signal.aborted) return
        setModel(!!castingCode || data.profileType === "MODEL")
        setProfile(data)
      } catch {
        if (!controller.signal.aborted) setError("profileError")
      }
    }
    prefill()
    return () => controller.abort()
  }, [open, signedIn, revision, siteKey, castingCode])

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  function changeDialog(next: boolean) {
    if (sending) return
    setOpen(next)
    if (!next) {
      setError(null)
      setProfile(null)
      setSuccess(false)
      setFields({})
      setModel(!signedIn)
      setPhotos(emptyPhotos)
      setOtherPhotos(emptyPhotos)
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    const form = new FormData(event.currentTarget)
    if (castingCode !== undefined) form.set("castingCode", castingCode)
    if (model) {
      form.set("role", "Model")
      if (liveProfile) {
        if (incomplete) return
        form.set("usesModelProfile", "true")
      } else {
        if (!photos.pola) return setError("polaRequired")
        if (!hasRequiredMeasurements(fields)) return setError("measurementsRequired")
        form.set("modelData", JSON.stringify(fields))
        form.set("pola", photos.pola)
      }
    } else if (isModelRole(String(form.get("role")))) {
      return setError("useModel")
    }
    for (const photo of (model ? photos : otherPhotos).additional) {
      form.append("images", photo)
    }

    setSending(true)
    setError(null)
    try {
      if (!signedIn) {
        const token = await captchaToken(siteKey)
        if (!token) return setError("captcha")
        form.set("recaptchaToken", token)
      }
      const response = await fetch(`/api/projects/${projectId}/applications`, { method: "POST", body: form })
      if (response.ok) setSuccess(true)
      else setError((await response.json()).error || "submitError")
    } catch {
      setError("submitError")
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeDialog}>
      <DialogTrigger asChild>
        <Button className={className}>
          {t(castingCode ? "publicProject.apply" : "applications.applyNow")}
          <ArrowRight aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1rem)] overflow-y-auto rounded-xl bg-white p-4 [overflow-wrap:anywhere] sm:max-w-2xl sm:p-6 [&>button]:right-1 [&>button]:top-1 [&>button]:p-3.5 [&_input]:text-base [&_textarea]:text-base">
        <DialogHeader className="pr-6">
          {success && <CheckCircle2 className="mb-2 h-10 w-10 text-green-600" aria-hidden="true" />}
          <DialogTitle>{success ? t("applications.successTitle") : `${t("applications.applyFor")} ${projectName}`}</DialogTitle>
          <DialogDescription>
            {success ? t("modelApply.received") : t(loginRequired ? "modelApply.unavailable" : "applications.formDescription")}
          </DialogDescription>
        </DialogHeader>
        {success ? (
          <Button type="button" onClick={() => changeDialog(false)}>{t("common.close")}</Button>
        ) : loginRequired ? (
          <Button asChild><a href={loginHref}>{t("auth.signIn")}</a></Button>
        ) : signedIn && !profile ? (
          <p role="status">{t(error ? "modelApply.profileError" : "auth.loadingProfile")}</p>
        ) : (
          <form onSubmit={submit} className="min-w-0 space-y-4">
            {!signedIn && (
              <a className="inline-flex min-h-11 items-center font-semibold text-blue-700 underline" href={loginHref}>
                {t("directory.login")}
              </a>
            )}
            <fieldset disabled={sending} className="min-w-0 space-y-5 [&_input:not([type=radio])]:min-h-11">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="apply-name">{t("applications.name")} *</Label>
                  <Input id="apply-name" name="name" required maxLength={100} autoComplete="name"
                    className="read-only:bg-slate-50" readOnly={!!profile?.name} defaultValue={profile?.name || initialData?.name || ""} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apply-email">{t("applications.email")} *</Label>
                  <Input id="apply-email" name="email" type="email" required maxLength={320} autoComplete="email"
                    className="read-only:bg-slate-50" readOnly={signedIn} defaultValue={profile?.email || initialData?.email || ""} />
                </div>
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-medium">{t("applications.role")}</legend>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                  {[true, false].map(choice => (
                    <label key={String(choice)} className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg p-2 text-sm font-medium ${model === choice ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"}`}>
                      <input type="radio" name="applyAs" checked={model === choice}
                        onChange={() => { setModel(choice); setError(null) }} />
                      {t(choice ? "modelApply.model" : "modelApply.other")}
                    </label>
                  ))}
                </div>
                {!model && (
                  <div className="mt-3 space-y-2">
                    <Label htmlFor="apply-role">{t("applications.role")} *</Label>
                    <Input id="apply-role" name="role" required maxLength={100} placeholder={t("modelApply.otherPlaceholder")} />
                  </div>
                )}
              </fieldset>

              {liveProfile && (
                <section className="space-y-4 rounded-xl border bg-slate-50 p-4">
                  <h3 className="font-semibold">{t("modelApply.profile")}</h3>
                  <p className="text-sm leading-5 text-slate-600">{t("modelApply.visibility")}</p>
                  {incomplete && (
                    <div className="space-y-1 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="status">
                      {!primary && <p>{t("modelApply.profilePolaRequired")}</p>}
                      {missingMeasurements && <p>{t("modelApply.profileMeasurementsRequired")}</p>}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <Button type="button" variant="outline" asChild className="bg-white">
                      <a href="/dashboard/profile" target="_blank" rel="noreferrer">
                        <ExternalLink aria-hidden="true" />{t("modelApply.editProfile")}
                      </a>
                    </Button>
                    <Button type="button" variant="ghost"
                      onClick={() => { setError(null); setRevision(value => value + 1) }}>
                      <RefreshCw aria-hidden="true" />{t("modelApply.reload")}
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {[...profile.modelImages].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)).map(image => (
                      <div key={image.id} className={image.isPrimary ? "col-span-2 row-span-2" : ""}>
                        <img src={image.thumbnail || image.path} className="aspect-[4/5] w-full rounded-lg object-cover object-top"
                          alt={t(image.isPrimary ? "modelApply.main" : image.kind === "POLA" ? "modelApply.polaAlt" : "modelApply.current")} />
                      </div>
                    ))}
                  </div>
                  {profile.phone && <p className="break-words text-sm">{t("auth.phoneNumber")} · {profile.phone}</p>}
                  {profile.bio && <p className="whitespace-pre-line break-words text-sm">{profile.bio}</p>}
                  <ModelFieldsDetails value={profile.modelData} />
                  {(["portfolioUrl", "instagramUrl"] as const).map(key => {
                    const value = profile.modelData?.[key]
                    return value ? <p key={key} className="text-sm">
                      {t(`applications.${key}`)} · <a href={value} className="text-blue-700 underline" target="_blank" rel="noreferrer">{value}</a>
                    </p> : null
                  })}
                </section>
              )}
              <ApplicationPhotos model={model} profile={liveProfile} maxImages={maxImages}
                value={model ? photos : otherPhotos} onChange={model ? setPhotos : setOtherPhotos} onError={setError} />
              {model && !liveProfile && <ModelFieldsForm requireMeasurements hideLinks value={fields} onChange={setFields} idPrefix="apply-model" />}

              {!liveProfile && <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="apply-portfolio">{t("applications.portfolioUrl")}</Label>
                  <Input id="apply-portfolio" name="portfolioUrl" type="url" maxLength={2048}
                    placeholder="https://…" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apply-instagram">{t("applications.instagramUrl")}</Label>
                  <Input id="apply-instagram" name="instagramUrl" maxLength={2048}
                    placeholder={t("modelApply.instagramHint")} />
                </div>
              </div>}
              <div className="space-y-2">
                <Label htmlFor="apply-message">{t("applications.message")}</Label>
                <Textarea id="apply-message" name="message" rows={4} maxLength={5000} placeholder={t("applications.messagePlaceholder")} />
              </div>
            </fieldset>

            {error && (
              <p tabIndex={-1} ref={errorRef} role="alert" className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                {t(`modelApply.${error}`).replace("{count}", String(maxImages))}
              </p>
            )}

            <Button type="submit" className="h-auto w-full bg-blue-600 py-4 text-white hover:bg-blue-700"
              disabled={sending || incomplete || loginRequired}>
              {sending && <Loader2 className="motion-safe:animate-spin" aria-hidden="true" />}
              {t(sending ? "applications.sending" : "applications.submit")}
            </Button>
            {!signedIn && siteKey && (
              <p className="text-center text-xs text-slate-500">
                {t("modelApply.protected")}{" "}
                <a href="https://policies.google.com/privacy" className="underline">{t("modelApply.privacy")}</a>{" "}
                {t("modelApply.and")}{" "}
                <a href="https://policies.google.com/terms" className="underline">{t("modelApply.terms")}</a>
              </p>
            )}
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
