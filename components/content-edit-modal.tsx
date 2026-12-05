'use client'

import { useEffect, useState } from 'react'
import { Loader2, Save, Upload, X } from 'lucide-react'
import { api } from '@/lib/api-client'
import type { Article } from '@/lib/types'
import { ContentQuestionsEditor, type EditableContentQuestion } from './content-questions-editor'

export function ContentEditModal({ article, onClose, onSaved }: {
  article: Article | null
  onClose: () => void
  onSaved: (article: Article) => void
}) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Edukasi')
  const [time, setTime] = useState('Baru')
  const [description, setDescription] = useState('')
  const [questions, setQuestions] = useState<EditableContentQuestion[]>([])
  const [file, setFile] = useState<{ data: string; type: string; name: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!article) return
    setTitle(article.title)
    setCategory(article.category)
    setTime(article.time || 'Baru')
    setDescription(article.description || '')
    setQuestions(article.questions.map(question => ({
      id: question.id,
      questionText: question.questionText,
      options: question.options,
      required: question.required,
      order: question.order,
    })))
    setFile(null)
    setError('')
  }, [article])

  if (!article) return null

  const readFile = (input: File | undefined) => {
    if (!input) return
    const isImage = input.type.startsWith('image')
    const isVideo = input.type.startsWith('video')
    if (!isImage && !isVideo) {
      setError('Hanya file gambar atau video.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setFile({ data: String(reader.result), type: isVideo ? 'Video' : 'Foto', name: input.name })
    reader.readAsDataURL(input)
  }

  const save = async () => {
    if (saving) return
    if (!title.trim()) { setError('Judul konten wajib diisi.'); return }
    if (!description.trim()) { setError('Deskripsi konten wajib diisi.'); return }
    if (questions.some(question => !question.questionText.trim() || question.options.filter(option => option.trim()).length < 2)) {
      setError('Setiap pertanyaan harus memiliki teks dan minimal 2 opsi.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const { article: updated } = await api.updateContent(article.id, {
        title: title.trim(),
        category: category.trim() || 'Edukasi',
        time: time.trim() || 'Baru',
        description: description.trim(),
        questions: questions.map(question => ({
          id: question.id,
          questionText: question.questionText.trim(),
          options: question.options.map(option => option.trim()).filter(Boolean),
          required: question.required,
          order: question.order,
        })),
        ...(file ? { fileUrl: file.data, type: file.type } : {}),
      })
      onSaved(updated)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan konten.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal edit-content-modal" onClick={event => event.stopPropagation()}>
        <button className="icon-btn modal-close" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        <span className="section-kicker">Kelola Konten</span>
        <h3 className="modal-title">Edit Konten Edukasi</h3>

        <div className="edit-form-grid">
          <label>Judul<input value={title} onChange={event => setTitle(event.target.value)} placeholder="Judul konten" /></label>
          <div className="form-grid">
            <label>Kategori<input value={category} onChange={event => setCategory(event.target.value)} placeholder="Edukasi" /></label>
            <label>Durasi<input value={time} onChange={event => setTime(event.target.value)} placeholder="5 min baca" /></label>
          </div>
          <label>Deskripsi<textarea rows={4} value={description} onChange={event => setDescription(event.target.value)} placeholder="Tulis deskripsi konten..." /></label>
          <label className="file-field">
            <span><Upload size={15} /> Ganti file media (opsional)</span>
            <input type="file" accept="image/*,video/*" onChange={event => readFile(event.target.files?.[0])} />
            {file && <small>{file.type}: {file.name}</small>}
          </label>
          <ContentQuestionsEditor questions={questions} onChange={setQuestions} />
        </div>

        {error && <div className="inline-notice danger">{error}</div>}
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Batal</button>
          <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
            {saving ? <><Loader2 size={14} className="tc-spin" /> Menyimpan…</> : <><Save size={15} /> Simpan Perubahan</>}
          </button>
        </div>
      </div>
    </div>
  )
}
