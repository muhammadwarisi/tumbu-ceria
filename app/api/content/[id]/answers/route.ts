import { getSession, jsonError, requireUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  const denied = requireUser(session)
  if (denied) return denied
  if (session!.role !== 'parent') return jsonError('Akses ditolak.', 403)
  const { id } = await context.params
  const content = await prisma.educationContent.findUnique({
    where: { id },
    include: { questions: { orderBy: { sortOrder: 'asc' } } },
  })
  if (!content || content.status !== 'active') return jsonError('Konten tidak ditemukan.', 404)
  if (content.questions.length === 0) return jsonError('Konten ini tidak memiliki pertanyaan.', 400)

  const body = await request.json().catch(() => ({}))
  const submitted = body.answers && typeof body.answers === 'object' ? (body.answers as Record<string, unknown>) : {}
  const toSave: { questionId: string; answer: string }[] = []

  for (const question of content.questions) {
    let options: string[] = []
    try {
      const parsed = JSON.parse(question.optionsJson || '[]')
      options = Array.isArray(parsed) ? parsed.map(String) : []
    } catch {
      options = []
    }
    const answer = String(submitted[question.id] ?? '').trim()
    if (!answer) {
      if (question.required) return jsonError(`Pertanyaan "${question.questionText}" wajib dijawab.`, 400)
      continue
    }
    if (!options.includes(answer)) return jsonError(`Jawaban untuk "${question.questionText}" tidak valid.`, 400)
    toSave.push({ questionId: question.id, answer })
  }

  if (toSave.length === 0) return jsonError('Minimal satu pertanyaan harus dijawab.', 400)

  const existing = await prisma.contentAnswer.findFirst({
    where: { userId: session!.id, questionId: { in: toSave.map(item => item.questionId) } },
  })
  if (existing) return jsonError('Jawaban untuk konten ini sudah pernah dikirim dan tidak dapat diubah.', 409)

  await prisma.contentAnswer.createMany({
    data: toSave.map(item => ({ questionId: item.questionId, userId: session!.id, answer: item.answer })),
  })

  const answers: Record<string, string> = {}
  toSave.forEach(item => { answers[item.questionId] = item.answer })
  return Response.json({ answers })
}
