import { getSession, jsonError, requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { toKpspAssessment } from '@/lib/mappers'
import { isValidKpspScore } from '@/lib/kpsp'

export const dynamic = 'force-dynamic'

function assessmentLabel(number: number) {
  return number === 1 ? 'pertama' : 'kedua'
}

function isUniqueConstraintError(error: unknown) {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && (error as { code?: string }).code === 'P2002'
}

export async function POST(request: Request) {
  const session = await getSession()
  const denied = requireAdmin(session)
  if (denied) return denied

  const body = await request.json().catch(() => ({}))
  const childId = String(body.childId || '')
  const score = Number(body.score)
  const assessmentNumber = Number(body.assessmentNumber)
  if (!childId) return jsonError('Pilih anak terlebih dahulu.', 400)
  if (assessmentNumber !== 1 && assessmentNumber !== 2) return jsonError('Penilaian harus nomor 1 atau 2.', 400)
  if (!isValidKpspScore(score)) return jsonError('Nilai KPSP harus bilangan bulat 1 sampai 10.', 400)

  const child = await prisma.child.findUnique({ where: { id: childId }, select: { id: true } })
  if (!child) return jsonError('Data anak tidak ditemukan.', 404)

  if (assessmentNumber === 2) {
    const first = await prisma.kpspAssessment.findUnique({
      where: { childId_assessmentNumber: { childId, assessmentNumber: 1 } },
      select: { id: true },
    })
    if (!first) return jsonError('Penilaian pertama belum diterbitkan.', 409)
  }

  const existing = await prisma.kpspAssessment.findUnique({
    where: { childId_assessmentNumber: { childId, assessmentNumber } },
    select: { id: true },
  })
  if (existing) {
    return jsonError(`Penilaian ${assessmentLabel(assessmentNumber)} untuk anak ini sudah diterbitkan.`, 409)
  }

  try {
    const row = await prisma.kpspAssessment.create({
      data: { childId, assessmentNumber, score, assessedById: session!.id },
      include: { assessedBy: { select: { name: true } } },
    })
    return Response.json({ assessment: toKpspAssessment(row, row.assessedBy.name) })
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return jsonError(`Penilaian ${assessmentLabel(assessmentNumber)} untuk anak ini sudah diterbitkan.`, 409)
    }
    throw error
  }
}
