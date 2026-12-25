'use client'

import { useRef, useState } from 'react'
import { ImagePlus, RefreshCw, Star, Trash2 } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { Button } from '@/components/ui/button'
import { MODEL_IMAGE_BYTES, MODEL_IMAGE_LIMIT, MODEL_IMAGE_TYPES } from '@/lib/model-media-config'
import type { OwnProfile } from '@/lib/user-profile'

type Kind = 'POLA' | 'CURRENT'
export type ModelMediaImage = OwnProfile['modelImages'][number]

type Props = {
  initialImages: ModelMediaImage[]
  onChange?: (images: ModelMediaImage[]) => void
}

export function ModelMedia({ initialImages, onChange }: Props) {
  const { t } = useI18n()
  const [images, setImages] = useState(initialImages)
  const [activeGroup, setActiveGroup] = useState<Kind>('POLA')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  const target = useRef<{ kind: Kind; id?: string }>({ kind: 'POLA' })
  const limit = t('modelMedia.limit').replace('{count}', String(MODEL_IMAGE_LIMIT))

  function pick(kind: Kind, id?: string) {
    if (!picker.current) return
    setActiveGroup(kind)
    setError('')
    target.current = { kind, id }
    picker.current.multiple = !id
    picker.current.click()
  }

  async function save(method: 'POST' | 'PATCH' | 'DELETE', body: FormData | string) {
    const response = await fetch('/api/user/model-images', {
      method, body, headers: typeof body === 'string' ? { 'Content-Type': 'application/json' } : {},
    })
    if (!response.ok) {
      if (response.status === 409) setError(limit)
      else if ([400, 413].includes(response.status)) setError(t('modelMedia.invalid'))
      else if ([401, 403, 404].includes(response.status)) setError(t('modelMedia.changed'))
      else setError(t('modelMedia.error'))
      return false
    }
    const result = await response.json()
    setImages(result.images)
    onChange?.(result.images)
    return true
  }

  async function upload(files: File[]) {
    const { kind, id } = target.current
    if (!id && images.filter(image => image.kind === kind).length + files.length > MODEL_IMAGE_LIMIT) {
      return setError(limit)
    }
    if (files.some(file => !MODEL_IMAGE_TYPES.includes(file.type) || !file.size || file.size > MODEL_IMAGE_BYTES)) {
      return setError(t('modelMedia.invalid'))
    }
    setError('')
    try {
      // Preserve selection order, including which digital becomes the first cover.
      for (const [index, file] of files.entries()) {
        setBusy(t('modelMedia.uploading').replace('{current}', String(index + 1)).replace('{total}', String(files.length)))
        const data = new FormData()
        data.set('file', file)
        data.set('kind', kind)
        if (id) data.set('id', id)
        if (!await save('POST', data)) break
      }
    } catch {
      setError(t('modelMedia.error'))
    } finally {
      setBusy('')
    }
  }

  async function change(method: 'PATCH' | 'DELETE', kind: Kind, id: string) {
    if (method === 'DELETE' && !window.confirm(t('modelMedia.delete'))) return
    setActiveGroup(kind)
    setError('')
    setBusy(t('common.saving'))
    try {
      await save(method, JSON.stringify({ id }))
    } catch {
      setError(t('modelMedia.error'))
    } finally {
      setBusy('')
    }
  }

  return (
    <section className="studio-panel min-w-0 space-y-5 p-4 sm:p-6">
      <div>
        <h2 className="text-xl font-bold text-slate-950">{t('modelMedia.title')}</h2>
        <p className="mt-1 text-sm text-slate-600">{t('modelMedia.hint')}</p>
        <p className="mt-1 text-xs text-slate-500">{t('modelMedia.formats').replace('{size}', String(MODEL_IMAGE_BYTES / 1024 / 1024))}</p>
      </div>
      <input
        ref={picker}
        type="file"
        accept={MODEL_IMAGE_TYPES.join(',')}
        hidden
        disabled={!!busy}
        onChange={event => {
          const files = Array.from(event.target.files ?? [])
          event.target.value = ''
          if (files.length) void upload(files)
        }}
      />
      {(['POLA', 'CURRENT'] as const).map(kind => {
        const group = images.filter(image => image.kind === kind)
        const title = t(`modelMedia.${kind}`)
        return (
          <section key={kind} aria-label={title} className="border-t pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold">{title} <span className="ml-1 text-xs font-normal tabular-nums text-slate-500">{group.length} / {MODEL_IMAGE_LIMIT}</span></h3>
              <Button type="button" variant="outline" aria-label={`${title} · ${t('modelMedia.upload')}`}
                onClick={() => pick(kind)} disabled={!!busy || group.length >= MODEL_IMAGE_LIMIT}>
                <ImagePlus aria-hidden />{t('modelMedia.upload')}
              </Button>
            </div>
            <p className="mt-2 max-w-prose text-sm text-slate-600">
              {t(kind === 'POLA' ? 'modelMedia.polaHint' : 'modelMedia.currentHint')}
            </p>
            {activeGroup === kind && busy && <p role="status" className="mt-2 text-sm text-blue-700">{busy}</p>}
            {activeGroup === kind && error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
            {!!group.length && (
              <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,160px),1fr))] gap-3">
                {group.map((image, index) => {
                  const label = `${title} ${index + 1}`
                  const primary = t(image.isPrimary ? 'modelMedia.primary' : 'modelMedia.makePrimary')
                  return (
                    <div className="relative rounded-lg border" key={image.id}>
                      <a href={image.path} target="_blank" rel="noreferrer" aria-label={`${t('modelMedia.view')} · ${label}`}
                        className="block aspect-[4/5] overflow-hidden rounded-t-lg bg-slate-100">
                        <img src={image.thumbnail || image.path} alt={label} loading="lazy"
                          className={`h-full w-full ${kind === 'POLA' ? 'object-cover object-top' : 'object-contain'}`} />
                      </a>
                      {kind === 'POLA' && (
                        <button type="button" title={primary} aria-label={`${primary} · ${label}`} aria-pressed={image.isPrimary}
                          disabled={!!busy || image.isPrimary} onClick={() => change('PATCH', kind, image.id)}
                          className="absolute bottom-14 left-2 flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full bg-white/95 px-2 text-xs font-medium text-slate-700 shadow-sm aria-pressed:bg-blue-700 aria-pressed:text-white">
                          <Star className="h-4 w-4" aria-hidden fill={image.isPrimary ? 'currentColor' : 'none'} />
                          {image.isPrimary && primary}
                        </button>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <Button type="button" variant="ghost" className="gap-1 px-2 text-xs" disabled={!!busy}
                          aria-label={`${t('modelMedia.replace')} · ${label}`} onClick={() => pick(kind, image.id)}>
                          <RefreshCw aria-hidden />{t('modelMedia.replace')}
                        </Button>
                        <Button type="button" variant="ghost" size="icon" className="text-red-700" disabled={!!busy}
                          title={t('common.delete')} aria-label={`${t('common.delete')} · ${label}`} onClick={() => change('DELETE', kind, image.id)}>
                          <Trash2 aria-hidden />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}
    </section>
  )
}
