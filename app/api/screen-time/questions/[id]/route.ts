import { getSession, jsonError, requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { toScreenTimeQuestion } from '@/lib/mappers'

export const dynamic = 'force-dynamic'

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  const denied = requireAdmin(session)
  if (denied) return denied
  const { id } = await context.params
  const existing = await prisma.screenTimeQuestion.findUnique({ where: { id } })
  if (!existing) return jsonError('Pertanyaan tidak ditemukan.', 404)

  const body = await request.json().catch(() => ({}))
  const week = body.week !== undefined ? Number(body.week) : existing.week
  const questionText = body.questionText !== undefined ? String(body.questionText || '').trim() : existing.questionText
  if (!Number.isInteger(week) || week < 1 || week > 12) return jsonError('Minggu harus antara 1 sampai 12.', 400)
  if (!questionText) return jsonError('Teks pertanyaan wajib diisi.', 400)

  const row = await prisma.screenTimeQuestion.update({
    where: { id },
    data: {
      week,
      questionText,
      sortOrder: body.order !== undefined ? Number(body.order) || 1 : existing.sortOrder,
      active: body.active !== undefined ? Boolean(body.active) : existing.active,
    },
  })
  return Response.json({ question: toScreenTimeQuestion(row) })
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  const denied = requireAdmin(session)
  if (denied) return denied
  const { id } = await context.params
  const existing = await prisma.screenTimeQuestion.findUnique({
    where: { id },
    include: { _count: { select: { answers: true } } },
  })
  if (!existing) return jsonError('Pertanyaan tidak ditemukan.', 404)
  if (existing._count.answers > 0) {
    return jsonError('Pertanyaan sudah memiliki jawaban. Nonaktifkan saja agar data riwayat tetap tersimpan.', 409)
  }
  await prisma.screenTimeQuestion.delete({ where: { id } })
  return Response.json({ ok: true })
}
