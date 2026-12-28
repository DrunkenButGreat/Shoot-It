"use client"

import { sortSelectionImages, type SelectionSort } from "@/lib/selection-sort";
import { SelectionSortControl } from "@/components/selection/SelectionSortControl";
import { SelectionImageList } from "@/components/selection/SelectionImageList";
import { GallerySizeControl } from "@/components/GallerySizeControl";
import { GalleryLoadMore } from "@/components/GalleryLoadMore"



import { useState, useEffect, useMemo } from "react"
import { X, Folder as FolderIcon, Download, Loader2 } from "lucide-react"
import { FilterBar } from "../selection/FilterBar"
import { Button } from "@/components/ui/button"
import { matchesSelectionFilters } from "@/lib/selection-filters"
import { ImageCard } from "../selection/ImageCard"
import { SightingViewer } from "@/components/selection/SightingViewer";
import { ContactSheet } from "@/components/selection/ContactSheet";
import { PersonalSelection, ProofToolbar, useProofFilter, useRatedImages } from '../selection/PersonalSelection'
import { useI18n } from "@/components/I18nProvider"
import { galleryDownloadUrl } from "@/lib/gallery-download-url"
import { supportsDirectDownload, directDownloadViaManifest } from "@/lib/direct-download"

interface Rating {
  id: string
  stars: number | null
  color: string | null
}

interface SelectionImage {
  id: string
  filename: string
  path: string
  thumbnail: string | null
  width?: number | null
  height?: number | null
  ratings: Rating | null
  capturedAt?: Date | string | null
  folderId?: string | null
}

interface SelectionFolder {
  id: string
  name: string
  parentId: string | null
  path: string
  images: SelectionImage[]
  children?: SelectionFolder[]
}

interface PublicSelectionProps {
  projectId: string
  images: SelectionImage[]
  folders: SelectionFolder[]
  layout?: "grid" | "masonry" | "justified"
  columns?: number
  userHasAccess: boolean
  isAuthenticated: boolean
  allowGuestSelection?: boolean
  showFolders?: boolean
  allowDownload?: boolean
  brandColor?: string | null
}

export function PublicSelection(props: PublicSelectionProps) {
  const gallery = <PublicSelectionGallery {...props} />
  return props.userHasAccess || props.allowGuestSelection ? <PersonalSelection key={props.projectId} projectId={props.projectId} publicGallery>{gallery}</PersonalSelection> : gallery
}

