import { prisma } from './prisma'
import {
  toAccount,
  toArticle,
  toChild,
  toContentQuestion,
  toKpspAssessment,
  toQuestion,
  toResponse,
  toScreenTimeAnswer,
  toScreenTimeQuestion,
} from './mappers'
import type { ContentQuestion } from './types'

export async function loadBootstrap(session: { id: string; role: 'parent' | 'admin' }) {
  const isAdmin = session.role === 'admin'
  const [
    childrenRows,
    submissions,
    questions,
    articles,
    views,
    accounts,
    kpspRows,
    contentQuestionRows,
    contentAnswerRows,
    screenTimeQuestionRows,
    screenTimeAnswerRows,
    viewCounts,
  ] = await Promise.all([
    prisma.child.findMany({
      where: isAdmin ? undefined : { parentId: session.id },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.pretestSubmission.findMany({
      where: isAdmin ? undefined : { accountId: session.id },
    }),
    prisma.pretestQuestion.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.educationContent.findMany({
      where: isAdmin ? undefined : { status: 'active' },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.contentView.findMany({ where: { userId: session.id } }),
    isAdmin ? prisma.user.findMany({ where: { role: 'parent' }, orderBy: { createdAt: 'desc' } }) : Promise.resolve([]),
    prisma.kpspAssessment.findMany({
      where: isAdmin ? undefined : { child: { parentId: session.id } },
      include: { assessedBy: { select: { name: true } } },
      orderBy: { publishedAt: 'asc' },
    }),
    prisma.contentQuestion.findMany({
      where: isAdmin ? undefined : { content: { status: 'active' } },
      orderBy: [{ contentId: 'asc' }, { sortOrder: 'asc' }],
    }),
    isAdmin
      ? Promise.resolve([])
      : prisma.contentAnswer.findMany({ where: { userId: session.id } }),
    prisma.screenTimeQuestion.findMany({
      orderBy: [{ week: 'asc' }, { sortOrder: 'asc' }],
    }),
    prisma.screenTimeAnswer.findMany({
      where: isAdmin ? undefined : { child: { parentId: session.id } },
      orderBy: { updatedAt: 'asc' },
    }),
    prisma.contentView.groupBy({ by: ['contentId'], _count: { _all: true } }),
  ])

  const pretestChildIds = new Set(submissions.filter(s => s.formName === 'Pre-Test').map(s => s.childId))
  const viewByContent = new Map(views.map(v => [v.contentId, v]))
  const viewerCountByContent = new Map(viewCounts.map(v => [v.contentId, v._count._all]))

  const questionsByContent = new Map<string, ContentQuestion[]>()
  const contentIdByQuestion = new Map<string, string>()
  contentQuestionRows.forEach(row => {
    const question = toContentQuestion(row)
    contentIdByQuestion.set(question.id, question.contentId)
    const list = questionsByContent.get(question.contentId) || []
    list.push(question)
    questionsByContent.set(question.contentId, list)
  })

  const answerByQuestion = new Map(contentAnswerRows.map(row => [row.questionId, row.answer]))
  const myAnswersByContent = new Map<string, Record<string, string>>()
  answerByQuestion.forEach((answer, questionId) => {
    const contentId = contentIdByQuestion.get(questionId)
    if (!contentId) return
    const answers = myAnswersByContent.get(contentId) || {}
    answers[questionId] = answer
    myAnswersByContent.set(contentId, answers)
  })

  return {
    children: childrenRows.map(c => toChild(c, pretestChildIds.has(c.id))),
    articles: articles.map(a => ({
      ...toArticle(a, viewByContent.get(a.id)?.seen ?? false, viewerCountByContent.get(a.id) ?? 0),
      questions: questionsByContent.get(a.id) || [],
      myAnswers: myAnswersByContent.get(a.id) || {},
    })),
    questions: questions.map(toQuestion),
    responses: submissions.map(toResponse),
    accounts: accounts.map(toAccount),
    kpspAssessments: kpspRows.map(row => toKpspAssessment(row, row.assessedBy.name)),
    screenTimeQuestions: screenTimeQuestionRows.map(toScreenTimeQuestion),
    screenTimeAnswers: screenTimeAnswerRows.map(toScreenTimeAnswer),
  }
}
