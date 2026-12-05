'use client'

import { useEffect, useMemo, useState } from 'react'
import { Check, Clock3, Loader2, Save } from 'lucide-react'
import { api } from '@/lib/api-client'
import type { Child, ScreenTimeAnswer, ScreenTimeQuestion } from '@/lib/types'
import { ScreenTimeChart } from './screen-time-chart'

export function ScreenTimeParent({ selected, childrenData, questions, answers, setAnswers }: {
  selected: string
  childrenData: Child[]
  questions: ScreenTimeQuestion[]
  answers: ScreenTimeAnswer[]
  setAnswers: (answers: ScreenTimeAnswer[]) => void
}) {
  const child = childrenData.find(item => item.id === selected) || childrenData[0]
  const [activeWeek, setActiveWeek] = useState(1)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const activeQuestions = useMemo(
    () => questions.filter(question => question.active && question.week === activeWeek).sort((a, b) => a.order - b.order),
    [questions, activeWeek],
  )
  const childAnswers = useMemo(
    () => answers.filter(answer => answer.childId === child?.id),
    [answers, child?.id],
  )
  const filledWeeks = useMemo(() => {
    const weekById = new Map(questions.map(question => [question.id, question.week]))
    return new Set(childAnswers.map(answer => weekById.get(answer.questionId)).filter(Boolean))
  }, [childAnswers, questions])

  useEffect(() => {
    const next: Record<string, string> = {}
    activeQuestions.forEach(question => {
      const existing = childAnswers.find(answer => answer.questionId === question.id)
      next[question.id] = existing ? String(existing.minutes) : ''
    })
    setDraft(next)
    setError('')
  }, [child?.id, activeWeek, activeQuestions, childAnswers])

  const save = async () => {
    if (!child || saving) return
    const payload: Record<string, number> = {}
    for (const question of activeQuestions) {
      const raw = draft[question.id]
      if (raw === undefined || String(raw).trim() === '') {
        setError(`Isi menit untuk pertanyaan "${question.questionText}".`)
        return
      }
      const value = Number(raw)
      if (!Number.isInteger(value) || value < 0) {
        setError('Nilai screen time harus berupa bilangan bulat menit 0 atau lebih.')
        return
      }
      payload[question.id] = value
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const result = await api.submitScreenTimeAnswers({ childId: child.id, week: activeWeek, answers: payload })
      const savedIds = new Set(result.answers.map(answer => answer.id))
      const replacedQuestionIds = new Set(result.answers.map(answer => answer.questionId))
      const remaining = answers.filter(answer => !savedIds.has(answer.id) && !(answer.childId === child.id && replacedQuestionIds.has(answer.questionId)))
      setAnswers([...remaining, ...result.answers])
      setNotice(`Jawaban minggu ${activeWeek} tersimpan. Data boleh diperbarui.`)
      setTimeout(() => setNotice(''), 3500)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan jawaban screen time.')
    } finally {
      setSaving(false)
    }
  }

  if (!child) {
    return <div className="page-content centered-state"><Clock3 size={30} /><h2>Pilih anak terlebih dahulu</h2><p>Tambahkan profil anak untuk mulai memantau screen time.</p></div>
  }

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <span className="section-kicker">Pemantauan 12 minggu · {child.name}</span>
          <h2>Screen Time</h2>
          <p>Catat durasi layar anak per minggu. Pilih minggu, isi menit, lalu simpan.</p>
        </div>
        <div className="badge badge-green"><Clock3 size={14} /> {childAnswers.length} jawaban tersimpan</div>
      </div>

      {notice && <div className="inline-notice">{notice}</div>}

      <div className="screen-time-parent-grid">
        <section className="panel">
          <div className="panel-heading">
            <div><span className="section-kicker">Isi mingguan</span><h3>Minggu {activeWeek}</h3><p className="panel-subtitle">Pilih minggu yang ingin diisi atau diperbarui.</p></div>
            {filledWeeks.has(activeWeek) && <span className="badge badge-green"><Check size={13} /> Sudah diisi</span>}
          </div>
          <div className="week-tabs">
            {Array.from({ length: 12 }, (_, index) => index + 1).map(week => (
              <button
                type="button"
                key={week}
                className={`${activeWeek === week ? 'active' : ''} ${filledWeeks.has(week) ? 'filled' : ''}`.trim()}
                onClick={() => { setActiveWeek(week); setNotice('') }}
              >
                {week}
              </button>
            ))}
          </div>

          {activeQuestions.length === 0 ? (
            <div className="empty-state">Belum ada pertanyaan aktif untuk minggu {activeWeek}.</div>
          ) : (
            <div className="screen-time-form">
              {activeQuestions.map(question => (
                <label className="minutes-field" key={question.id}>
                  <span>{question.questionText}</span>
                  <div className="minutes-input-wrap">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      value={draft[question.id] ?? ''}
                      onChange={event => setDraft(current => ({ ...current, [question.id]: event.target.value }))}
                      placeholder="0"
                    />
                    <span>menit</span>
                  </div>
                </label>
              ))}
              {error && <div className="inline-notice danger">{error}</div>}
              <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
                {saving ? <><Loader2 size={15} className="tc-spin" /> Menyimpan…</> : <><Save size={15} /> Simpan Minggu {activeWeek}</>}
              </button>
            </div>
          )}
        </section>

        <section className="panel screen-time-chart-panel">
          <div className="panel-heading">
            <div><span className="section-kicker">Perkembangan</span><h3>Diagram Screen Time</h3><p className="panel-subtitle">Ringkasan seluruh minggu yang sudah diisi.</p></div>
          </div>
          <ScreenTimeChart
            questions={questions}
            answers={childAnswers}
            emptyText="Belum ada jawaban. Isi minggu pertama untuk mulai melihat diagram."
          />
        </section>
      </div>
    </div>
  )
}
