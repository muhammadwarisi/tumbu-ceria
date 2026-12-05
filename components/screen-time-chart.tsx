'use client'

import { useMemo } from 'react'
import type { Child, ScreenTimeAnswer, ScreenTimeQuestion } from '@/lib/types'
import { buildWeeklyMinutes, formatMinutes, SCREEN_TIME_COLORS, summarizeWeeks, type WeeklyMinutes } from '@/lib/screen-time'

const WEEKS = 12
const MIN_WIDTH = 640
const HEIGHT = 280
const PADDING = { top: 30, right: 20, bottom: 32, left: 44 }

type ChartSeries = {
  id: string
  label: string
  color: string
  totals: WeeklyMinutes[]
}

function formatTick(minutes: number) {
  return Number.isInteger(minutes) ? String(minutes) : minutes.toLocaleString('id-ID', { maximumFractionDigits: 1 })
}

function niceMax(minutes: number) {
  if (minutes <= 60) return Math.max(4, Math.ceil(minutes / 4) * 4)
  const step = minutes <= 240 ? 15 : minutes <= 600 ? 30 : 60
  return Math.ceil(minutes / (step * 4)) * step * 4
}

function BarChart({ series, ariaLabel }: { series: ChartSeries[]; ariaLabel: string }) {
  const grouped = series.length > 1
  const barWidth = grouped ? 16 : 28
  const barGap = grouped ? 8 : 0
  const groupGap = grouped ? 12 : 0
  const groupWidth = Math.max(48, series.length * (barWidth + barGap) + groupGap)
  const width = Math.max(MIN_WIDTH, PADDING.left + PADDING.right + WEEKS * groupWidth)
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom
  const values = series.flatMap(entry => entry.totals.flatMap(minutes => minutes === null ? [] : [minutes]))
  const maxMinutes = Math.max(1, ...values)
  const yMax = niceMax(maxMinutes)
  const baseline = PADDING.top + plotHeight
  const yForMinutes = (minutes: number) => baseline - (minutes / yMax) * plotHeight
  const xCenter = (week: number) => PADDING.left + (week - 1) * groupWidth + groupWidth / 2
  const seriesWidth = series.length * barWidth + Math.max(0, series.length - 1) * barGap
  const ticks = Array.from({ length: 5 }, (_, index) => (yMax / 4) * index)
  const needsScroll = width > MIN_WIDTH

  return (
    <div className="chart-canvas" style={needsScroll ? { overflowX: 'auto' } : undefined}>
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={ariaLabel}
        style={needsScroll ? { minWidth: width } : undefined}
      >
        <text x={PADDING.left} y={14} fontSize="9" fill="#82968d">menit</text>
        {ticks.map(tick => {
          const y = yForMinutes(tick)
          return (
            <g key={tick}>
              <line x1={PADDING.left} y1={y} x2={width - PADDING.right} y2={y} stroke="#e2ede7" strokeWidth="1" />
              <text x={PADDING.left - 8} y={y + 3} textAnchor="end" fontSize="9" fill="#82968d">{formatTick(tick)}</text>
            </g>
          )
        })}
        {Array.from({ length: WEEKS }, (_, index) => {
          const week = index + 1
          const center = xCenter(week)
          return (
            <g key={week}>
              <line x1={center} y1={PADDING.top} x2={center} y2={baseline} stroke="#f4f8f6" strokeWidth="1" />
              <text x={center} y={HEIGHT - 10} textAnchor="middle" fontSize="9" fill="#82968d">{week}</text>
            </g>
          )
        })}
        {series.map((entry, seriesIndex) => {
          const startX = xCenter(1) - seriesWidth / 2 + seriesIndex * (barWidth + barGap)
          const points = entry.totals.flatMap((minutes, index) => minutes === null ? [] : [{ week: index + 1, minutes }])
          return (
            <g key={entry.id}>
              {points.map(point => {
                const height = Math.max(2, (point.minutes / yMax) * plotHeight)
                const y = baseline - height
                const x = startX + (point.week - 1) * groupWidth
                return (
                  <g key={`${entry.id}-${point.week}`}>
                    <title>{`${entry.label} · Minggu ${point.week}: ${formatMinutes(point.minutes)}`}</title>
                    <rect
                      className="chart-bar"
                      x={x}
                      y={y}
                      width={barWidth}
                      height={height}
                      rx={Math.min(4, height / 2)}
                      fill={entry.color}
                    />
                    <text
                      x={x + barWidth / 2}
                      y={y - 5}
                      textAnchor="middle"
                      fontSize={grouped ? 8 : 9}
                      fontWeight="700"
                      fill="#557166"
                    >
                      {formatMinutes(point.minutes, true)}
                    </text>
                  </g>
                )
              })}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function ScreenTimeChart({ questions, answers, emptyText = 'Belum ada data screen time.' }: {
  questions: ScreenTimeQuestion[]
  answers: ScreenTimeAnswer[]
  emptyText?: string
}) {
  const totals = useMemo(() => buildWeeklyMinutes(questions, answers), [questions, answers])
  const summary = useMemo(() => summarizeWeeks(totals), [totals])

  if (summary.filledWeeks.length === 0) {
    return <div className="empty-state">{emptyText}</div>
  }

  const series: ChartSeries[] = [{ id: 'child', label: 'Screen time', color: SCREEN_TIME_COLORS[0], totals }]

  return (
    <div className="screen-time-chart">
      <div className="chart-summary">
        <div className="summary-card">
          <small>Total minggu terakhir</small>
          <b>{summary.latest ? formatMinutes(summary.latest.minutes) : '-'}</b>
          <span>{summary.latest ? `Minggu ${summary.latest.week}` : 'Belum terisi'}</span>
        </div>
        <div className="summary-card">
          <small>Rata-rata per minggu</small>
          <b>{summary.filledWeeks.length > 0 ? formatMinutes(summary.average) : '-'}</b>
          <span>dari minggu yang terisi</span>
        </div>
        <div className="summary-card">
          <small>Minggu terisi</small>
          <b>{summary.filledWeeks.length} / 12</b>
          <span>pemantauan</span>
        </div>
      </div>

      <BarChart series={series} ariaLabel="Diagram batang screen time anak dalam menit dari minggu 1 sampai 12" />

      <div className="chart-week-totals">
        {totals.map((minutes, index) => (
          <div className={minutes === null ? 'week-total' : 'week-total filled'} key={index}>
            <small>M{index + 1}</small>
            <b>{minutes === null ? '—' : formatMinutes(minutes, true)}</b>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ScreenTimeComparisonChart({ childrenData, questions, answers, emptyText = 'Belum ada data screen time anak.' }: {
  childrenData: Child[]
  questions: ScreenTimeQuestion[]
  answers: ScreenTimeAnswer[]
  emptyText?: string
}) {
  const series = useMemo(() => {
    const answersByChild = new Map<string, ScreenTimeAnswer[]>()
    answers.forEach(answer => {
      const list = answersByChild.get(answer.childId) || []
      list.push(answer)
      answersByChild.set(answer.childId, list)
    })
    return childrenData
      .map(child => ({
        id: child.id,
        label: child.name,
        totals: buildWeeklyMinutes(questions, answersByChild.get(child.id) || []),
      }))
      .filter(entry => entry.totals.some(minutes => minutes !== null))
      .map((entry, index) => ({ ...entry, color: SCREEN_TIME_COLORS[index % SCREEN_TIME_COLORS.length] }))
  }, [answers, childrenData, questions])

  if (series.length === 0) {
    return <div className="empty-state">{emptyText}</div>
  }

  return (
    <div className="screen-time-chart screen-time-comparison-chart">
      <BarChart series={series} ariaLabel="Diagram batang perbandingan screen time semua anak dalam menit dari minggu 1 sampai 12" />
      <div className="chart-legend">
        {series.map(entry => (
          <div className="legend-item" key={entry.id}>
            <span className="legend-dot" style={{ background: entry.color }} />
            <span>{entry.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
