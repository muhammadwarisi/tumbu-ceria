import { firstMeaningfulLine, getSession, jsonError, requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { toArticle, toContentQuestion } from '@/lib/mappers'
import { saveDataUrlFile } from '@/lib/uploads'
import { parseContentQuestions } from '@/lib/content-questions'
import { normalizeYouTubeUrl } from '@/lib/youtube'

export const dynamic = 'force-dynamic'

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  const denied = requireAdmin(session)
  if (denied) return denied
  const { id } = await context.params
  const existing = await prisma.educationContent.findUnique({
    where: { id },
    include: { questions: { include: { _count: { select: { answers: true } } } } },
  })
  if (!existing) return jsonError('Konten tidak ditemukan.', 404)

  const body = await request.json().catch(() => ({}))
  const title = body.title !== undefined ? String(body.title || '').trim() : existing.title
  const description = body.description !== undefined ? String(body.description || '').trim() : existing.description
  if (!title) return jsonError('Judul konten wajib diisi.', 400)
  if (!description) return jsonError('Deskripsi konten wajib diisi.', 400)

  const parsed = body.questions !== undefined ? parseContentQuestions(body.questions) : null
  if (parsed && !Array.isArray(parsed)) return jsonError(parsed.error, 400)

  const requestedIds = new Set(parsed ? parsed.map(question => question.id).filter(Boolean) as string[] : [])
  const removable = parsed ? existing.questions.filter(question => !requestedIds.has(question.id)) : []
  const protectedQuestion = removable.find(question => question._count.answers > 0)
  if (protectedQuestion) {
    return jsonError(`Pertanyaan "${protectedQuestion.questionText}" sudah memiliki jawaban dan tidak dapat dihapus. Nonaktifkan atau ubah pertanyaannya.`, 409)
  }

  const typeProvided = body.type !== undefined
  const urlProvided = body.fileUrl !== undefined
  let mediaType: string | null = existing.mediaType
  let fileUrl: string | null = existing.fileUrl

  if (typeProvided || urlProvided) {
    const requestedType = typeProvided && body.type !== null ? String(body.type).trim() : ''
    if (requestedType && requestedType !== 'Foto' && requestedType !== 'Video') {
      return jsonError('Tipe media tidak valid.', 400)
    }

    if (typeProvided && !requestedType && !urlProvided) {
      mediaType = null
      fileUrl = null
    } else if (urlProvided) {
      const rawUrl = String(body.fileUrl || '').trim()
      if (!rawUrl) return jsonError('File konten wajib diisi.', 400)

      const youtubeUrl = normalizeYouTubeUrl(rawUrl)
      if (youtubeUrl) {
        mediaType = 'Video'
        fileUrl = youtubeUrl
      } else if (requestedType === 'Video' || (!typeProvided && existing.mediaType === 'Video')) {
        return jsonError('Link YouTube tidak valid. Gunakan link video YouTube (watch, youtu.be, atau shorts).', 400)
      } else {
        try {
          fileUrl = await saveDataUrlFile(rawUrl, 'content')
          mediaType = 'Foto'
        } catch (err) {
          return jsonError(firstMeaningfulLine(err), 500)
        }
      }
    } else if (requestedType !== (existing.mediaType || '')) {
      return jsonError('Pilih media baru sesuai tipe yang dipilih.', 400)
    }
  }

  await prisma.$transaction(async tx => {
    await tx.educationContent.update({
      where: { id },
      data: {
        title,
        description,
        category: body.category !== undefined ? String(body.category || 'Edukasi') : existing.category,
        timeLabel: body.time !== undefined ? String(body.time || 'Baru') : existing.timeLabel,
        color: body.color !== undefined ? String(body.color || 'mint') : existing.color,
        mediaType,
        fileUrl,
      },
    })

    if (parsed) {
      for (const question of removable) {
        await tx.contentQuestion.delete({ where: { id: question.id } })
      }
      for (let index = 0; index < parsed.length; index += 1) {
        const input = parsed[index]
        if (input.id && existing.questions.some(question => question.id === input.id)) {
          await tx.contentQuestion.update({
            where: { id: input.id },
            data: {
              questionText: input.questionText,
              optionsJson: JSON.stringify(input.options),
              required: input.required,
              sortOrder: input.order || index + 1,
            },
          })
        } else {
          await tx.contentQuestion.create({
            data: {
              contentId: id,
              questionText: input.questionText,
              optionsJson: JSON.stringify(input.options),
              required: input.required,
              sortOrder: input.order || index + 1,
            },
          })
        }
      }
    }
  })

  const row = await prisma.educationContent.findUnique({
    where: { id },
    include: {
      questions: { orderBy: { sortOrder: 'asc' } },
      _count: { select: { views: true } },
    },
  })
  if (!row) return jsonError('Konten tidak ditemukan.', 404)
  const article = toArticle(row, false, row._count.views)
  return Response.json({ article: { ...article, questions: row.questions.map(toContentQuestion) } })
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  const denied = requireAdmin(session)
  if (denied) return denied
  const { id } = await context.params
  const existing = await prisma.educationContent.findUnique({ where: { id } })
  if (!existing) return jsonError('Konten tidak ditemukan.', 404)
  await prisma.educationContent.delete({ where: { id } })
  return Response.json({ ok: true })
}
