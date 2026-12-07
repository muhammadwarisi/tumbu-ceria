import { isStorageConfigured, uploadImageDataUrl } from './storage'

export async function saveDataUrlFile(dataUrl: string, prefix = 'legacy') {
  if (!dataUrl) return ''
  if (dataUrl.startsWith('/') || dataUrl.startsWith('http://') || dataUrl.startsWith('https://')) return dataUrl
  if (!dataUrl.startsWith('data:')) return dataUrl

  if (isStorageConfigured()) {
    const url = await uploadImageDataUrl(dataUrl, prefix)
    if (url) return url
    throw new Error('Format media lama tidak didukung. Gunakan gambar JPG, PNG, WEBP, GIF, atau AVIF.')
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('Supabase Storage belum dikonfigurasi untuk menyimpan gambar.')
  }

  return dataUrl
}
