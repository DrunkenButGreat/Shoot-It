"use client";

import { useI18n } from "@/components/I18nProvider";
import ImageUpload from "@/components/moodboard/ImageUpload";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Copy, ExternalLink, X } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ProfileTypePicker } from "./ProfileTypePicker";
import { ModelFieldsForm } from "./ModelFieldsForm";
import { ModelMedia } from "./ModelMedia";
import { hasRequiredMeasurements, type ModelFields } from "@/lib/model-fields";
import type { OwnProfile } from "@/lib/user-profile";
import { profileInitials } from "@/lib/utils";

export function ProfileForm({
  initial,
  publicProfileUrl,
  children,
}: {
  initial: OwnProfile;
  publicProfileUrl: string;
  children?: React.ReactNode;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<"saved" | "error" | "invalid" | null>(
    null,
  );
  const [formData, setFormData] = useState({
    name: initial.name || "",
    email: initial.email,
    phone: initial.phone || "",
    role: initial.role || "",
    bio: initial.bio || "",
    brandingColor: initial.brandingColor || "",
    brandingImage: initial.brandingImage || "",
    profileType: initial.profileType,
    listedAsModel: initial.listedAsModel,
    publicProfileEnabled: initial.publicProfileEnabled,
  });
  const [copied, setCopied] = useState<boolean | null>(null);
  const [modelData, setModelData] = useState<ModelFields>(
    initial.modelData ?? {},
  );
  const [images, setImages] = useState(initial.modelImages);
  const [savedType, setSavedType] = useState(initial.profileType);
  const isModel = formData.profileType === "MODEL";
  const visibilityChanged =
    formData.publicProfileEnabled !== initial.publicProfileEnabled;
  const primary = images.find((image) => image.isPrimary);

  async function copyProfileLink() {
    try {
      await navigator.clipboard.writeText(
        new URL(publicProfileUrl, window.location.origin).href,
      );
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setStatus(null);
    try {
      const response = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          publicProfileEnabled: visibilityChanged
            ? formData.publicProfileEnabled
            : undefined,
          modelData: isModel ? modelData : undefined,
        }),
      });
      if (!response.ok)
        return setStatus(response.status === 400 ? "invalid" : "error");
      if (!isModel) setFormData((prev) => ({ ...prev, listedAsModel: false }));
      setSavedType(formData.profileType);
      setStatus("saved");
      router.refresh();
    } catch {
      setStatus("error");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="studio-page-title">
          {t(isModel ? "modelProfile.title" : "profile.yourProfile")}
        </h1>
        <p className="studio-page-subtitle max-w-3xl">
          {t(isModel ? "modelProfile.visibility" : "profile.description")}
        </p>
      </div>
      <div
        className={
          isModel
            ? "grid items-start gap-6 xl:grid-cols-[270px_minmax(0,1fr)]"
            : "grid items-start gap-6 xl:grid-cols-[220px_minmax(0,1fr)]"
        }
      >
        <aside className="studio-panel min-w-0 p-5">
          {isModel && primary ? (
            <img
              alt={t("modelMedia.primary")}
              src={primary.thumbnail || primary.path}
              className="mb-4 aspect-[4/5] w-28 rounded-lg object-cover object-top xl:w-full"
            />
          ) : (
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-200 text-xl font-semibold">
              {profileInitials(formData.name)}
            </div>
          )}
          <h2 className="break-words font-semibold">{formData.name}</h2>
          <p className="mt-1 break-words text-sm text-slate-500">
            {isModel ? modelData.city : formData.role}
          </p>
          {isModel && (
            <>
              <p className="mt-3 text-sm text-slate-700">
                {hasRequiredMeasurements(modelData)
                  ? [
                      modelData.height + " cm",
                      [modelData.bust, modelData.waist, modelData.hips].join(
                        " / ",
                      ),
                    ].join(" · ")
                  : t("modelProfile.missingSizes")}
              </p>
              {!primary && (
                <p className="mt-2 text-sm text-slate-700">
                  {t("modelProfile.missingPhoto")}
                </p>
              )}
              {savedType === "MODEL" && (
                <nav
                  aria-label={t("modelProfile.title")}
                  className="mt-4 flex flex-wrap gap-x-4 border-t pt-2 text-sm font-medium text-blue-700 xl:flex-col"
                >
                  <a className="py-3 hover:underline" href="#activity">
                    {t("modelProfile.activity")}
                  </a>
                  <a className="py-3 hover:underline" href="#photos">
                    {t("modelMedia.title")}
                  </a>
                  <a className="py-3 hover:underline" href="#details">
                    {t("modelProfile.details")}
                  </a>
                </nav>
              )}
            </>
          )}
        </aside>
        <div className="min-w-0 space-y-6">
          {isModel && savedType === "MODEL" && (
            <>
              {children}
              <div id="photos" className="scroll-mt-24">
                <ModelMedia initialImages={images} onChange={setImages} />
              </div>
            </>
          )}
          <Card id="details" className="min-w-0 scroll-mt-24 bg-white">
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-4 space-y-0">
              <div className="min-w-0 flex-1 basis-56">
                <CardTitle className="text-xl font-bold text-slate-950">
                  {t(isModel ? "modelProfile.details" : "auth.profileTitle")}
                </CardTitle>
                <CardDescription>
                  {t(
                    isModel
                      ? "modelProfile.description"
                      : "auth.profileDescription",
                  )}
                </CardDescription>
              </div>
              <Button type="submit" form="profile-form" disabled={isSaving}>
                {isSaving ? t("auth.savingProfile") : t("common.saveChanges")}
              </Button>
            </CardHeader>
            <form
              id="profile-form"
              onSubmit={handleSubmit}
              onChange={() => setStatus(null)}
            >
              <CardContent className="space-y-6">
                <ProfileTypePicker
                  value={formData.profileType}
                  disabled={isSaving}
                  onChange={(profileType) =>
                    setFormData({ ...formData, profileType })
                  }
                />
                {isModel && (
                  <label className="flex items-start gap-3 rounded-lg border bg-slate-50 p-4 text-sm">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-5 w-5 shrink-0 accent-blue-700"
                      checked={formData.listedAsModel}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          listedAsModel: event.target.checked,
                        })
                      }
                    />
                    <span>
                      <strong className="block">{t("directory.share")}</strong>
                      <span className="mt-1 block max-w-prose text-slate-600">
                        {t("directory.consent")}
                      </span>
                    </span>
                  </label>
                )}
                <div className="space-y-3 rounded-lg border bg-slate-50 p-4 text-sm">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-5 w-5 shrink-0 accent-blue-700"
                      disabled={isSaving}
                      aria-labelledby="public-profile-label"
                      aria-describedby="public-profile-hint"
                      checked={formData.publicProfileEnabled}
                      onChange={(event) => {
                        setCopied(null);
                        setFormData({
                          ...formData,
                          publicProfileEnabled: event.target.checked,
                        });
                      }}
                    />
                    <span>
                      <strong id="public-profile-label">
                        {t("publicProfile.enable")}
                      </strong>
                      <span
                        id="public-profile-hint"
                        className="mt-1 block max-w-prose text-slate-600"
                      >
                        {t("publicProfile.hint")}
                      </span>
                    </span>
                  </label>
                  {visibilityChanged ? (
                    <p role="status" className="text-blue-800">
                      {t(
                        formData.publicProfileEnabled
                          ? "publicProfile.saveToShare"
                          : "publicProfile.saveToHide",
                      )}
                    </p>
                  ) : (
                    initial.publicProfileEnabled && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <a
                          href={publicProfileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 min-w-0 items-center gap-2 font-medium text-blue-700 hover:underline [overflow-wrap:anywhere]"
                        >
                          <ExternalLink
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0"
                          />
                          {publicProfileUrl}
                        </a>
                        <Button
                          type="button"
                          variant="outline"
                          aria-live="polite"
                          onClick={copyProfileLink}
                        >
                          <Copy aria-hidden="true" />
                          {t(copied ? "selection.copied" : "design.copyLink")}
                        </Button>
                        {copied === false && (
                          <p role="alert">{t("publicProfile.copyFailed")}</p>
                        )}
                      </div>
                    )
                  )}
                </div>
                {savedType !== formData.profileType && (
                  <p role="status" className="text-sm text-blue-800">
                    {t(
                      isModel
                        ? "modelProfile.activate"
                        : "modelProfile.deactivate",
                    )}
                  </p>
                )}
                {status && (
                  <p
                    role={status === "saved" ? "status" : "alert"}
                    className={
                      status === "saved"
                        ? "text-sm text-green-700"
                        : "text-sm text-red-700"
                    }
                  >
                    {t(
                      status === "saved"
                        ? "auth.profileUpdated"
                        : status === "invalid"
                          ? "modelProfile.invalid"
                          : "auth.errorOccurred",
                    )}
                  </p>
                )}
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="email" className="text-gray-600">
                      {t("auth.email")} {t("auth.notChangeable")}
                    </Label>
                    <Input
                      id="email"
                      value={formData.email}
                      disabled
                      className="bg-gray-50 border-gray-200"
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="name" className="text-gray-700 font-medium">
                      {t("auth.name")} *
                    </Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder={t("auth.namePlaceholder")}
                      required
                      className="border-gray-200 focus:ring-blue-500"
                    />
                  </div>

                  {!isModel && (
                    <div className="grid gap-2">
                      <Label
                        htmlFor="role"
                        className="text-gray-700 font-medium"
                      >
                        {t("auth.standardRole")}
                      </Label>
                      <Input
                        id="role"
                        value={formData.role}
                        onChange={(e) =>
                          setFormData({ ...formData, role: e.target.value })
                        }
                        placeholder={t("auth.rolePlaceholder")}
                        className="border-gray-200 focus:ring-blue-500"
                      />
                    </div>
                  )}

                  <div className="grid gap-2">
                    <Label
                      htmlFor="phone"
                      className="text-gray-700 font-medium"
                    >
                      {t("auth.phoneNumber")}
                    </Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      placeholder={t("auth.phonePlaceholder")}
                      className="border-gray-200 focus:ring-blue-500"
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="bio" className="text-gray-700 font-medium">
                      {t("auth.bio")}
                    </Label>
                    <Textarea
                      id="bio"
                      value={formData.bio}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                        setFormData({ ...formData, bio: e.target.value })
                      }
                      placeholder={t("auth.bioPlaceholder")}
                      rows={4}
                      className="border-gray-200 focus:ring-blue-500"
                    />
                  </div>
                </div>
                {isModel ? (
                  <ModelFieldsForm
                    idPrefix="profile"
                    value={modelData}
                    onChange={setModelData}
                  />
                ) : (
                  <div className="pt-6 border-t border-gray-100">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      {t("profile.branding")}
                    </h3>
                    <p className="text-sm text-gray-500 mb-6">
                      {t("profile.brandingDescription")}
                    </p>

                    <div className="grid gap-6">
                      <div className="grid gap-2">
                        <Label className="text-gray-700 font-medium">
                          {t("profile.primaryColor")}
                        </Label>
                        <div className="flex gap-2 items-center">
                          <div className="relative">
                            <Input
                              type="color"
                              aria-label={t("profile.primaryColor")}
                              value={formData.brandingColor || "#285bdd"}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  brandingColor: e.target.value,
                                })
                              }
                              className="w-12 h-12 p-1 rounded-md cursor-pointer border-gray-200"
                            />
                          </div>
                          <Input
                            aria-label={t("profile.primaryColor")}
                            value={formData.brandingColor}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                brandingColor: e.target.value,
                              })
                            }
                            placeholder="#000000"
                            className="font-mono w-32 border-gray-200"
                          />
                          {formData.brandingColor && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setFormData({ ...formData, brandingColor: "" })
                              }
                            >
                              {t("common.clear")}
                            </Button>
                          )}
                        </div>
                      </div>

                      <div className="grid gap-2">
                        <Label className="text-gray-700 font-medium">
                          {t("profile.brandingImage")}
                        </Label>
                        <div className="space-y-4">
                          {formData.brandingImage && (
                            <div className="relative group w-full h-48 rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                              <img
                                src={formData.brandingImage}
                                alt={t("profile.brandingImage")}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                aria-label={t("common.delete")}
                                onClick={() =>
                                  setFormData({
                                    ...formData,
                                    brandingImage: "",
                                  })
                                }
                                className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full opacity-100 transition-opacity"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                          <ImageUpload
                            uploadUrl="/api/user/branding"
                            onSuccess={(data: any) => {
                              if (data?.url)
                                setFormData((prev) => ({
                                  ...prev,
                                  brandingImage: data.url,
                                }));
                            }}
                            label={t("profile.uploadBanner")}
                            maxSize={5 * 1024 * 1024}
                            className="h-auto w-full"
                          />
                          <p className="text-xs text-gray-400">
                            {t("profile.brandingImageHelp")}
                          </p>
                          <div className="overflow-hidden rounded-lg border">
                            <div className="border-b px-4 py-2 text-xs text-slate-500">
                              {t("profile.preview")}
                            </div>
                            {formData.brandingImage && (
                              <img
                                src={formData.brandingImage}
                                alt=""
                                className="h-28 w-full object-cover"
                              />
                            )}
                            <div className="p-4">
                              <p className="font-semibold">{formData.name}</p>
                              <p className="mt-1 text-xs text-slate-500">
                                {formData.role}
                              </p>
                              <span
                                className="mt-3 inline-block rounded px-3 py-1 text-xs text-white"
                                style={{
                                  backgroundColor: /^#[0-9a-f]{6}$/i.test(
                                    formData.brandingColor,
                                  )
                                    ? formData.brandingColor
                                    : "#285bdd",
                                }}
                              >
                                {t("projectForm.publicLink")}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter className="flex flex-wrap items-center justify-end gap-4 border-t border-gray-100 pt-6">
                {status && (
                  <p
                    className={
                      status === "saved"
                        ? "text-sm text-green-700"
                        : "text-sm text-red-700"
                    }
                  >
                    {t(
                      status === "saved"
                        ? "auth.profileUpdated"
                        : status === "invalid"
                          ? "modelProfile.invalid"
                          : "auth.errorOccurred",
                    )}
                  </p>
                )}
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-blue-600 text-white hover:bg-blue-700"
                >
                  {isSaving ? t("auth.savingProfile") : t("auth.saveProfile")}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
