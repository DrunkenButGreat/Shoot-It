import path from 'node:path'
import sharp from 'sharp'
import { MODEL_IMAGE_BYTES, MODEL_IMAGE_TYPES } from '@/lib/model-media-config'

/** Resolve a recorded profile image only inside its owner's upload directory. */
export function modelImageFile(userId: string, url: string): string {
  const prefix = `/api/uploads/models/${userId}/`
  const filename = url.slice(prefix.length)
  if (!/^[\w-]+$/.test(userId) || !url.startsWith(prefix) || !/^[\w-]+\.webp(?:\.webp)?$/.test(filename)) {
    throw new Error('Invalid model image path')
  }
  return path.join(process.cwd(), 'uploads', 'models', userId, filename)
}

/** Re-encode both sizes without EXIF/GPS data, retaining the orientation and full frame. */
export async function prepareModelImage(file: File) {
  if (!file.size || file.size > MODEL_IMAGE_BYTES || !MODEL_IMAGE_TYPES.includes(file.type)) return null
  const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 80_000_000 })
  const metadata = await image.metadata()
  if (!['jpeg', 'png', 'webp'].includes(metadata.format) || (metadata.pages ?? 1) > 1) return null
  const resize = { fit: 'inside', withoutEnlargement: true } as const
  const main = await image.rotate().resize(2560, 2560, resize).webp({ quality: 90 }).toBuffer()
  const preview = await sharp(main).resize(600, 600, resize).webp({ quality: 82 }).toBuffer()
  return { main, preview }
}
