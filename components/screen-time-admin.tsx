'use client'

import { useMemo, useState } from 'react'
import { BarChart3, Clock3, Loader2, Pencil, Plus, Save, Trash2, X } from 'lucide-react'
import { api } from '@/lib/api-client'
import type { Account, Child, KpspAssessment, ScreenTimeAnswer, ScreenTimeQuestion } from '@/lib/types'
import { buildWeeklyMinutes, formatMinutes, type WeeklyMinutes } from '@/lib/screen-time'
import { ChildDetailModal } from './child-detail-modal'
import { ScreenTimeChart, ScreenTimeComparisonChart } from './screen-time-chart'

export function ScreenTimeAdmin({ childrenData, accounts, questions, setQuestions, answers, kpspAssessments }: {
  childrenData: Child[]
  accounts: Account[]
  questions: ScreenTimeQuestion[]
  setQuestions: (questions: ScreenTimeQuestion[]) => void
  answers: ScreenTimeAnswer[]
  kpspAssessments: KpspAssessment[]
}) {
  const [tab, setTab] = useState<'questions' | 'monitoring'>('questions')
  const [activeWeek, setActiveWeek] = useState(1)
  const [editing, setEditing] = useState<'new' | string | null>(null)
  const [questionText, setQuestionText] = useState('')
  const [order, setOrder] = useState(1)
  const [active, setActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [detailChild, setDetailChild] = useState<Child | null>(null)

  const weekQuestions = useMemo(
    () => questions.filter(question => question.week === activeWeek).sort((a, b) => a.order - b.order),
    [questions, activeWeek],
  )
  const weeklyTotals = useMemo<Map<string, WeeklyMinutes[]>>(() => {
    const map = new Map<string, WeeklyMinutes[]>()
    childrenData.forEach(child => {
      map.set(child.id, buildWeeklyMinutes(questions, answers.filter(answer => answer.childId === child.id)))
    })
    return map
  }, [answers, childrenData, questions])

  const resetForm = () => {
    setEditing(null)
    setQuestionText('')
    setOrder(1)
    setActive(true)
  }

  const startNew = () => {
    setEditing('new')
    setQuestionText('')
    setOrder(weekQuestions.length + 1)
    setActive(true)
  }

  const startEdit = (question: ScreenTimeQuestion) => {
    setEditing(question.id)
    setQuestionText(question.questionText)
    setOrder(question.order)
    setActive(question.active)
  }

  const save = async () => {
    if (saving) return
    if (!questionText.trim()) { setNotice('Teks pertanyaan wajib diisi.'); return }
    setSaving(true)
    setNotice('')
    try {
      if (editing === 'new') {
        const { question } = await api.createScreenTimeQuestion({ week: activeWeek, questionText: questionText.trim(), order, active })
        setQuestions([...questions, question])
        setNotice('Pertanyaan berhasil ditambahkan.')
      } else if (editing) {
        const { question } = await api.updateScreenTimeQuestion(editing, { week: activeWeek, questionText: questionText.trim(), order, active })
        setQuestions(questions.map(item => item.id === question.id ? question : item))
        setNotice('Pertanyaan berhasil diperbarui.')
      }
      resetForm()
      setTimeout(() => setNotice(''), 3000)
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menyimpan pertanyaan.')
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (question: ScreenTimeQuestion) => {
    try {
      const { question: updated } = await api.updateScreenTimeQuestion(question.id, { active: !question.active })
      setQuestions(questions.map(item => item.id === updated.id ? updated : item))
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal mengubah status pertanyaan.')
    }
  }

  const remove = async (question: ScreenTimeQuestion) => {
    if (!confirm(`Hapus pertanyaan "${question.questionText}"?`)) return
    try {
      await api.deleteScreenTimeQuestion(question.id)
      setQuestions(questions.filter(item => item.id !== question.id))
      setNotice('Pertanyaan berhasil dihapus.')
      setTimeout(() => setNotice(''), 3000)
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menghapus pertanyaan.')
    }
  }

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <span className="section-kicker">Admin / Pemantauan</span>
          <h2>Screen Time</h2>
          <p>Kelola pertanyaan mingguan dan pantau jawaban orang tua selama 12 minggu.</p>
        </div>
        <div className="tab-bar page-tabs">
          <button type="button" className={tab === 'questions' ? 'active' : ''} onClick={() => setTab('questions')}><Clock3 size={15} /> Pertanyaan</button>
          <button type="button" className={tab === 'monitoring' ? 'active' : ''} onClick={() => setTab('monitoring')}><BarChart3 size={15} /> Pemantauan</button>
        </div>
      </div>

      {notice && <div className="inline-notice">{notice}</div>}

      {tab === 'questions' ? (
        <div className="screen-time-admin-grid">
          <section className="panel">
            <div className="panel-heading">
              <div><span className="section-kicker">Minggu pemantauan</span><h3>Pilih Minggu</h3></div>
              <button type="button" className="btn btn-primary btn-compact" onClick={startNew}><Plus size={14} /> Tambah</button>
            </div>
            <div className="week-tabs">
              {Array.from({ length: 12 }, (_, index) => index + 1).map(week => (
                <button
                  type="button"
                  key={week}
                  className={activeWeek === week ? 'active' : ''}
                  onClick={() => { setActiveWeek(week); resetForm() }}
                >
                  M{week}
                </button>
              ))}
            </div>

            {editing && (
              <div className="screen-time-question-form">
                <label>Teks pertanyaan<input value={questionText} onChange={event => setQuestionText(event.target.value)} placeholder="Contoh: Berapa menit screen time anak minggu ini?" autoFocus /></label>
                <div className="form-grid">
                  <label>Urutan<input type="number" min={1} value={order} onChange={event => setOrder(Number(event.target.value) || 1)} /></label>
                  <label className="check-label check-field"><input type="checkbox" checked={active} onChange={event => setActive(event.target.checked)} /><span>Aktif</span></label>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-ghost" onClick={resetForm}>Batal</button>
                  <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
                    {saving ? <><Loader2 size={14} className="tc-spin" /> Menyimpan…</> : <><Save size={14} /> Simpan</>}
                  </button>
                </div>
              </div>
            )}

            <div className="question-admin-list">
              {weekQuestions.length === 0 ? (
                <div className="empty-state">Belum ada pertanyaan untuk minggu {activeWeek}.</div>
              ) : weekQuestions.map(question => (
                <div className="screen-question-row" key={question.id}>
                  <div>
                    <div className="question-row-badges">
                      <span className="badge badge-purple">Minggu {question.week}</span>
                      <span className={`badge ${question.active ? 'badge-green' : 'badge-gray'}`}>{question.active ? 'Aktif' : 'Nonaktif'}</span>
                      <span className="question-order">#{question.order}</span>
                    </div>
                    <b>{question.questionText}</b>
                  </div>
                  <div className="table-actions">
                    <button type="button" className="btn btn-soft btn-compact" onClick={() => startEdit(question)}><Pencil size={14} /> Edit</button>
                    <button type="button" className="btn btn-ghost btn-compact" onClick={() => toggleActive(question)}>{question.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
                    <button type="button" className="icon-btn danger" onClick={() => remove(question)} aria-label="Hapus"><Trash2 size={15} /></button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel screen-time-help">
            <Clock3 size={22} />
            <h3>Alur pemantauan</h3>
            <p>Orang tua memilih minggu 1–12 lalu mengisi angka menit sesuai pertanyaan yang aktif.</p>
            <p>Jawaban boleh diperbarui. Diagram dan ringkasan otomatis muncul di halaman Screen Time orang tua, pemantauan admin, serta detail anak.</p>
            <p>Pertanyaan yang sudah memiliki jawaban tidak bisa dihapus, tetapi bisa dinonaktifkan agar riwayat tetap tersimpan.</p>
          </section>
        </div>
      ) : childrenData.length === 0 ? (
        <div className="empty-state">Belum ada data anak.</div>
      ) : (
        <div className="monitoring-stack">
          <section className="panel">
            <div className="panel-heading">
              <div><span className="section-kicker">Perbandingan 12 minggu</span><h3>Screen Time Semua Anak</h3><p className="panel-subtitle">Satu batang per anak pada setiap minggu. Minggu yang belum diisi dilewati.</p></div>
            </div>
            <ScreenTimeComparisonChart childrenData={childrenData} questions={questions} answers={answers} />
          </section>

          <section className="panel">
            <div className="panel-heading">
              <div><span className="section-kicker">Diagram per anak</span><h3>Perkembangan Tiap Anak</h3><p className="panel-subtitle">Total menit layar dari minggu 1 sampai minggu 12.</p></div>
            </div>
            <div className="screen-time-child-grid">
              {childrenData.map(child => {
                const parent = accounts.find(account => account.id === child.parentId)
                const childAnswers = answers.filter(answer => answer.childId === child.id)
                return (
                  <article className="screen-time-child-card" key={child.id}>
                    <div className="screen-time-child-head">
                      <div className={`large-avatar small ${child.color}`}>{child.initials}</div>
                      <div className="screen-time-child-copy">
                        <b>{child.name}</b>
                        <small>{parent?.name || 'Orang tua'} · {child.age || child.gender}</small>
                      </div>
                      <button type="button" className="btn btn-soft btn-compact" onClick={() => setDetailChild(child)}><BarChart3 size={14} /> Detail</button>
                    </div>
                    <ScreenTimeChart
                      questions={questions}
                      answers={childAnswers}
                      emptyText="Belum ada jawaban screen time untuk anak ini."
                    />
                  </article>
                )
              })}
            </div>
          </section>

          <section className="panel">
            <div className="panel-heading">
              <div><span className="section-kicker">Rekap 12 minggu</span><h3>Tabel Pemantauan Screen Time</h3><p className="panel-subtitle">Ringkasan total menit per minggu untuk setiap anak.</p></div>
            </div>
            <div className="data-table-wrap">
              <table className="assessment-table monitoring-table">
                <thead>
                  <tr>
                    <th>Nama Anak</th>
                    <th>Orang Tua</th>
                    {Array.from({ length: 12 }, (_, index) => <th key={index}>M{index + 1}</th>)}
                    <th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {childrenData.map(child => {
                    const parent = accounts.find(account => account.id === child.parentId)
                    const totals = weeklyTotals.get(child.id) ?? Array<WeeklyMinutes>(12).fill(null)
                    return (
                      <tr key={child.id}>
                        <td className="table-primary">{child.name}</td>
                        <td>{parent?.name || '-'}</td>
                        {totals.map((minutes, index) => (
                          <td key={index} className={minutes === null ? 'week-cell' : 'week-cell filled'}>
                            {minutes === null ? '—' : formatMinutes(minutes, true)}
                          </td>
                        ))}
                        <td>
                          <button type="button" className="btn btn-soft btn-compact" onClick={() => setDetailChild(child)}><BarChart3 size={14} /> Lihat</button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      <ChildDetailModal
        child={detailChild}
        assessments={kpspAssessments}
        screenTimeQuestions={questions}
        screenTimeAnswers={answers}
        onClose={() => setDetailChild(null)}
      />
    </div>
  )
}
