"use client"

import { useEffect, useRef } from "react"
import { Upload, X } from "lucide-react"
import { useI18n } from "@/components/I18nProvider"
import { appConfig } from "@/config/app.config"
import { Button } from "@/components/ui/button"
import { MODEL_IMAGE_BYTES, MODEL_IMAGE_TYPES } from "@/lib/model-media-config"

export type PhotoSelection = {
  pola: File | null
  additional: File[]
}

function Preview({ file }: { file: File }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    if (ref.current) ref.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  return <img ref={ref} alt={file.name} className="aspect-[4/5] w-full rounded-lg object-cover object-top" />
}

interface Props {
  model: boolean
  profile: boolean
  maxImages: number
  value: PhotoSelection
  onChange: (selection: PhotoSelection) => void
  onError: (message: string | null) => void
}

export function ApplicationPhotos({ model, profile, maxImages, value, onChange, onError }: Props) {
  const { t } = useI18n()
  const polaInput = useRef<HTMLInputElement>(null)
  const filesInput = useRef<HTMLInputElement>(null)
  const types = model ? MODEL_IMAGE_TYPES : [...MODEL_IMAGE_TYPES, "image/gif"]
  const bytes = model ? MODEL_IMAGE_BYTES : 10 * 1024 * 1024
  const { pola, additional } = value
  const count = additional.length + (pola ? 1 : 0)

  function update(selection: PhotoSelection) {
    if (selection.additional.length + (model && !profile ? 1 : 0) > maxImages) {
      onError("tooMany")
      return
    }
    const total = selection.additional.reduce((sum, file) => sum + file.size, selection.pola?.size ?? 0)
    if (total >= appConfig.limits.maxUploadSize) {
      onError("totalSize")
      return
    }
    onError(null)
    onChange(selection)
  }

  function upload(input: HTMLInputElement, isPola: boolean) {
    const files = Array.from(input.files || [])
    input.value = ""
    if (!files.length) return
    if (files.some(file => !types.includes(file.type) || !file.size || file.size > bytes)) {
      onError("invalidImage")
      return
    }
    if (isPola) update({ pola: files[0], additional })
    else update({ pola, additional: [...additional, ...files] })
  }

  return (
    <div className="space-y-4">
      {model && !profile && (
        <fieldset className="min-w-0 space-y-3 rounded-xl border bg-slate-50 p-4">
          <legend className="px-1 text-sm font-semibold">{t("modelApply.pola")}</legend>
          <div className="flex items-start gap-4">
            <div className="w-24 shrink-0">
              {pola ? <Preview file={pola} /> : (
                <div className="flex aspect-[4/5] items-center justify-center rounded-lg border border-dashed border-slate-300 text-slate-500">4:5</div>
              )}
            </div>
            <div className="min-w-0 space-y-2">
              <p className="text-sm text-slate-600">{t("modelApply.polaHint")}</p>
              <Button type="button" variant="outline" size="sm" className="h-auto min-h-11 whitespace-normal bg-white py-2"
                onClick={() => polaInput.current?.click()}>
                <Upload aria-hidden="true" />{t(pola ? "modelApply.replace" : "modelApply.upload")}
              </Button>
              <input ref={polaInput} hidden type="file" accept={types.join(",")} onChange={event => upload(event.target, true)} />
            </div>
          </div>
        </fieldset>
      )}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">{t(profile ? "modelApply.extra" : "applications.portfolioImages")} · {count}/{maxImages}</h3>
        <p className="text-xs text-slate-600">
          {t(model ? "modelApply.constraints" : "modelApply.otherConstraints").replace("{size}", String(bytes / 1024 / 1024))}
        </p>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {additional.map((photo, index) => (
            <div key={index} className="relative">
              <Preview file={photo} />
              <button type="button" aria-label={`${t("common.delete")} ${photo.name}`}
                onClick={() => update({ pola, additional: additional.filter((_, n) => n !== index) })}
                className="absolute right-0 top-0 rounded-full bg-black/70 p-3.5 text-white">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
        <Button type="button" variant="outline" className="w-full border-dashed" disabled={additional.length + (model && !profile ? 1 : 0) >= maxImages}
          onClick={() => filesInput.current?.click()}>
          <Upload aria-hidden="true" />{t("applications.uploadImages")}
        </Button>
        <input ref={filesInput} hidden type="file" multiple accept={types.join(",")} onChange={event => upload(event.target, false)} />
      </div>
    </div>
  )
}
