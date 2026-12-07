import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { prisma } from './prisma'

const COOKIE = 'tc_session'

function secret() {
  const value = process.env.AUTH_SECRET?.trim()
  if (value) {
    if (process.env.NODE_ENV === 'production' && value.length < 32) {
      throw new Error('AUTH_SECRET minimal 32 karakter di production.')
    }
    return new TextEncoder().encode(value)
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET wajib diisi di production.')
  }
  return new TextEncoder().encode('tumbuh-ceria-dev-auth-secret-ganti-di-produksi-32+')
}

/** Ambil baris pertama yang bermakna dari pesan error (dipakai di error handler API). */
export function firstMeaningfulLine(err: unknown): string {
  if (!(err instanceof Error)) return 'Kesalahan server yang tidak diketahui.'
  const lines = String(err.message).split('\n').map(l => l.trim()).filter(Boolean)
  const errorLine = lines.find(l => /^error:/i.test(l))
  const summary = errorLine || lines.slice(0, 4).join(' · ')
  return summary.slice(0, 300)
}

export type SessionUser = {
  id: string
  email: string
  name: string
  phone: string
  role: 'parent' | 'admin'
  status: string
}

export async function signSession(user: { id: string; email: string; role: string }, remember: boolean) {
  const token = await new SignJWT({ email: user.email, role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(remember ? '30d' : '7d')
    .sign(secret())

  const store = await cookies()
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7,
  })
}

export async function clearSession() {
  const store = await cookies()
  store.delete(COOKIE)
}

export type SessionClaims = { id: string; role: 'parent' | 'admin' }

// Hanya decode token (tanpa query DB) — dipakai bootstrap agar verifikasi user
// berjalan paralel dengan query data.
export async function getSessionClaims(): Promise<SessionClaims | null> {
  const store = await cookies()
  const token = store.get(COOKIE)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret())
    const id = String(payload.sub || '')
    if (!id) return null
    return { id, role: payload.role === 'admin' ? 'admin' : 'parent' }
  } catch {
    return null
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const claims = await getSessionClaims()
  if (!claims) return null
  try {
    const user = await prisma.user.findUnique({ where: { id: claims.id } })
    if (!user || user.status !== 'active') return null
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      role: user.role as 'parent' | 'admin',
      status: user.status,
    }
  } catch {
    return null
  }
}

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status })
}

export function requireUser(session: SessionUser | null) {
  if (!session) return jsonError('Sesi tidak valid. Silakan masuk kembali.', 401)
  return null
}

export function requireAdmin(session: SessionUser | null) {
  const auth = requireUser(session)
  if (auth) return auth
  if (session!.role !== 'admin') return jsonError('Akses ditolak.', 403)
  return null
}
