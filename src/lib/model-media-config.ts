import { appConfig } from '@/config/app.config'

export const MODEL_IMAGE_LIMIT = 10
export const MODEL_IMAGE_BYTES = Math.min(20 * 1024 * 1024, appConfig.limits.maxUploadSize)
export const MODEL_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
