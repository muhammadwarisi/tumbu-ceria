export type Role = 'parent' | 'admin'

export type Account = {
  id: string
  name: string
  email: string
  phone: string
  password?: string
  role: Role
  status?: string
}

export type Child = {
  id: string
  name: string
  birth: string
  age: string
  gender: string
  status: string
  initials: string
  color: string
  pretest: boolean
  parentId: string
}

export type QuestionType = 'SHORT_ANSWER' | 'PARAGRAPH' | 'MULTIPLE_CHOICE' | 'CHECKBOX' | 'YES_NO' | 'NUMBER'

export interface Question {
  questionId: string
  questionText: string
  category: string
  questionType: QuestionType
  options: string[]
  required: boolean
  active: boolean
  order: number
  id: string
  title: string
  form: string
  type: QuestionType | string
  status: 'active' | 'inactive'
  description?: string
}

export type ContentQuestion = {
  id: string
  contentId: string
  questionText: string
  options: string[]
  required: boolean
  order: number
}

export type Article = {
  id: string
  title: string
  category: string
  time: string
  color: string
  seen?: boolean
  description?: string
  type?: string
  status?: string
  fileUrl?: string
  viewerCount: number
  questions: ContentQuestion[]
  myAnswers?: Record<string, string>
}

export type ContentAnswerRow = {
  id: string
  userId: string
  userName: string
  userEmail: string
  answer: string
  createdAt: string
}

export type ContentQuestionInsight = {
  id: string
  questionText: string
  options: string[]
  required: boolean
  counts: Record<string, number>
  answers: ContentAnswerRow[]
}

export type ContentViewer = {
  userId: string
  name: string
  email: string
  viewCount: number
  lastViewedAt: string
  seen: boolean
}

export type ContentInsight = {
  totalViewers: number
  totalViews: number
  viewers: ContentViewer[]
  questions: ContentQuestionInsight[]
}

export type FormResponse = {
  id: string
  formName: string
  childId: string
  accountId: string
  date: string
  answers: Record<string, string>
}

export type KpspCategory = 'Penyimpangan' | 'Meragukan' | 'Sesuai'

export type KpspAssessment = {
  id: string
  childId: string
  assessmentNumber: number
  score: number
  category: KpspCategory
  assessedById: string
  assessedByName: string
  publishedAt: string
}

export type ScreenTimeQuestion = {
  id: string
  week: number
  questionText: string
  order: number
  active: boolean
}

export type ScreenTimeAnswer = {
  id: string
  questionId: string
  childId: string
  minutes: number
  answeredById: string
  updatedAt: string
}
