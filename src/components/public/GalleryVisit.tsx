'use client'

import { useEffect } from 'react'

export function GalleryVisit({ projectId, section }: {
  projectId: string
  section: 'overview' | 'selection' | 'results'
}) {
  useEffect(() => {
    const key = 'shoot-it-gallery-visit:' + projectId
    try {
      // Navigation between public project modules is one visit in the same tab.
      const lastVisit = Number(sessionStorage.getItem(key))
      if (Date.now() - lastVisit < 60_000) return
      sessionStorage.setItem(key, String(Date.now()))
    } catch {
      // Some browser privacy settings disable session storage.
    }
    void fetch(`/api/projects/${projectId}/gallery-activity?section=${section}`, {
      method: 'POST',
      headers: { 'x-shoot-it-gallery': 'public' },
      keepalive: true,
    }).then(response => {
      if (!response.ok) throw new Error('Visit was not recorded')
    }).catch(() => {
      try { sessionStorage.removeItem(key) } catch { /* Storage is unavailable. */ }
    })
  }, [projectId, section])
  return null
}
