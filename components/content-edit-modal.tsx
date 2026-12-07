'use client'

import { useEffect, useState } from 'react'
import { Loader2, Save, Upload, X } from 'lucide-react'
import { api, type ContentMediaType } from '@/lib/api-client'
import type { Article } from '@/lib/types'
import { normalizeYouTubeUrl, youTubeThumbnailUrl } from '@/lib/youtube'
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
  const [mediaMode, setMediaMode] = useState<ContentMediaType>('Foto')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState('')
  const [youtubeUrl, setYoutubeUrl] = useState('')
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
    const isVideo = article.type === 'Video'
    setMediaMode(isVideo ? 'Video' : 'Foto')
    setYoutubeUrl(isVideo ? article.fileUrl || '' : '')
    setImageFile(null)
    setImagePreview('')
    setError('')
  }, [article])

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview)
    }
  }, [imagePreview])

  if (!article) return null

  const thumbnail = youTubeThumbnailUrl(youtubeUrl)

  const readImage = (input: File | undefined) => {
    if (!input) return
    if (!input.type.startsWith('image/')) {
      setError('Pilih file gambar JPG, PNG, WEBP, GIF, atau AVIF.')
      return
    }
    if (input.size > 15 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 15 MB.')
      return
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview)
    setImageFile(input)
    setImagePreview(URL.createObjectURL(input))
    setError('')
  }

  const switchMode = (mode: ContentMediaType) => {
    setMediaMode(mode)
    setError('')
    if (mode === 'Video') {
      if (imagePreview) URL.revokeObjectURL(imagePreview)
      setImageFile(null)
      setImagePreview('')
    }
  }

  const save = async () => {
    if (saving) return
    if (!title.trim()) { setError('Judul konten wajib diisi.'); return }
    if (!description.trim()) { setError('Deskripsi konten wajib diisi.'); return }
    if (questions.some(question => !question.questionText.trim() || question.options.filter(option => option.trim()).length < 2)) {
      setError('Setiap pertanyaan harus memiliki teks dan minimal 2 opsi.')
      return
    }

    let mediaPayload: { fileUrl: string; type: ContentMediaType } | null = null
    if (mediaMode === 'Video') {
      const normalized = normalizeYouTubeUrl(youtubeUrl)
      if (!normalized) {
        setError('Masukkan link YouTube yang valid (watch, youtu.be, atau shorts).')
        return
      }
      mediaPayload = { fileUrl: normalized, type: 'Video' }
    } else if (article.type === 'Video' && !imageFile) {
      setError('Pilih file gambar untuk mengganti video.')
      return
    }

    setSaving(true)
    setError('')
    try {
      if (mediaMode === 'Foto' && imageFile) {
        const publicUrl = await api.uploadContentImage(imageFile)
        mediaPayload = { fileUrl: publicUrl, type: 'Foto' }
      }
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
        ...(mediaPayload || {}),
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

          <div className="media-mode-tabs" role="tablist" aria-label="Jenis media">
            <button type="button" role="tab" aria-selected={mediaMode === 'Foto'} className={`media-mode-tab${mediaMode === 'Foto' ? ' active' : ''}`} onClick={() => switchMode('Foto')}>Gambar</button>
            <button type="button" role="tab" aria-selected={mediaMode === 'Video'} className={`media-mode-tab${mediaMode === 'Video' ? ' active' : ''}`} onClick={() => switchMode('Video')}>Video YouTube</button>
          </div>

          {mediaMode === 'Foto' ? (
            <div className="media-field" key="image-field">
              <label className="file-field">
                <span><Upload size={15} /> {article.type === 'Foto' ? 'Ganti gambar (opsional)' : 'Pilih gambar'}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={event => readImage(event.target.files?.[0])} />
                {imageFile && <small>Foto: {imageFile.name}</small>}
              </label>
              {imagePreview ? (
                <div className="edit-media-preview">
                  <img src={imagePreview} alt="Preview gambar baru" />
                  <span>Gambar baru siap disimpan.</span>
                </div>
              ) : article.type === 'Foto' && article.fileUrl ? (
                <div className="edit-media-preview">
                  <img src={article.fileUrl} alt="Gambar saat ini" />
                  <span>Gambar saat ini.</span>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="media-field" key="video-field">
              <label>Link YouTube<input value={youtubeUrl} onChange={event => setYoutubeUrl(event.target.value)} placeholder="https://www.youtube.com/watch?v=..." /></label>
              {thumbnail && (
                <div className="video-url-preview">
                  <img src={thumbnail} alt="Thumbnail video YouTube" />
                  <span>Video YouTube siap disimpan.</span>
                </div>
              )}
            </div>
          )}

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
