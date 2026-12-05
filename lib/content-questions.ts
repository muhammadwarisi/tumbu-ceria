export type ParsedContentQuestion = {
  id?: string
  questionText: string
  options: string[]
  required: boolean
  order: number
}

export function parseContentQuestions(raw: unknown): ParsedContentQuestion[] | { error: string } {
  if (raw === undefined) return []
  if (!Array.isArray(raw)) return { error: 'Format pertanyaan tidak valid.' }
  const questions: ParsedContentQuestion[] = []
  for (let index = 0; index < raw.length; index += 1) {
    const item = raw[index]
    if (!item || typeof item !== 'object') return { error: `Pertanyaan ke-${index + 1} tidak valid.` }
    const source = item as Record<string, unknown>
    const questionText = String(source.questionText || '').trim()
    if (!questionText) return { error: `Teks pertanyaan ke-${index + 1} wajib diisi.` }
    const rawOptions = Array.isArray(source.options) ? source.options : []
    const options = Array.from(new Set(rawOptions.map(option => String(option || '').trim()).filter(Boolean)))
    if (options.length < 2) return { error: `Pertanyaan "${questionText}" harus memiliki minimal 2 opsi.` }
    questions.push({
      id: source.id ? String(source.id) : undefined,
      questionText,
      options,
      required: source.required !== false,
      order: Number(source.order) > 0 ? Number(source.order) : index + 1,
    })
  }
  return questions
}
