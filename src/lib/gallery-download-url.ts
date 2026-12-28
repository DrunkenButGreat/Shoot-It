export function galleryDownloadUrl(path: string) {
  if (!/^\/api\/uploads\/(selection|results)\//.test(path)) return path
  const url = new URL(path, 'https://gallery.invalid')
  url.searchParams.set('galleryDownload', '1')
  return url.pathname + url.search
}
