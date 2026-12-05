'use client'

import { useMemo, useState } from 'react'
import { Check, History, Loader2, X } from 'lucide-react'
import { api } from '@/lib/api-client'
import { kpspCategory, kpspTone, isValidKpspScore } from '@/lib/kpsp'
import type { Account, Child, KpspAssessment } from '@/lib/types'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function assessmentLabel(number: number) {
  if (number === 1) return 'Pertama'
  if (number === 2) return 'Kedua'
  return `Ke-${number}`
}

function draftKey(childId: string, assessmentNumber: number) {
  return `${childId}:${assessmentNumber}`
}

export function KpspAssessmentTable({ childrenData, accounts, assessments, onCreated }: {
  childrenData: Child[]
  accounts: Account[]
  assessments: KpspAssessment[]
  onCreated: (assessment: KpspAssessment) => void
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [historyChild, setHistoryChild] = useState<Child | null>(null)

  const assessmentsByChild = useMemo(() => {
    const map = new Map<string, Map<number, KpspAssessment>>()
    assessments.forEach(assessment => {
      const childAssessments = map.get(assessment.childId) ?? new Map<number, KpspAssessment>()
      childAssessments.set(assessment.assessmentNumber, assessment)
      map.set(assessment.childId, childAssessments)
    })
    return map
  }, [assessments])

  const history = useMemo(() => {
    if (!historyChild) return []
    return assessments
      .filter(assessment => assessment.childId === historyChild.id)
      .sort((a, b) => a.assessmentNumber - b.assessmentNumber)
  }, [assessments, historyChild])

  const publish = async (child: Child, assessmentNumber: number) => {
    const key = draftKey(child.id, assessmentNumber)
    const score = Number(drafts[key])
    if (!isValidKpspScore(score) || busy) return
    setBusy(key)
    setNotice('')
    try {
      const { assessment } = await api.createKpsp({ childId: child.id, score, assessmentNumber })
      onCreated(assessment)
      setDrafts(current => ({ ...current, [key]: '' }))
      setNotice(`Penilaian ${assessmentLabel(assessmentNumber).toLowerCase()} untuk ${child.name} berhasil diterbitkan.`)
      setTimeout(() => setNotice(''), 3500)
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menerbitkan nilai KPSP.')
    } finally {
      setBusy(null)
    }
  }

  const renderAssessment = (child: Child, assessmentNumber: number, firstExists: boolean) => {
    const assessment = assessmentsByChild.get(child.id)?.get(assessmentNumber)
    if (assessment) {
      return (
        <div className="latest-assessment">
          <span className="score-chip">{assessment.score}</span>
          <div>
            <span className={`badge badge-${kpspTone(assessment.category)}`}>{assessment.category}</span>
            <small>{formatDate(assessment.publishedAt)}</small>
          </div>
        </div>
      )
    }

    const key = draftKey(child.id, assessmentNumber)
    const draftValue = drafts[key] ?? ''
    const draftScore = Number(draftValue)
    const validDraft = draftValue !== '' && isValidKpspScore(draftScore)
    const previewCategory = validDraft ? kpspCategory(draftScore) : null
    const isBusy = busy === key
    const disabled = assessmentNumber === 2 && !firstExists

    return (
      <div className="assessment-entry">
        <div className="score-input-wrap">
          <input
            type="number"
            min={1}
            max={10}
            step={1}
            value={draftValue}
            disabled={disabled}
            onChange={event => {
              const value = event.target.value
              setDrafts(current => ({ ...current, [key]: value }))
            }}
            placeholder="1–10"
            aria-label={`Nilai KPSP ${assessmentLabel(assessmentNumber).toLowerCase()} ${child.name}`}
          />
          {previewCategory && <span className={`badge badge-${kpspTone(previewCategory)}`}>{previewCategory}</span>}
        </div>
        <button
          type="button"
          className="btn btn-primary btn-compact"
          disabled={!validDraft || busy !== null || disabled}
          onClick={() => publish(child, assessmentNumber)}
        >
          {isBusy ? <><Loader2 size={14} className="tc-spin" /> Menyimpan…</> : <><Check size={14} /> Terbitkan</>}
        </button>
        {disabled && <small className="assessment-hint">Isi penilaian pertama dulu.</small>}
      </div>
    )
  }

  return (
    <section className="panel kpsp-panel">
      <div className="panel-heading">
        <div>
          <span className="section-kicker">Penilaian perkembangan</span>
          <h3>Tabel Penilaian KPSP</h3>
          <p className="panel-subtitle">Isi penilaian pertama dan kedua. Penilaian kedua tersedia setelah penilaian pertama diterbitkan.</p>
        </div>
        <div className="kpsp-legend">
          <span className="badge badge-peach">1–6 Penyimpangan</span>
          <span className="badge badge-blue">7–8 Meragukan</span>
          <span className="badge badge-green">9–10 Sesuai</span>
        </div>
      </div>

      {notice && <div className="inline-notice">{notice}</div>}

      {childrenData.length === 0 ? (
        <div className="empty-state">Belum ada data anak untuk dinilai.</div>
      ) : (
        <div className="data-table-wrap">
          <table className="assessment-table">
            <thead>
              <tr>
                <th>Nama Anak</th>
                <th>Orang Tua</th>
                <th>Penilaian Pertama</th>
                <th>Penilaian Kedua</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {childrenData.map(child => {
                const childAssessments = assessmentsByChild.get(child.id)
                const first = childAssessments?.get(1)
                const second = childAssessments?.get(2)
                const parent = accounts.find(account => account.id === child.parentId)
                return (
                  <tr key={child.id}>
                    <td>
                      <div className="table-primary">{child.name}</div>
                      <small>{child.age || 'Usia belum diisi'} · {child.gender}</small>
                    </td>
                    <td>{parent?.name || '-'}</td>
                    <td>{renderAssessment(child, 1, true)}</td>
                    <td>{renderAssessment(child, 2, Boolean(first))}</td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="btn btn-soft btn-compact" onClick={() => setHistoryChild(child)} disabled={!first && !second}>
                          <History size={14} /> Riwayat
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {historyChild && (
        <div className="modal-backdrop" onClick={() => setHistoryChild(null)}>
          <div className="modal" onClick={event => event.stopPropagation()}>
            <button className="icon-btn modal-close" onClick={() => setHistoryChild(null)} aria-label="Tutup"><X size={18} /></button>
            <span className="section-kicker">Riwayat KPSP</span>
            <h3 className="modal-title">{historyChild.name}</h3>
            {history.length === 0 ? (
              <div className="empty-state">Belum ada riwayat penilaian.</div>
            ) : (
              <div className="history-list">
                {history.map(assessment => (
                  <div className="history-row" key={assessment.id}>
                    <span className="score-chip">{assessment.score}</span>
                    <div className="history-copy">
                      <span className={`badge badge-${kpspTone(assessment.category)}`}>{assessment.category}</span>
                      <small>Penilaian {assessmentLabel(assessment.assessmentNumber)} · {formatDateTime(assessment.publishedAt)} · oleh {assessment.assessedByName}</small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
