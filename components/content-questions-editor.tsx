'use client'

import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'

export type EditableContentQuestion = {
  id?: string
  questionText: string
  options: string[]
  required: boolean
  order: number
}

export function newContentQuestion(order: number): EditableContentQuestion {
  return { questionText: '', options: ['Opsi 1', 'Opsi 2'], required: true, order }
}

export function ContentQuestionsEditor({ questions, onChange }: {
  questions: EditableContentQuestion[]
  onChange: (questions: EditableContentQuestion[]) => void
}) {
  const update = (next: EditableContentQuestion[]) => onChange(next.map((question, index) => ({ ...question, order: index + 1 })))
  const setQuestion = (index: number, patch: Partial<EditableContentQuestion>) => {
    update(questions.map((question, current) => current === index ? { ...question, ...patch } : question))
  }
  const setOption = (questionIndex: number, optionIndex: number, value: string) => {
    const next = [...questions]
    const options = [...next[questionIndex].options]
    options[optionIndex] = value
    next[questionIndex] = { ...next[questionIndex], options }
    update(next)
  }
  const addOption = (questionIndex: number) => {
    const next = [...questions]
    next[questionIndex] = { ...next[questionIndex], options: [...next[questionIndex].options, `Opsi ${next[questionIndex].options.length + 1}`] }
    update(next)
  }
  const removeOption = (questionIndex: number, optionIndex: number) => {
    const next = [...questions]
    next[questionIndex] = { ...next[questionIndex], options: next[questionIndex].options.filter((_, index) => index !== optionIndex) }
    update(next)
  }
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= questions.length) return
    const next = [...questions]
    ;[next[index], next[target]] = [next[target], next[index]]
    update(next)
  }
  const removeQuestion = (index: number) => update(questions.filter((_, current) => current !== index))

  return (
    <div className="content-questions-editor">
      <div className="editor-heading">
        <div>
          <b>Pertanyaan untuk Orang Tua</b>
          <small>Pilihan ganda, boleh lebih dari satu pertanyaan.</small>
        </div>
        <button type="button" className="btn btn-outline btn-compact" onClick={() => onChange([...questions, newContentQuestion(questions.length + 1)])}>
          <Plus size={14} /> Tambah Pertanyaan
        </button>
      </div>

      {questions.length === 0 && <div className="empty-inline">Belum ada pertanyaan. Konten tetap bisa dipublikasikan tanpa pertanyaan.</div>}

      {questions.map((question, questionIndex) => (
        <div className="question-editor-card" key={`${question.id || 'new'}-${questionIndex}`}>
          <div className="question-editor-head">
            <span className="question-number">Pertanyaan {questionIndex + 1}</span>
            <div className="question-editor-actions">
              <button type="button" className="icon-btn" onClick={() => move(questionIndex, -1)} disabled={questionIndex === 0} aria-label="Naikkan"><ArrowUp size={15} /></button>
              <button type="button" className="icon-btn" onClick={() => move(questionIndex, 1)} disabled={questionIndex === questions.length - 1} aria-label="Turunkan"><ArrowDown size={15} /></button>
              <button type="button" className="icon-btn danger" onClick={() => removeQuestion(questionIndex)} aria-label="Hapus pertanyaan"><Trash2 size={15} /></button>
            </div>
          </div>
          <label>
            Teks pertanyaan
            <input value={question.questionText} onChange={event => setQuestion(questionIndex, { questionText: event.target.value })} placeholder="Tulis pertanyaan pilihan ganda..." />
          </label>
          <div className="option-editor">
            <span className="option-editor-label">Opsi jawaban</span>
            {question.options.map((option, optionIndex) => (
              <div className="option-row" key={optionIndex}>
                <span className="option-index">{optionIndex + 1}.</span>
                <input value={option} onChange={event => setOption(questionIndex, optionIndex, event.target.value)} placeholder={`Opsi ${optionIndex + 1}`} />
                <button type="button" className="icon-btn danger" onClick={() => removeOption(questionIndex, optionIndex)} disabled={question.options.length <= 2} aria-label="Hapus opsi"><Trash2 size={14} /></button>
              </div>
            ))}
            <button type="button" className="btn btn-ghost btn-compact" onClick={() => addOption(questionIndex)}><Plus size={14} /> Tambah Opsi</button>
          </div>
          <label className="check-label">
            <input type="checkbox" checked={question.required} onChange={event => setQuestion(questionIndex, { required: event.target.checked })} />
            <span>Wajib dijawab sebelum konten ditandai selesai</span>
          </label>
        </div>
      ))}
    </div>
  )
}
