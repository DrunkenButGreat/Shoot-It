import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { appConfig } from '@/config/app.config'
import { generateSecureFilename, isVideoFile, validateUpload } from '@/lib/file-utils'
import { generateResultPreview, getImageMetadata } from '@/lib/image-processing'
import { prepareModelImage } from '@/lib/model-media'
import { MODEL_IMAGE_BYTES, MODEL_IMAGE_TYPES } from '@/lib/model-media-config'

export class ApplicationImageError extends Error {}

type Upload = { isPola: boolean; file: File }

export function applicationUploads(form: FormData, model: boolean, usesModelProfile: boolean) {
  const uploads: Upload[] = []
  const max = Number(process.env.MAX_APPLICATION_IMAGES) || 10
  const files = form.getAll('images')
  const pola = form.get('pola')
  if (model && !usesModelProfile && !pola) throw new ApplicationImageError('polaRequired')
  if (pola && (!model || usesModelProfile)) throw new ApplicationImageError('invalidData')
  if (files.length + Number(!!pola) > max) throw new ApplicationImageError('tooMany')

  function add(file: FormDataEntryValue, isPola: boolean) {
    if (!(file instanceof File) || !file.size || isVideoFile(file) ||
        (model ? !MODEL_IMAGE_TYPES.includes(file.type) || file.size > MODEL_IMAGE_BYTES :
          !validateUpload(file, 10 * 1024 * 1024).valid)) {
      throw new ApplicationImageError('invalidImage')
    }
    uploads.push({ file, isPola })
  }

  if (pola) add(pola, true)
  for (const file of files) add(file, false)
  if (uploads.reduce((sum, { file }) => sum + file.size, 0) >= appConfig.limits.maxUploadSize) {
    throw new ApplicationImageError('totalSize')
  }
  return uploads
}

// Only files selected for this submission are stored here. Profile images remain live.
export async function storeApplicationImages(uploads: Upload[], directory: string, url: string, model: boolean) {
  const images = []
  if (uploads.length) await mkdir(directory, { recursive: true })
  for (const { file, isPola } of uploads) {
    const stored = generateSecureFilename(model ? 'image.webp' : file.name)
    const target = path.join(directory, stored)
    const preview = `preview_${stored}.webp`
    const thumbnail = path.join(directory, preview)
    if (model) {
      const prepared = await prepareModelImage(file).catch(() => null)
      if (!prepared) throw new ApplicationImageError('invalidImage')
      await writeFile(target, prepared.main)
      await writeFile(thumbnail, prepared.preview)
    } else {
      await writeFile(target, Buffer.from(await file.arrayBuffer()))
      await generateResultPreview(target, thumbnail).catch(() => { throw new ApplicationImageError('invalidImage') })
    }
    const { width, height, size } = await getImageMetadata(target)
    images.push({
      filename: file.name, path: `${url}/${stored}`, thumbnail: `${url}/${preview}`,
      width, height, size, isPola,
    })
  }
  return images
}
