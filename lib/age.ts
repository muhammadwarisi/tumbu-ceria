export function ageFromBirth(birth: string) {
  if (!birth) return ''
  const d = new Date(birth)
  if (Number.isNaN(d.getTime())) return ''
  const now = new Date()
  let months = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth())
  if (now.getDate() < d.getDate()) months -= 1
  if (months < 0) return ''
  const years = Math.floor(months / 12)
  const m = months % 12
  if (years <= 0) return `${m} bln`
  if (m === 0) return `${years} th`
  return `${years} th ${m} bln`
}
