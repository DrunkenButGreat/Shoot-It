import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { canEditProject } from '@/lib/permissions'
import { isPublicGalleryAction } from '@/lib/gallery-activity'
import prisma from '@/lib/prisma'
import { z } from 'zod'

type Context = { params: Promise<{ id: string }> }

export async function GET(request: NextRequest, { params }: Context) {
  const session = await auth()
  const { id } = await params
  if (!session?.user?.id || !await canEditProject(session.user.id, id)) {
    return new NextResponse(null, { status: 403 })
  }

  const cursor = request.nextUrl.searchParams.get('before')
  const anchor = cursor && await prisma.galleryActivity.findFirst({
    where: { id: cursor, projectId: id },
    select: { id: true, occurredAt: true },
  })
  if (cursor && !anchor) return new NextResponse(null, { status: 400 })

  const limit = anchor ? 20 : 5
  const rows = await prisma.galleryActivity.findMany({
    where: {
      projectId: id,
      ...(anchor ? { OR: [
        { occurredAt: { lt: anchor.occurredAt } },
        { occurredAt: anchor.occurredAt, id: { lt: anchor.id } },
      ] } : {}),
    },
    orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
    take: limit + 1,
    select: { id: true, kind: true, section: true, occurredAt: true, filenames: true, allFiles: true },
  })
  const entries = rows.slice(0, limit)
  return NextResponse.json({ entries, next: rows.length > limit ? entries.at(-1)?.id : null }, {
    headers: { 'Cache-Control': 'private, no-store' },
  })
}

export async function POST(request: NextRequest, { params }: Context) {
  if (!isPublicGalleryAction(request)) return new NextResponse(null, { status: 403 })
  const sections = { overview: 'OVERVIEW', selection: 'SELECTION', results: 'RESULTS' } as const
  const section = z.enum(['overview', 'selection', 'results']).safeParse(request.nextUrl.searchParams.get('section'))
  if (!section.success) return new NextResponse(null, { status: 400 })

  const { id } = await params
  const project = await prisma.project.findFirst({
    where: {
      id, isPublic: true,
      ...(section.data === 'selection' ? { showSelectionPublicly: true } : {}),
      ...(section.data === 'results' ? { showResultsPublicly: true } : {}),
    },
    select: { id: true },
  })
  if (!project) return new NextResponse(null, { status: 404 })
  await prisma.galleryActivity.create({ data: { projectId: id, kind: 'OPENED', section: sections[section.data] } })
  return new NextResponse(null, { status: 204 })
}
