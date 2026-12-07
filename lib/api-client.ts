import type {
  Account,
  Article,
  Child,
  ContentInsight,
  FormResponse,
  KpspAssessment,
  Question,
  ScreenTimeAnswer,
  ScreenTimeQuestion,
} from './types'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (init?.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const res = await fetch(path, { credentials: 'include', ...init, headers })
  const raw = await res.text()
  let data: unknown = {}
  if (raw) {
    try {
      data = JSON.parse(raw)
    } catch {
      data = { error: raw.slice(0, 300) }
    }
  }
  if (!res.ok) {
    const message =
      (data as { error?: string }).error ||
      (res.status ? `Permintaan gagal (HTTP ${res.status})` : 'Permintaan gagal')
    throw new Error(message)
  }
  return data as T
}

export type ContentQuestionInput = {
  id?: string
  questionText: string
  options: string[]
  required?: boolean
  order?: number
}

export type ContentMediaType = 'Foto' | 'Video'

export type ContentPayload = {
  title?: string
  category?: string
  time?: string
  color?: string
  description: string
  type?: ContentMediaType
  fileUrl?: string
  questions?: ContentQuestionInput[]
}

export type BootstrapPayload = {
  account: Account
  children: Child[]
  articles: Article[]
  questions: Question[]
  responses: FormResponse[]
  accounts: Account[]
  kpspAssessments: KpspAssessment[]
  screenTimeQuestions: ScreenTimeQuestion[]
  screenTimeAnswers: ScreenTimeAnswer[]
}

export const api = {
  login(body: { identifier: string; password: string; role: 'parent' | 'admin'; remember?: boolean }) {
    return request<{ account: Account }>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) })
  },
  register(body: { name: string; email: string; phone: string; password: string }) {
    return request<{ account: Account }>('/api/auth/register', { method: 'POST', body: JSON.stringify(body) })
  },
  forgot(email: string) {
    return request<{ ok: boolean }>('/api/auth/forgot', { method: 'POST', body: JSON.stringify({ email }) })
  },
  logout() {
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST', body: JSON.stringify({}) })
  },
  me() {
    return request<{ account: Account | null }>('/api/auth/me')
  },
  bootstrap() {
    return request<BootstrapPayload>('/api/bootstrap')
  },
  updateProfile(body: { name: string; email: string; phone: string; password?: string }) {
    return request<{ account: Account }>('/api/profile', { method: 'PATCH', body: JSON.stringify(body) })
  },
  createChild(body: { name: string; birth: string; gender: string }) {
    return request<{ child: Child }>('/api/children', { method: 'POST', body: JSON.stringify(body) })
  },
  updateChild(id: string, body: { name: string; birth: string; gender: string }) {
    return request<{ child: Child }>(`/api/children/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
  },
  deleteChild(id: string) {
    return request<{ ok: boolean }>(`/api/children/${id}`, { method: 'DELETE' })
  },
  saveQuestion(body: Partial<Question> & { questionText: string; questionType: string }) {
    return request<{ question: Question }>('/api/questions', { method: 'POST', body: JSON.stringify(body) })
  },
  updateQuestion(id: string, body: Partial<Question>) {
    return request<{ question: Question }>(`/api/questions/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
  },
  deleteQuestion(id: string) {
    return request<{ ok: boolean }>(`/api/questions/${id}`, { method: 'DELETE' })
  },
  submitPretest(body: { childId: string; answers: Record<string, string> }) {
    return request<{ response: FormResponse; child: Child }>('/api/pretest', { method: 'POST', body: JSON.stringify(body) })
  },
  async uploadContentImage(file: File) {
    const sign = await request<{ signedUrl: string; publicUrl: string }>('/api/uploads/sign', {
      method: 'POST',
      body: JSON.stringify({ fileName: file.name, contentType: file.type, size: file.size }),
    })
    const res = await fetch(sign.signedUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file,
    })
    if (!res.ok) {
      const raw = await res.text().catch(() => '')
      throw new Error(raw ? `Upload gambar gagal: ${raw.slice(0, 200)}` : 'Upload gambar gagal.')
    }
    return sign.publicUrl
  },
  createContent(body: ContentPayload) {
    return request<{ article: Article }>('/api/content', { method: 'POST', body: JSON.stringify(body) })
  },
  updateContent(id: string, body: Partial<ContentPayload>) {
    return request<{ article: Article }>(`/api/content/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
  },
  deleteContent(id: string) {
    return request<{ ok: boolean }>(`/api/content/${id}`, { method: 'DELETE' })
  },
  markContentSeen(id: string) {
    return request<{ article: Article }>(`/api/content/${id}/seen`, { method: 'POST', body: JSON.stringify({}) })
  },
  markContentViewed(id: string) {
    return request<{ article: Article }>(`/api/content/${id}/view`, { method: 'POST', body: JSON.stringify({}) })
  },
  submitContentAnswers(id: string, answers: Record<string, string>) {
    return request<{ answers: Record<string, string> }>(`/api/content/${id}/answers`, { method: 'POST', body: JSON.stringify({ answers }) })
  },
  fetchContentInsight(id: string) {
    return request<ContentInsight>(`/api/content/${id}/insights`)
  },
  createKpsp(body: { childId: string; score: number; assessmentNumber: number }) {
    return request<{ assessment: KpspAssessment }>('/api/kpsp', { method: 'POST', body: JSON.stringify(body) })
  },
  createScreenTimeQuestion(body: { week: number; questionText: string; order?: number; active?: boolean }) {
    return request<{ question: ScreenTimeQuestion }>('/api/screen-time/questions', { method: 'POST', body: JSON.stringify(body) })
  },
  updateScreenTimeQuestion(id: string, body: Partial<{ week: number; questionText: string; order: number; active: boolean }>) {
    return request<{ question: ScreenTimeQuestion }>(`/api/screen-time/questions/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
  },
  deleteScreenTimeQuestion(id: string) {
    return request<{ ok: boolean }>(`/api/screen-time/questions/${id}`, { method: 'DELETE' })
  },
  submitScreenTimeAnswers(body: { childId: string; week: number; answers: Record<string, number> }) {
    return request<{ answers: ScreenTimeAnswer[] }>('/api/screen-time/answers', { method: 'POST', body: JSON.stringify(body) })
  },
  deleteUser(id: string) {
    return request<{ ok: boolean }>(`/api/admin/users/${id}`, { method: 'DELETE' })
  },
  resetUserPassword(id: string, password: string) {
    return request<{ ok: boolean }>(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify({ password }) })
  },
}
