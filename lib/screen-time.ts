import type { ScreenTimeAnswer, ScreenTimeQuestion } from './types'

export type WeeklyMinutes = number | null

export type FilledWeek = {
  week: number
  minutes: number
}

export const SCREEN_TIME_COLORS = ['#2f8767', '#d97757', '#6d60bf', '#357cb2', '#b86944', '#4f9d8a', '#c05746', '#7a6a9c']

export function buildWeeklyMinutes(questions: ScreenTimeQuestion[], answers: ScreenTimeAnswer[]): WeeklyMinutes[] {
  const weekByQuestion = new Map(questions.map(question => [question.id, question.week]))
  const totals: WeeklyMinutes[] = Array(12).fill(null)
  answers.forEach(answer => {
    const week = weekByQuestion.get(answer.questionId)
    if (!week || week < 1 || week > 12) return
    const index = week - 1
    totals[index] = (totals[index] ?? 0) + answer.minutes
  })
  return totals
}

export function summarizeWeeks(totals: WeeklyMinutes[]) {
  const filledWeeks = totals
    .map((minutes, index) => minutes === null ? null : { week: index + 1, minutes })
    .filter((item): item is FilledWeek => item !== null)
  const latest = filledWeeks[filledWeeks.length - 1]
  const average = filledWeeks.length > 0
    ? filledWeeks.reduce((sum, item) => sum + item.minutes, 0) / filledWeeks.length
    : 0
  return { filledWeeks, latest, average }
}

export function formatMinutes(minutes: number, compact = false) {
  const formatted = Number.isInteger(minutes)
    ? String(minutes)
    : minutes.toLocaleString('id-ID', { maximumFractionDigits: 1 })
  return compact ? `${formatted}m` : `${formatted} menit`
}
