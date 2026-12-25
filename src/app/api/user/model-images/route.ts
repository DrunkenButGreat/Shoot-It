import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { queueFileCleanup } from '@/lib/file-cleanup'
import { generateSecureFilename } from '@/lib/file-utils'
import { modelImageFile, prepareModelImage } from '@/lib/model-media'
import { MODEL_IMAGE_BYTES, MODEL_IMAGE_LIMIT } from '@/lib/model-media-config'
import prisma from '@/lib/prisma'

type Mutation =
  | { action: 'upload'; id: string | null; kind: 'POLA' | 'CURRENT'; data: NonNullable<Awaited<ReturnType<typeof prepareModelImage>>> }
  | { action: 'primary' | 'delete'; id: string }

const invalid = (status: number) => new NextResponse(null, { status })

async function changeImages(userId: string, change: Mutation) {
  const staged: string[] = []
  try {
    return await prisma.$transaction(async tx => {
      // Serialize even the first two uploads, when no image row exists to lock yet.
      const owner = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "User" WHERE id = ${userId} AND "profileType" = 'MODEL' FOR UPDATE
      `
      if (!owner.length) return invalid(403)
      const list = () => tx.modelImage.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true, kind: true, path: true, thumbnail: true, isPrimary: true, createdAt: true },
      })
      const images = await list()
      const current = images.find(image => image.id === change.id)
      if (change.id && !current) return invalid(404)
      if (change.action === 'upload') {
        if (current && current.kind !== change.kind) return invalid(400)
        const group = images.filter(image => image.kind === change.kind)
        if (!current && group.length >= MODEL_IMAGE_LIMIT) return invalid(409)

        const name = generateSecureFilename('image.webp')
        const prefix = `/api/uploads/models/${userId}/`
        const urls = { path: prefix + name, thumbnail: prefix + `preview_${name}.webp` }
        const file = modelImageFile(userId, urls.path)
        const preview = modelImageFile(userId, urls.thumbnail)
        await mkdir(path.dirname(file), { recursive: true })
        await writeFile(file, change.data.main, { flag: 'wx' })
        staged.push(file)
        await writeFile(preview, change.data.preview, { flag: 'wx' })
        staged.push(preview)
        // A stale tab must not be able to delete a replacement with an old image ID.
        if (current) await tx.modelImage.delete({ where: { id: current.id } })
        await tx.modelImage.create({ data: {
          ...urls, userId, kind: change.kind, createdAt: current?.createdAt,
          isPrimary: current?.isPrimary ?? (change.kind === 'POLA' && !group.length),
        } })
      } else if (current && change.action === 'primary') {
        if (current.kind !== 'POLA') return invalid(400)
        await tx.modelImage.updateMany({ where: { userId, isPrimary: true }, data: { isPrimary: false } })
        await tx.modelImage.update({ where: { id: current.id }, data: { isPrimary: true } })
      } else if (current) {
        await tx.modelImage.delete({ where: { id: current.id } })
        if (current.isPrimary) {
          const next = images.find(image => image.kind === 'POLA' && image.id !== current.id)
          if (next) await tx.modelImage.update({ where: { id: next.id }, data: { isPrimary: true } })
        }
      }
      if (current && change.action !== 'primary') {
        await queueFileCleanup(tx, [current.path, current.thumbnail], `models/${userId}`)
      }
      return NextResponse.json({ images: await list() }, { status: current ? 200 : 201 })
    })
  } catch (error) {
    await Promise.allSettled(staged.map(file => unlink(file)))
    console.error('Model image change failed', error)
    return invalid(500)
  }
}

export async function POST(request: Request) {
  const userId = (await auth())?.user?.id
  if (!userId) return invalid(401)
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { profileType: true } })
  if (user?.profileType !== 'MODEL') return invalid(403)
  if (Number(request.headers.get('content-length')) > MODEL_IMAGE_BYTES + 65536) return invalid(413)
  const form = await request.formData().catch(() => null)
  if (!form) return invalid(400)
  const file = form.get('file')
  const kind = form.get('kind')
  const id = form.get('id')
  if (!(file instanceof File) || (kind !== 'POLA' && kind !== 'CURRENT')) return invalid(400)
  if (id !== null && (typeof id !== 'string' || !id)) return invalid(400)
  const data = await prepareModelImage(file).catch(() => null)
  if (!data) return invalid(400)
  return changeImages(userId, { action: 'upload', id, kind, data })
}

async function changeExisting(request: Request, action: 'primary' | 'delete') {
  const userId = (await auth())?.user?.id
  if (!userId) return invalid(401)
  const body = await request.json().catch(() => null)
  if (typeof body?.id !== 'string' || !body.id) return invalid(400)
  return changeImages(userId, { action, id: body.id })
}

export const PATCH = (request: Request) => changeExisting(request, 'primary')
export const DELETE = (request: Request) => changeExisting(request, 'delete')
