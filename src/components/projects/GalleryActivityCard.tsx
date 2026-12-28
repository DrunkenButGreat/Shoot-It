'use client'

import type { GalleryActivityKind, GalleryActivitySection } from '@prisma/client'
import { Activity, Check, ChevronDown, Download, Eye, MessageSquare, RefreshCw, Star } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useI18n } from '@/components/I18nProvider'
import { Button } from '@/components/ui/button'

type Entry = {
  id: string
  kind: GalleryActivityKind
  section: GalleryActivitySection
  occurredAt: string
  filenames: string[]
  allFiles: boolean
}

type Page = { entries: Entry[]; next: string | null }

const appearance = {
  OPENED: { icon: Eye, label: 'opened' },
  COMMENTED: { icon: MessageSquare, label: 'commented' },
  RATED: { icon: Star, label: 'rated' },
  SUBMITTED: { icon: Check, label: 'submitted' },
  DOWNLOAD_SINGLE: { icon: Download, label: 'single' },
  DOWNLOAD_ZIP: { icon: Download, label: 'zip' },
  DOWNLOAD_FILES: { icon: Download, label: 'files' },
} satisfies Record<GalleryActivityKind, { icon: typeof Eye; label: string }>

export function GalleryActivityCard({ projectId }: { projectId: string }) {
  const { t, locale } = useI18n()
  const [page, setPage] = useState<Page | null>(null)
  const [busy, setBusy] = useState(true)
  const [failed, setFailed] = useState(false)
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' })

  const load = useCallback(async (before?: string, signal?: AbortSignal) => {
    try {
      const cursor = before ? '?before=' + encodeURIComponent(before) : ''
      const response = await fetch(`/api/projects/${projectId}/gallery-activity${cursor}`, { signal, cache: 'no-store' })
      if (!response.ok) throw new Error('Could not load gallery activity')
      const next: Page = await response.json()
      if (signal?.aborted) return
      setPage(current => ({
        entries: before ? [...(current?.entries ?? []), ...next.entries] : next.entries,
        next: next.next,
      }))
      setFailed(false)
    } catch {
      if (!signal?.aborted) setFailed(true)
    } finally {
      if (!signal?.aborted) setBusy(false)
    }
  }, [projectId])

  useEffect(() => {
    const controller = new AbortController()
    void load(undefined, controller.signal)
    return () => controller.abort()
  }, [load])

  function reload(before?: string) {
    setBusy(true)
    setFailed(false)
    void load(before)
  }

  return (
    <section className="studio-panel p-5" aria-labelledby="gallery-activity-heading" aria-busy={busy}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="gallery-activity-heading" className="flex items-center gap-2 text-lg font-bold text-slate-950">
          <Activity className="h-4 w-4 text-slate-500" aria-hidden="true" />
          {t('galleryActivity.title')}
        </h2>
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0"
          aria-label={t('galleryActivity.refresh')} title={t('galleryActivity.refresh')}
          onClick={() => reload()} disabled={busy}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
      {!page && <p className="text-sm text-slate-500" role={failed ? 'alert' : 'status'}>
        {t(failed ? 'galleryActivity.failed' : 'common.loading')}
      </p>}
      {page?.entries.length === 0 && <p className="text-sm text-slate-500">{t('galleryActivity.empty')}</p>}
      {!!page?.entries.length && (
        <ol className="divide-y divide-slate-100">
          {page.entries.map(entry => {
            const { icon: Icon, label } = appearance[entry.kind]
            const scope = entry.allFiles ? (entry.kind === 'DOWNLOAD_ZIP' ? 'allZip' : 'allFiles') : label
            return (
              <li key={entry.id} className="flex gap-3 py-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <time className="block text-xs text-slate-500" dateTime={entry.occurredAt}>
                    {date.format(new Date(entry.occurredAt))}
                    {entry.section !== 'OVERVIEW' && ` · ${t(entry.section === 'SELECTION' ? 'project.selection' : 'project.results')}`}
                  </time>
                  <p className="mt-0.5 text-sm font-medium text-slate-900">{t('galleryActivity.' + scope)}</p>
                  {entry.filenames.length === 1 && <p className="mt-1 break-words text-xs text-slate-600">{entry.filenames[0]}</p>}
                  {entry.filenames.length > 1 && (
                    <details className="group mt-1 text-xs text-slate-600">
                      <summary className="flex w-fit cursor-pointer list-none items-center gap-1 font-medium text-blue-700">
                        <ChevronDown className="h-3.5 w-3.5 group-open:rotate-180" aria-hidden="true" />
                        {t('galleryActivity.fileCount').replace('{count}', String(entry.filenames.length))}
                      </summary>
                      <ul className="mt-2 max-h-40 list-disc space-y-1 overflow-y-auto break-words pl-5">
                        {entry.filenames.map((filename, index) => <li key={index}>{filename}</li>)}
                      </ul>
                    </details>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      )}
      {page && failed && <p className="text-sm text-red-700" role="alert">{t('galleryActivity.failed')}</p>}
      {page?.next && <Button type="button" variant="ghost" size="sm" className="mt-1 -ml-2 text-blue-700"
        onClick={() => reload(page.next ?? undefined)} disabled={busy}>
        {t('galleryActivity.more')}
      </Button>}
    </section>
  )
}
