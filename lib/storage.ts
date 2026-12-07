import { Buffer } from 'node:buffer'
import { randomUUID } from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const IMAGE_MIME_EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
}

const IMAGE_EXTENSION_MIMES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
}

let storageClient: SupabaseClient | null = null

export function getStorageBucket() {
  return process.env.SUPABASE_STORAGE_BUCKET || 'content'
}

export function isStorageConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
}

function storageBaseUrl() {
  return (process.env.SUPABASE_URL || '').replace(/\/+$/, '')
}

function getStorageClient() {
  if (!isStorageConfigured()) {
    throw new Error('Supabase Storage belum dikonfigurasi. Set SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY.')
  }
  if (!storageClient) {
    storageClient = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }
  return storageClient
}

export function isSupportedImageMime(contentType: string) {
  return Boolean(IMAGE_MIME_EXTENSIONS[contentType.toLowerCase()])
}

export function extensionForImage(contentType: string, fileName = '') {
  const mime = contentType.toLowerCase()
  if (IMAGE_MIME_EXTENSIONS[mime]) return IMAGE_MIME_EXTENSIONS[mime]
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  return IMAGE_EXTENSION_MIMES[ext] ? ext : ''
}

function imagePath(extension: string, prefix: string) {
  const now = new Date()
  const year = now.getUTCFullYear()
  const month = String(now.getUTCMonth() + 1).padStart(2, '0')
  return `${prefix}/${year}/${month}/${randomUUID()}.${extension}`
}

export function contentPublicUrl(path: string) {
  const base = storageBaseUrl()
  const bucket = encodeURIComponent(getStorageBucket())
  const encodedPath = path.split('/').map(encodeURIComponent).join('/')
  return `${base}/storage/v1/object/public/${bucket}/${encodedPath}`
}

export async function createImageUploadTarget(fileName: string, contentType: string) {
  const extension = extensionForImage(contentType, fileName)
  if (!extension) {
    throw new Error('Format gambar tidak didukung. Gunakan JPG, PNG, WEBP, GIF, atau AVIF.')
  }

  const path = imagePath(extension, 'images')
  const supabase = getStorageClient()
  const { data, error } = await supabase.storage.from(getStorageBucket()).createSignedUploadUrl(path)
  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Gagal membuat URL upload gambar.')
  }

  const signedUrl = data.signedUrl.startsWith('http')
    ? data.signedUrl
    : `${storageBaseUrl()}${data.signedUrl.startsWith('/') ? '' : '/'}${data.signedUrl}`

  return { signedUrl, path, publicUrl: contentPublicUrl(path) }
}

export async function uploadImageBuffer(buffer: Buffer, contentType: string, prefix = 'images') {
  const extension = extensionForImage(contentType)
  if (!extension) {
    throw new Error('Format gambar tidak didukung. Gunakan JPG, PNG, WEBP, GIF, atau AVIF.')
  }

  const path = imagePath(extension, prefix)
  const supabase = getStorageClient()
  const { error } = await supabase.storage.from(getStorageBucket()).upload(path, buffer, {
    contentType,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw new Error(error.message)
  return contentPublicUrl(path)
}

export async function uploadImageDataUrl(dataUrl: string, prefix = 'legacy') {
  const match = dataUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i)
  if (!match) return null
  const contentType = match[1].toLowerCase()
  if (!isSupportedImageMime(contentType)) return null
  const buffer = Buffer.from(match[2], 'base64')
  return uploadImageBuffer(buffer, contentType, prefix)
}
