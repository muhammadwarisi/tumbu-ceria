import type { KpspCategory } from './types'

export function kpspCategory(score: number): KpspCategory {
  if (score <= 6) return 'Penyimpangan'
  if (score <= 8) return 'Meragukan'
  return 'Sesuai'
}

export function kpspTone(category: KpspCategory): string {
  if (category === 'Penyimpangan') return 'peach'
  if (category === 'Meragukan') return 'blue'
  return 'green'
}

export function isValidKpspScore(score: number) {
  return Number.isInteger(score) && score >= 1 && score <= 10
}
