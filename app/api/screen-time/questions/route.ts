import { getSession, jsonError, requireAdmin, requireUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { toScreenTimeQuestion } from '@/lib/mappers'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getSession()
  const denied = requireUser(session)
  if (denied) return denied
  const rows = await prisma.screenTimeQuestion.findMany({
    where: session!.role === 'admin' ? undefined : { active: true },
    orderBy: [{ week: 'asc' }, { sortOrder: 'asc' }],
  })
  return Response.json({ questions: rows.map(toScreenTimeQuestion) })
}

export async function POST(request: Request) {
  const session = await getSession()
  const denied = requireAdmin(session)
  if (denied) return denied
  const body = await request.json().catch(() => ({}))
  const week = Number(body.week)
  const questionText = String(body.questionText || '').trim()
  if (!Number.isInteger(week) || week < 1 || week > 12) return jsonError('Minggu harus antara 1 sampai 12.', 400)
  if (!questionText) return jsonError('Teks pertanyaan wajib diisi.', 400)
  const order = Number(body.order)
  const active = body.active !== false

  const row = await prisma.screenTimeQuestion.create({
    data: { week, questionText, sortOrder: Number.isFinite(order) && order > 0 ? order : 1, active },
  })
  return Response.json({ question: toScreenTimeQuestion(row) })
}
