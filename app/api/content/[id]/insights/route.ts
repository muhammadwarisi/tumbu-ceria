import { getSession, jsonError, requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  const denied = requireAdmin(session)
  if (denied) return denied
  const { id } = await context.params
  const content = await prisma.educationContent.findUnique({
    where: { id },
    include: {
      views: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { lastViewedAt: 'desc' },
      },
      questions: {
        orderBy: { sortOrder: 'asc' },
        include: {
          answers: {
            include: { user: { select: { id: true, name: true, email: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
      },
    },
  })
  if (!content) return jsonError('Konten tidak ditemukan.', 404)

  const questions = content.questions.map(question => {
    let options: string[] = []
    try {
      const parsed = JSON.parse(question.optionsJson || '[]')
      options = Array.isArray(parsed) ? parsed.map(String) : []
    } catch {
      options = []
    }
    const counts: Record<string, number> = {}
    options.forEach(option => { counts[option] = 0 })
    const answers = question.answers.map(answer => {
      if (counts[answer.answer] !== undefined) counts[answer.answer] += 1
      return {
        id: answer.id,
        userId: answer.userId,
        userName: answer.user.name,
        userEmail: answer.user.email,
        answer: answer.answer,
        createdAt: answer.createdAt.toISOString(),
      }
    })
    return {
      id: question.id,
      questionText: question.questionText,
      options,
      required: question.required,
      counts,
      answers,
    }
  })

  return Response.json({
    totalViewers: content.views.length,
    totalViews: content.views.reduce((total, view) => total + view.viewCount, 0),
    viewers: content.views.map(view => ({
      userId: view.userId,
      name: view.user.name,
      email: view.user.email,
      viewCount: view.viewCount,
      lastViewedAt: view.lastViewedAt.toISOString(),
      seen: view.seen,
    })),
    questions,
  })
}
