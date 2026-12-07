import { firstMeaningfulLine, getSession, jsonError, requireAdmin } from '@/lib/auth'
import { createImageUploadTarget, isStorageConfigured, isSupportedImageMime } from '@/lib/storage'

export const dynamic = 'force-dynamic'

const MAX_IMAGE_BYTES = 15 * 1024 * 1024

export async function POST(request: Request) {
  const session = await getSession()
  const denied = requireAdmin(session)
  if (denied) return denied

  if (!isStorageConfigured()) {
    return jsonError('Supabase Storage belum dikonfigurasi. Set SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY.', 503)
  }

  const body = await request.json().catch(() => ({}))
  const fileName = String(body.fileName || '').trim()
  const contentType = String(body.contentType || '').trim().toLowerCase()
  const size = Number(body.size || 0)

  if (!fileName) return jsonError('Nama file wajib diisi.', 400)
  if (!isSupportedImageMime(contentType)) {
    return jsonError('Format gambar tidak didukung. Gunakan JPG, PNG, WEBP, GIF, atau AVIF.', 400)
  }
  if (Number.isFinite(size) && size > MAX_IMAGE_BYTES) {
    return jsonError('Ukuran gambar maksimal 15 MB.', 400)
  }

  try {
    const target = await createImageUploadTarget(fileName, contentType)
    return Response.json(target)
  } catch (err) {
    console.error('[uploads/sign] gagal:', err)
    return jsonError(firstMeaningfulLine(err), 500)
  }
}
