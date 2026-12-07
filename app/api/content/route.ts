import { firstMeaningfulLine, getSession, jsonError, requireAdmin, requireUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { toArticle, toContentQuestion } from '@/lib/mappers'
import { saveDataUrlFile } from '@/lib/uploads'
import { parseContentQuestions } from '@/lib/content-questions'
import { normalizeYouTubeUrl } from '@/lib/youtube'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getSession()
  const denied = requireUser(session)
  if (denied) return denied
  const [rows, views, viewCounts] = await Promise.all([
    prisma.educationContent.findMany({
      where: session!.role === 'admin' ? undefined : { status: 'active' },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.contentView.findMany({ where: { userId: session!.id } }),
    prisma.contentView.groupBy({ by: ['contentId'], _count: { _all: true } }),
  ])
  const seen = new Set(views.filter(v => v.seen).map(v => v.contentId))
  const counts = new Map(viewCounts.map(v => [v.contentId, v._count._all]))
  return Response.json({ articles: rows.map(a => toArticle(a, seen.has(a.id), counts.get(a.id) ?? 0)) })
}

export async function POST(request: Request) {
  const session = await getSession()
  const denied = requireAdmin(session)
  if (denied) return denied
  const body = await request.json().catch(() => ({}))
  const title = String(body.title || '').trim()
  const description = String(body.description || '').trim()
  const fileUrlRaw = String(body.fileUrl || '').trim()
  const rawType = body.type !== undefined && body.type !== null ? String(body.type).trim() : ''
  if (!description) return jsonError('Deskripsi konten wajib diisi.', 400)
  if (!fileUrlRaw) return jsonError('File konten wajib diunggah.', 400)
  if (rawType && rawType !== 'Foto' && rawType !== 'Video') return jsonError('Tipe media tidak valid.', 400)

  const parsed = parseContentQuestions(body.questions)
  if (!Array.isArray(parsed)) return jsonError(parsed.error, 400)

  let mediaType: 'Foto' | 'Video'
  let fileUrl: string
  const youtubeUrl = normalizeYouTubeUrl(fileUrlRaw)
  if (youtubeUrl) {
    mediaType = 'Video'
    fileUrl = youtubeUrl
  } else if (rawType === 'Video') {
    return jsonError('Link YouTube tidak valid. Gunakan link video YouTube (watch, youtu.be, atau shorts).', 400)
  } else {
    mediaType = 'Foto'
    try {
      fileUrl = await saveDataUrlFile(fileUrlRaw, 'content')
    } catch (err) {
      return jsonError(firstMeaningfulLine(err), 500)
    }
  }

  const row = await prisma.educationContent.create({
    data: {
      title: title || 'Konten edukasi',
      category: String(body.category || 'Edukasi'),
      timeLabel: String(body.time || 'Baru'),
      color: String(body.color || 'mint'),
      description,
      mediaType,
      status: 'active',
      fileUrl,
      authorId: session!.id,
      questions: {
        create: parsed.map(question => ({
          questionText: question.questionText,
          optionsJson: JSON.stringify(question.options),
          required: question.required,
          sortOrder: question.order,
        })),
      },
    },
    include: { questions: { orderBy: { sortOrder: 'asc' } } },
  })

  const article = toArticle(row, false, 0)
  return Response.json({ article: { ...article, questions: row.questions.map(toContentQuestion) } })
}
