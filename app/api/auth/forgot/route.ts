import { jsonError } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const email = String(body.email || '').trim()
  if (!email.includes('@')) return jsonError('Masukkan email orang tua yang valid.', 400)
  return Response.json({ ok: true })
}
