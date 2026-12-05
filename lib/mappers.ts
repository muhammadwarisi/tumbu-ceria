import type {
  Account,
  Article,
  Child,
  ContentQuestion,
  FormResponse,
  KpspAssessment,
  Question,
  QuestionType,
  ScreenTimeAnswer,
  ScreenTimeQuestion,
} from './types'
import { ageFromBirth } from './age'
import { kpspCategory } from './kpsp'

export function initialsFromName(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

const COLORS = ['mint', 'peach', 'lavender', 'blue']

export function colorForIndex(index: number) {
  return COLORS[index % COLORS.length]
}

function parseOptions(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

export function toAccount(user: { id: string; name: string; email: string; phone: string; role: string; status: string }): Account {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role as Account['role'],
    status: user.status,
  }
}

export function toChild(
  child: {
    id: string
    parentId: string
    name: string
    birth: string
    gender: string
    status: string
    initials: string
    color: string
  },
  pretest: boolean,
): Child {
  return {
    id: child.id,
    parentId: child.parentId,
    name: child.name,
    birth: child.birth,
    age: ageFromBirth(child.birth),
    gender: child.gender,
    status: child.status,
    initials: child.initials || initialsFromName(child.name),
    color: child.color,
    pretest,
  }
}

export function toQuestion(row: {
  id: string
  questionText: string
  category: string
  questionType: string
  optionsJson: string
  required: boolean
  active: boolean
  sortOrder: number
  description: string | null
}): Question {
  const qType = row.questionType as QuestionType
  return {
    questionId: row.id,
    questionText: row.questionText,
    category: row.category,
    questionType: qType,
    options: parseOptions(row.optionsJson),
    required: row.required,
    active: row.active,
    order: row.sortOrder,
    id: row.id,
    title: row.questionText,
    form: row.category,
    type: qType,
    status: row.active ? 'active' : 'inactive',
    description: row.description || undefined,
  }
}

export function toArticle(
  row: {
    id: string
    title: string
    category: string
    timeLabel: string
    color: string
    description: string
    mediaType: string | null
    status: string
    fileUrl: string | null
  },
  seen: boolean,
  viewerCount: number,
): Article {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    time: row.timeLabel,
    color: row.color,
    description: row.description,
    type: row.mediaType || undefined,
    status: row.status,
    fileUrl: row.fileUrl || undefined,
    seen,
    viewerCount,
    questions: [],
  }
}

export function toContentQuestion(row: {
  id: string
  contentId: string
  questionText: string
  optionsJson: string
  required: boolean
  sortOrder: number
}): ContentQuestion {
  return {
    id: row.id,
    contentId: row.contentId,
    questionText: row.questionText,
    options: parseOptions(row.optionsJson),
    required: row.required,
    order: row.sortOrder,
  }
}

export function toKpspAssessment(
  row: { id: string; childId: string; assessmentNumber: number; score: number; assessedById: string; publishedAt: Date },
  assessedByName: string,
): KpspAssessment {
  return {
    id: row.id,
    childId: row.childId,
    assessmentNumber: row.assessmentNumber,
    score: row.score,
    category: kpspCategory(row.score),
    assessedById: row.assessedById,
    assessedByName,
    publishedAt: row.publishedAt.toISOString(),
  }
}

export function toScreenTimeQuestion(row: {
  id: string
  week: number
  questionText: string
  sortOrder: number
  active: boolean
}): ScreenTimeQuestion {
  return {
    id: row.id,
    week: row.week,
    questionText: row.questionText,
    order: row.sortOrder,
    active: row.active,
  }
}

export function toScreenTimeAnswer(row: {
  id: string
  questionId: string
  childId: string
  minutes: number
  answeredById: string
  updatedAt: Date
}): ScreenTimeAnswer {
  return {
    id: row.id,
    questionId: row.questionId,
    childId: row.childId,
    minutes: row.minutes,
    answeredById: row.answeredById,
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function toResponse(row: { id: string; formName: string; childId: string; accountId: string; date: string; answersJson: string }): FormResponse {
  let answers: Record<string, string> = {}
  try {
    const parsed = JSON.parse(row.answersJson || '{}')
    if (parsed && typeof parsed === 'object') answers = parsed
  } catch {
    answers = {}
  }
  return {
    id: row.id,
    formName: row.formName,
    childId: row.childId,
    accountId: row.accountId,
    date: row.date,
    answers,
  }
}
