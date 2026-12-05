'use client'

import { Baby, CalendarDays, HeartPulse, UserRound, X } from 'lucide-react'
import { kpspTone } from '@/lib/kpsp'
import type { Child, KpspAssessment, ScreenTimeAnswer, ScreenTimeQuestion } from '@/lib/types'
import { ScreenTimeChart } from './screen-time-chart'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function ChildDetailModal({ child, assessments, screenTimeQuestions, screenTimeAnswers, onClose }: {
  child: Child | null
  assessments: KpspAssessment[]
  screenTimeQuestions: ScreenTimeQuestion[]
  screenTimeAnswers: ScreenTimeAnswer[]
  onClose: () => void
}) {
  if (!child) return null
  const assessmentsByNumber = new Map(
    assessments
      .filter(assessment => assessment.childId === child.id)
      .map(assessment => [assessment.assessmentNumber, assessment]),
  )
  const answers = screenTimeAnswers.filter(answer => answer.childId === child.id)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal child-detail-modal" onClick={event => event.stopPropagation()}>
        <button className="icon-btn modal-close" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        <div className="child-detail-head">
          <div className={`large-avatar small ${child.color}`}>{child.initials}</div>
          <div>
            <span className="section-kicker">Detail Anak</span>
            <h3 className="modal-title">{child.name}</h3>
            <div className="child-meta">
              <span><CalendarDays size={14} /> {child.birth || 'Tanggal lahir belum diisi'}</span>
              <span><Baby size={14} /> {child.age || 'Usia belum diisi'}</span>
              <span><UserRound size={14} /> {child.gender}</span>
            </div>
          </div>
        </div>

        <div className="detail-section">
          <div className="detail-section-head">
            <div><span className="section-kicker">Penilaian</span><h4>KPSP</h4></div>
          </div>
          <div className="detail-kpsp-list">
            {[1, 2].map(number => {
              const assessment = assessmentsByNumber.get(number)
              return assessment ? (
                <div className="detail-kpsp" key={number}>
                  <div className="detail-score">{assessment.score}<small>/10</small></div>
                  <div className="detail-kpsp-copy">
                    <span className="section-kicker">Penilaian {number === 1 ? 'Pertama' : 'Kedua'}</span>
                    <b>{assessment.category}</b>
                    <small>Diterbitkan {formatDate(assessment.publishedAt)} oleh {assessment.assessedByName}</small>
                  </div>
                  <span className={`badge badge-${kpspTone(assessment.category)}`}>{assessment.category}</span>
                </div>
              ) : (
                <div className="detail-kpsp empty" key={number}>
                  <div className="detail-kpsp-copy">
                    <span className="section-kicker">Penilaian {number === 1 ? 'Pertama' : 'Kedua'}</span>
                    <b>Belum dinilai</b>
                    <small>Admin belum menerbitkan penilaian ini.</small>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="detail-section">
          <div className="detail-section-head">
            <div><span className="section-kicker">Pemantauan 12 minggu</span><h4>Diagram Screen Time</h4></div>
            <HeartPulse size={18} />
          </div>
          <ScreenTimeChart
            questions={screenTimeQuestions}
            answers={answers}
            emptyText="Belum ada jawaban screen time untuk anak ini."
          />
        </div>
      </div>
    </div>
  )
}
