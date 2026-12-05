'use client'

import { CalendarDays, HeartPulse, ShieldCheck } from 'lucide-react'
import { kpspTone } from '@/lib/kpsp'
import type { Child, KpspAssessment } from '@/lib/types'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
}

function assessmentLabel(number: number) {
  return number === 1 ? 'Pertama' : 'Kedua'
}

export function KpspParent({ selected, childrenData, assessments }: {
  selected: string
  childrenData: Child[]
  assessments: KpspAssessment[]
}) {
  const child = childrenData.find(item => item.id === selected) || childrenData[0]
  const childAssessments = assessments.filter(assessment => assessment.childId === child?.id)
  const byNumber = new Map(childAssessments.map(assessment => [assessment.assessmentNumber, assessment]))
  const first = byNumber.get(1)
  const second = byNumber.get(2)
  const resultCount = [first, second].filter(Boolean).length

  if (!child) {
    return <div className="page-content centered-state"><ShieldCheck size={30} /><h2>Pilih anak terlebih dahulu</h2><p>Tambahkan profil anak untuk melihat hasil KPSP.</p></div>
  }

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <span className="section-kicker">Hasil penilaian · {child.name}</span>
          <h2>Tes KPSP</h2>
          <p>Hasil penilaian pertama dan kedua dari admin akan muncul di sini setelah diterbitkan.</p>
        </div>
        <div className="badge badge-green"><ShieldCheck size={14} /> {resultCount} / 2 hasil</div>
      </div>

      <div className="kpsp-assessment-grid">
        {[1, 2].map(number => {
          const assessment = byNumber.get(number)
          return (
            <article className={`kpsp-assessment-card${assessment ? '' : ' empty'}`} key={number}>
              <div className="kpsp-assessment-card-head">
                <div>
                  <span className="section-kicker">Penilaian {assessmentLabel(number)}</span>
                  <h3>{assessment ? assessment.category : 'Belum dinilai'}</h3>
                </div>
                {assessment && <span className={`badge badge-${kpspTone(assessment.category)}`}>{assessment.category}</span>}
              </div>
              {assessment ? (
                <div className="kpsp-assessment-body">
                  <div className={`kpsp-score-orb tone-${kpspTone(assessment.category)}`}>
                    <span>{assessment.score}</span>
                    <small>dari 10</small>
                  </div>
                  <div className="kpsp-parent-copy">
                    <p>Diterbitkan {formatDate(assessment.publishedAt)} oleh {assessment.assessedByName}.</p>
                    <div className="kpsp-parent-meta">
                      <span><CalendarDays size={14} /> {formatDate(assessment.publishedAt)}</span>
                      <span><HeartPulse size={14} /> {child.name}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="empty-inline">Penilaian {assessmentLabel(number).toLowerCase()} belum diterbitkan admin.</div>
              )}
            </article>
          )
        })}
      </div>

      <div className="stats-grid kpsp-category-grid">
        <div className="kpsp-category-card">
          <span className="badge badge-peach">1–6</span>
          <h4>Penyimpangan</h4>
          <p>Perlu perhatian dan tindak lanjut lebih lanjut.</p>
        </div>
        <div className="kpsp-category-card">
          <span className="badge badge-blue">7–8</span>
          <h4>Meragukan</h4>
          <p>Perlu pemantauan dan stimulasi tambahan.</p>
        </div>
        <div className="kpsp-category-card">
          <span className="badge badge-green">9–10</span>
          <h4>Sesuai</h4>
          <p>Perkembangan anak sesuai dengan tahapannya.</p>
        </div>
      </div>
    </div>
  )
}
