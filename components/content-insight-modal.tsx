'use client'

import { useEffect, useState } from 'react'
import { Eye, Loader2, MessageSquare, X } from 'lucide-react'
import { api } from '@/lib/api-client'
import type { Article, ContentInsight } from '@/lib/types'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function ContentInsightModal({ article, onClose }: { article: Article | null; onClose: () => void }) {
  const [tab, setTab] = useState<'viewer' | 'answers'>('viewer')
  const [insight, setInsight] = useState<ContentInsight | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!article) return
    let active = true
    setTab('viewer')
    setInsight(null)
    setError('')
    setLoading(true)
    api.fetchContentInsight(article.id)
      .then(data => { if (active) setInsight(data) })
      .catch(err => { if (active) setError(err instanceof Error ? err.message : 'Gagal memuat data konten.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [article])

  if (!article) return null

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal insight-modal" onClick={event => event.stopPropagation()}>
        <button className="icon-btn modal-close" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        <span className="section-kicker">Insight Konten</span>
        <h3 className="modal-title">{article.title}</h3>

        <div className="insight-summary">
          <div className="insight-stat">
            <Eye size={17} />
            <div><b>{insight?.totalViewers ?? 0}</b><small>orang tua unik</small></div>
          </div>
          <div className="insight-stat">
            <Eye size={17} />
            <div><b>{insight?.totalViews ?? 0}</b><small>total kunjungan</small></div>
          </div>
          <div className="insight-stat">
            <MessageSquare size={17} />
            <div><b>{article.questions.length}</b><small>pertanyaan</small></div>
          </div>
        </div>

        <div className="tab-bar">
          <button type="button" className={tab === 'viewer' ? 'active' : ''} onClick={() => setTab('viewer')}><Eye size={15} /> Viewer</button>
          <button type="button" className={tab === 'answers' ? 'active' : ''} onClick={() => setTab('answers')}><MessageSquare size={15} /> Jawaban</button>
        </div>

        {loading && <div className="modal-loading"><Loader2 size={18} className="tc-spin" /> Memuat insight…</div>}
        {error && <div className="inline-notice danger">{error}</div>}

        {!loading && !error && insight && tab === 'viewer' && (
          insight.viewers.length === 0 ? (
            <div className="empty-state">Belum ada orang tua yang membuka konten ini.</div>
          ) : (
            <div className="data-table-wrap insight-table-wrap">
              <table className="insight-table">
                <thead><tr><th>Nama Orang Tua</th><th>Email</th><th>Jumlah Lihat</th><th>Terakhir Dilihat</th><th>Status</th></tr></thead>
                <tbody>
                  {insight.viewers.map(viewer => (
                    <tr key={viewer.userId}>
                      <td className="table-primary">{viewer.name}</td>
                      <td>{viewer.email}</td>
                      <td><span className="count-pill">{viewer.viewCount}×</span></td>
                      <td>{formatDateTime(viewer.lastViewedAt)}</td>
                      <td>{viewer.seen ? <span className="badge badge-green">Selesai</span> : <span className="badge badge-gray">Belum selesai</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {!loading && !error && insight && tab === 'answers' && (
          insight.questions.length === 0 ? (
            <div className="empty-state">Konten ini belum memiliki pertanyaan.</div>
          ) : (
            <div className="answer-insights">
              {insight.questions.map(question => (
                <div className="answer-insight-card" key={question.id}>
                  <h4>{question.questionText}</h4>
                  <div className="option-counts">
                    {question.options.map(option => {
                      const count = question.counts[option] || 0
                      const percent = question.answers.length > 0 ? Math.round((count / question.answers.length) * 100) : 0
                      return (
                        <div className="option-count-row" key={option}>
                          <span className="option-count-label">{option}</span>
                          <div className="option-count-bar"><span style={{ width: `${percent}%` }} /></div>
                          <span className="option-count-value">{count} ({percent}%)</span>
                        </div>
                      )
                    })}
                  </div>
                  {question.answers.length === 0 ? (
                    <div className="empty-inline">Belum ada jawaban.</div>
                  ) : (
                    <div className="data-table-wrap">
                      <table className="insight-table">
                        <thead><tr><th>Orang Tua</th><th>Jawaban</th><th>Waktu</th></tr></thead>
                        <tbody>
                          {question.answers.map(answer => (
                            <tr key={answer.id}>
                              <td className="table-primary">{answer.userName}</td>
                              <td>{answer.answer}</td>
                              <td>{formatDateTime(answer.createdAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  )
}
