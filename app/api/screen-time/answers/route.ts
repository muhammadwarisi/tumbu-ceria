import { getSession, jsonError, requireUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { toScreenTimeAnswer } from '@/lib/mappers'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const session = await getSession()
  const denied = requireUser(session)
  if (denied) return denied
  if (session!.role !== 'parent') return jsonError('Hanya orang tua yang dapat mengisi screen time.', 403)

  const body = await request.json().catch(() => ({}))
  const childId = String(body.childId || '')
  const week = Number(body.week)
  const submitted = body.answers && typeof body.answers === 'object' ? (body.answers as Record<string, unknown>) : {}
  if (!childId) return jsonError('Pilih anak terlebih dahulu.', 400)
  if (!Number.isInteger(week) || week < 1 || week > 12) return jsonError('Minggu harus antara 1 sampai 12.', 400)

  const child = await prisma.child.findUnique({ where: { id: childId }, select: { id: true, parentId: true } })
  if (!child || child.parentId !== session!.id) return jsonError('Data anak tidak ditemukan.', 403)

  const questions = await prisma.screenTimeQuestion.findMany({
    where: { week, active: true },
    orderBy: [{ sortOrder: 'asc' }],
  })
  if (questions.length === 0) return jsonError('Belum ada pertanyaan aktif untuk minggu ini.', 400)

  const values: { questionId: string; minutes: number }[] = []
  for (const question of questions) {
    const raw = submitted[question.id]
    if (raw === undefined || raw === null || String(raw).trim() === '') {
      return jsonError(`Pertanyaan "${question.questionText}" wajib diisi.`, 400)
    }
    const minutes = Number(raw)
    if (!Number.isInteger(minutes) || minutes < 0) {
      return jsonError(`Nilai untuk "${question.questionText}" harus berupa bilangan bulat menit 0 atau lebih.`, 400)
    }
    values.push({ questionId: question.id, minutes })
  }

  await prisma.$transaction(
    values.map(item => prisma.screenTimeAnswer.upsert({
      where: { questionId_childId: { questionId: item.questionId, childId } },
      update: { minutes: item.minutes, answeredById: session!.id },
      create: { questionId: item.questionId, childId, minutes: item.minutes, answeredById: session!.id },
    })),
  )

  const rows = await prisma.screenTimeAnswer.findMany({
    where: { childId, questionId: { in: questions.map(question => question.id) } },
  })
  return Response.json({ answers: rows.map(toScreenTimeAnswer) })
}
