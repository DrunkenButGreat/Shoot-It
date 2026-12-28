import type { GalleryActivityKind, Prisma } from '@prisma/client'
import prisma from '@/lib/prisma'

export function isPublicGalleryAction(request: Request) {
  return request.headers.get('x-shoot-it-gallery') === 'public' &&
    request.headers.get('sec-fetch-site') !== 'cross-site'
}

export async function recordGalleryActivity(data: Prisma.GalleryActivityUncheckedCreateInput) {
  try {
    await prisma.galleryActivity.create({ data })
  } catch (error) {
    // A history write must never interrupt an otherwise authorized download.
    console.error('Could not record gallery activity', error)
  }
}

export async function recordGalleryRating(tx: Prisma.TransactionClient, projectId: string, kind: GalleryActivityKind) {
  // The proof transaction already locks this project. Coalesce consecutive
  // rating changes without collecting a browser, account or network identifier.
  if (kind === 'RATED') {
    const latest = await tx.galleryActivity.findFirst({
      where: { projectId },
      orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
      select: { id: true, kind: true, occurredAt: true },
    })
    if (latest?.kind === 'RATED' && Date.now() - latest.occurredAt.getTime() < 60_000) {
      await tx.galleryActivity.update({ where: { id: latest.id }, data: { occurredAt: new Date() } })
      return
    }
  }
  await tx.galleryActivity.create({ data: { projectId, kind, section: 'SELECTION' } })
}

export async function recordGallerySingleDownload(url: string, section: string) {
  const select = { projectId: true, filename: true } as const
  const file = section === 'selection'
    ? await prisma.selectionImage.findFirst({
      where: { path: url, project: { isPublic: true, showSelectionPublicly: true, allowSelectionDownload: true } }, select,
    })
    : await prisma.resultFile.findFirst({
      where: { path: url, project: { isPublic: true, showResultsPublicly: true } }, select,
    })
  if (file) await recordGalleryActivity({
    projectId: file.projectId, kind: 'DOWNLOAD_SINGLE', filenames: [file.filename],
    section: section === 'selection' ? 'SELECTION' : 'RESULTS',
  })
}

export async function recordGalleryBatchDownload(
  projectId: string,
  section: 'selection' | 'results',
  kind: 'DOWNLOAD_ZIP' | 'DOWNLOAD_FILES',
  filenames: string[],
) {
  try {
    const total = section === 'selection'
      ? await prisma.selectionImage.count({ where: { projectId } })
      : await prisma.resultFile.count({ where: { projectId } })
    await recordGalleryActivity({
      projectId, kind, filenames, allFiles: total === filenames.length,
      section: section === 'selection' ? 'SELECTION' : 'RESULTS',
    })
  } catch (error) {
    console.error('Could not determine gallery download scope', error)
  }
}