function PublicSelectionGallery({
  projectId,
  images,
  folders,
  layout = "masonry",
  userHasAccess,
  isAuthenticated,
  allowGuestSelection,
  showFolders = true,
  allowDownload = false,
  brandColor
}: PublicSelectionProps) {
  const [view, setView] = useState<"grid" | "masonry" | "justified" | "list">(layout)
  const [sort, setSort] = useState<SelectionSort>("imported")
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null)
  const selectionImages = useRatedImages(images)
  const [visibleLimit, setVisibleLimit] = useState(100)
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null)
  const [stars, setStars] = useState<string[]>([])
  const [colors, setColors] = useState<string[]>([])
  const [unrated, setUnrated] = useState(false)
  const [isDownloadingAll, setIsDownloadingAll] = useState(false)
  const [downloadMode, setDownloadMode] = useState<'zip' | 'files'>('zip')
  const [markedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [canDirectDownload, setCanDirectDownload] = useState(false)
  useEffect(() => { setCanDirectDownload(supportsDirectDownload()) }, [])
  const { t } = useI18n()

  // Project members rate as themselves; everyone else (true guests OR logged-in
  // users without project access) rates as a guest when guest selection is on.
  const isGuest = !userHasAccess && !!allowGuestSelection
  const canRate = !!userHasAccess || !!allowGuestSelection

  const proofFilter = useProofFilter(unrated)
  const selectedIds = useMemo(() => proofFilter ? new Set([...markedIds].filter(id => proofFilter.has(id))) : markedIds, [markedIds, proofFilter])
  const filteredImages = useMemo(() => sortSelectionImages(selectionImages.filter(image => (!proofFilter || proofFilter.has(image.id)) && matchesSelectionFilters(image, {
    folderId: selectedFolderId, stars, colors, unrated,
  })), sort), [selectionImages, selectedFolderId, stars, colors, unrated, sort, proofFilter])
  const selectedIndex = filteredImages.findIndex(image => image.id === selectedImageId)
  const setActiveImage = (id: string | null) => setSelectedImageId(id)
  const visibleImages = filteredImages.slice(0, visibleLimit)
  const handleFilterChange = (type: string, value: string | null) => {
    const update = (previous: string[]) => value === null ? []
      : previous.includes(value) ? previous.filter(item => item !== value) : [...previous, value]
    if (type === 'stars') setStars(update)
    else setColors(update)
  }
  useEffect(() => {
    setSelectedIds(new Set())
    setActiveImage(null)
    setVisibleLimit(100)
  }, [selectedFolderId, stars, colors, unrated])

  // Organize folders into a tree structure
  const folderTree = folders.filter(f => !f.parentId).map(folder => {
    const buildTree = (f: SelectionFolder): SelectionFolder => ({
      ...f,
      children: folders.filter(child => child.parentId === f.id).map(buildTree)
    })
    return buildTree(folder)
  })

  const openLightbox=(index:number)=>setActiveImage(filteredImages[index]?.id??null)
  useEffect(()=>{if(selectedImageId && selectedIndex<0)setSelectedImageId(null)},[selectedImageId,selectedIndex])
  // Download a single image (keeps its original file/format).
  const downloadSingle = async (image: SelectionImage) => {
    try {
      const res = await fetch(galleryDownloadUrl(image.path))
      if (!res.ok) throw new Error('Download failed')
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = image.filename
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (e) {
      console.error('Download failed:', e)
    }
  }

  const endpoint = `/api/projects/${projectId}/selection/download`

  // Download the given image ids — either as a ZIP or directly as individual files.
  const runDownload = async (imageIds: string[]) => {
    if (imageIds.length === 0) return
    setIsDownloadingAll(true)
    try {
      if (downloadMode === 'files' && canDirectDownload) {
        const result = await directDownloadViaManifest(endpoint, { imageIds }, undefined, true)
        if (result && result.failed > 0) {
          alert(t('selection.downloadPartialFailed')
            .replace('{failed}', result.failed.toString())
            .replace('{total}', imageIds.length.toString()))
        }
        return
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-shoot-it-gallery': 'public' },
        body: JSON.stringify({ imageIds }),
      })
      if (!res.ok) throw new Error('Download failed')
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'selection.zip'
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (e) {
      console.error('Download failed:', e)
      alert(t('common.error'))
    } finally {
      setIsDownloadingAll(false)
    }
  }

  // Download all currently shown images.
  const downloadAll = () => runDownload(filteredImages.map(img => img.id))

  // Download the marked images.
  const downloadSelected = () => runDownload(Array.from(selectedIds))

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Get flat list of folders with names that show their hierarchy
  const getFlatFolders = (folderList: SelectionFolder[], prefix = ''): { id: string, name: string }[] => {
    let flat: { id: string, name: string }[] = []
    folderList.forEach(folder => {
      const name = prefix ? `${prefix} / ${folder.name}` : folder.name
      flat.push({ id: folder.id, name })
      if (folder.children && folder.children.length > 0) {
        flat = [...flat, ...getFlatFolders(folder.children, name)]
      }
    })
    return flat
  }

  const flatFolders = getFlatFolders(folderTree)

  return (
    <div className="flex flex-col gap-6">
      <ProofToolbar /><ContactSheet images={filteredImages}/>
      <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          {view !== "list" && <GallerySizeControl />}
          <SelectionSortControl value={sort} onChange={setSort} />
          <select aria-label={t('common.galleryView')} value={view} onChange={event => setView(event.target.value as typeof view)} className="h-11 max-w-full rounded-md border bg-white px-2 text-sm">
            <option value="grid">{t('design.gridView')}</option>
            <option value="list">{t('design.listView')}</option>
            <option value="masonry">{t('design.masonry')}</option>
            <option value="justified">{t('design.justified')}</option>
          </select>
          <Button size="sm" variant={unrated ? 'ghost' : 'secondary'} aria-pressed={!unrated} onClick={() => setUnrated(false)}>{t('design.all')}</Button>
          <Button size="sm" variant={unrated ? 'secondary' : 'ghost'} aria-pressed={unrated} onClick={() => setUnrated(true)}>{t('design.noRating')}</Button>
        </div>
        <FilterBar onFilterChange={handleFilterChange} activeStars={stars} activeColors={colors} />
        <p role="status" className="text-sm text-slate-500">{t('project.imagesCount').replace('{count}', String(filteredImages.length))}</p>
      </div>
      {/* Download toolbar */}
      {allowDownload && filteredImages.length > 0 && (
        <div className="flex justify-end items-center gap-2 flex-wrap">
          {/* Download mode: ZIP vs. individual files (Chromium only) */}
          {canDirectDownload && (
            <div className="flex items-center rounded-full border border-gray-200 bg-white p-0.5 text-sm shadow-sm mr-auto">
              <button
                onClick={() => setDownloadMode('zip')}
                disabled={isDownloadingAll}
                className={`px-3 py-1.5 rounded-full font-medium transition-all ${downloadMode === 'zip' ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                {t('selection.downloadAsZip')}
              </button>
              <button
                onClick={() => setDownloadMode('files')}
                disabled={isDownloadingAll}
                className={`px-3 py-1.5 rounded-full font-medium transition-all ${downloadMode === 'files' ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                {t('selection.downloadAsFiles')}
              </button>
            </div>
          )}
          {selectedIds.size > 0 && (
            <>
              <button
                onClick={() => setSelectedIds(new Set())}
                disabled={isDownloadingAll}
                className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-white text-gray-500 border border-gray-200 hover:bg-gray-50 transition-all shadow-sm disabled:opacity-60"
              >
                <X className="h-4 w-4" />
                {t('common.clear')}
              </button>
              <button
                onClick={downloadSelected}
                disabled={isDownloadingAll}
                className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-amber-500 text-white border border-transparent hover:bg-amber-600 transition-all shadow-sm disabled:opacity-60"
                style={brandColor ? { backgroundColor: brandColor } : undefined}
              >
                {isDownloadingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                {t('selection.downloadSelected').replace('{count}', selectedIds.size.toString())}
              </button>
            </>
          )}
          <button
            onClick={downloadAll}
            disabled={isDownloadingAll}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 transition-all shadow-sm disabled:opacity-60"
            style={brandColor ? { color: brandColor, borderColor: `${brandColor}33` } : undefined}
          >
            {isDownloadingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {t('selection.downloadAll')}
          </button>
        </div>
      )}

      {/* Folder Breadcrumbs / Pills */}
      {showFolders && folders.length > 0 && (
        <div className="flex flex-wrap gap-2 pb-2">
          <button
            onClick={() => setSelectedFolderId(null)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              selectedFolderId === null
                ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/30'
                : 'bg-white text-gray-600 border border-gray-100 hover:bg-gray-50'
            }`}
            style={selectedFolderId === null && brandColor ? { backgroundColor: brandColor, boxShadow: `0 10px 15px -3px ${brandColor}4d`, borderColor: 'transparent' } : undefined}
          >
            {t('selection.allImages')}
          </button>

          <button
            onClick={() => setSelectedFolderId('unassigned')}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              selectedFolderId === 'unassigned'
                ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/30'
                : 'bg-white text-gray-600 border border-gray-100 hover:bg-gray-50'
            }`}
            style={selectedFolderId === 'unassigned' && brandColor ? { backgroundColor: brandColor, boxShadow: `0 10px 15px -3px ${brandColor}4d`, borderColor: 'transparent' } : undefined}
          >
            {t('selection.unassigned')}
          </button>

          {flatFolders.map(folder => (
            <button
              key={folder.id}
              onClick={() => setSelectedFolderId(folder.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                selectedFolderId === folder.id
                  ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/30'
                  : 'bg-white text-gray-600 border border-gray-100 hover:bg-gray-50'
              }`}
              style={selectedFolderId === folder.id && brandColor ? { backgroundColor: brandColor, boxShadow: `0 10px 15px -3px ${brandColor}4d`, borderColor: 'transparent' } : undefined}
            >
              <FolderIcon className={`h-3.5 w-3.5 ${selectedFolderId === folder.id ? 'fill-white/20' : 'text-amber-500'}`} style={selectedFolderId !== folder.id && brandColor ? { color: brandColor } : undefined} />
              {folder.name}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1">
        {filteredImages.length === 0 ? (
          <div className="py-20 text-center bg-gray-50/50 rounded-3xl border border-dashed border-gray-200">
            <p className="text-gray-400">{t('common.noImages')}</p>
          </div>
        ) : (
          <>
            {view === "list" ? (
              <SelectionImageList images={visibleImages} projectId={projectId} onPreview={openLightbox}  readOnly={!canRate} isGuest={isGuest} selectedIds={selectedIds} onToggleSelect={allowDownload ? toggleSelect : undefined} onDownload={allowDownload ? downloadSingle : undefined} />
            ) : view === "grid" ? (
              <div className="shootit-gallery-grid">
                {visibleImages.map((image, index) => (
                  <ImageCard
                    key={image.id}
                    image={image}
                    projectId={projectId}
                    onImageClick={() => openLightbox(index)}

                    readOnly={!canRate}
                    isGuest={isGuest}
                    selected={selectedIds.has(image.id)}
                    onSelect={allowDownload ? () => toggleSelect(image.id) : undefined}
                    forceSelectable={allowDownload}
                    onDownload={allowDownload ? () => downloadSingle(image) : undefined}
                  />
                ))}
              </div>
            ) : view === "justified" ? (
              <div className="shootit-gallery-justified">
                {visibleImages.map((image, index) => {
                  const width = image.width || 400
                  const height = image.height || 300
                  const aspect = width / height
                  return (
                    <div
                      key={image.id}
                      className="shootit-gallery-item relative"
                      style={{
                        flexGrow: aspect * 100,
                        flexBasis: `calc(${aspect} * var(--gallery-item-base-width))`,
                      }}
                    >
                      <ImageCard
                        image={image}
                        projectId={projectId}
                        onImageClick={() => openLightbox(index)}

                        justified={true}
                        readOnly={!canRate}
                        isGuest={isGuest}
                        selected={selectedIds.has(image.id)}
                        onSelect={allowDownload ? () => toggleSelect(image.id) : undefined}
                        forceSelectable={allowDownload}
                        onDownload={allowDownload ? () => downloadSingle(image) : undefined}
                      />
                    </div>
                  )
                })}
                <div className="flex-[1000] h-0" />
              </div>
            ) : (
              <div className="shootit-gallery-masonry">
                {visibleImages.map((image, index) => (
                  <ImageCard
                    key={image.id}
                    image={image}
                    projectId={projectId}
                    onImageClick={() => openLightbox(index)}

                    masonry={true}
                    readOnly={!canRate}
                    isGuest={isGuest}
                    selected={selectedIds.has(image.id)}
                    onSelect={allowDownload ? () => toggleSelect(image.id) : undefined}
                    forceSelectable={allowDownload}
                    onDownload={allowDownload ? () => downloadSingle(image) : undefined}
                  />
                ))}
              </div>
            )}
            {visibleImages.length < filteredImages.length && (
              <GalleryLoadMore
                className="mt-4 w-full"
                onLoadMore={() => setVisibleLimit(limit => limit + 100)}
              />
            )}
          </>
        )}
      </div>

      {selectedImageId && selectedIndex>=0 && <SightingViewer images={filteredImages} projectId={projectId} active={selectedImageId} setActive={setSelectedImageId} allowOriginal={allowDownload} publicGallery/>}
    </div>
  )
}
