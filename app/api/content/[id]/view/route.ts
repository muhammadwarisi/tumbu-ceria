import { getSession, jsonError, requireUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { toArticle, toContentQuestion } from '@/lib/mappers'

export const dynamic = 'force-dynamic'

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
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

  const now = new Date()
  const view = await prisma.contentView.upsert({
    where: { userId_contentId: { userId: session!.id, contentId: id } },
    update: { viewCount: { increment: 1 }, lastViewedAt: now },
    create: {
      userId: session!.id,
      contentId: id,
      seen: false,
      seenAt: now,
      viewCount: 1,
      lastViewedAt: now,
    },
  })
  const viewerCount = await prisma.contentView.count({ where: { contentId: id } })
  const article = toArticle(content, view.seen, viewerCount)
  return Response.json({ article: { ...article, questions: content.questions.map(toContentQuestion) } })
}
