import { ArrowDownRight, ArrowUpRight, CalendarClock, CircleCheckBig, Gauge, Hourglass,
  Timer, Zap, type LucideIcon } from 'lucide-react'
import { comparison, type Report } from './analytics'
import { number, percent, time } from './format'
import type { Point } from './periods'

type Metric = 'focused'|'completed'|'distractions'|'away'|'daily'

function Sparkline({points, metric}: {points: Point[]; metric: Metric}) {
  const values = points.map(p => metric === 'daily' ? p.focused / p.days : p[metric])
  const max = Math.max(...values)
  if (!max || values.length < 2) return null
  const path = values.map((v,i) => [i * 96 / (values.length - 1), 32 - v / max * 28].join(','))
  return <svg className="sparkline" aria-hidden="true" viewBox="0 0 96 36" fill="none">
    <polygon points={'0,36 ' + path.join(' ') + ' 96,36'} fill="currentColor" opacity=".10"/>
    <polyline points={path.join(' ')} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
}

function Stat({report, label, icon: Icon, color, metric}: {
  report: Report; label: string; icon: LucideIcon; color: string; metric?: Metric
}) {
  const {current, previous, points} = report
  const value = metric ? current[metric] : null
  const format = (n: number) => metric === 'completed' || metric === 'distractions' ? number(n) : time(n, true)
  const baseline = metric ? previous[metric] : 0
  const change = comparison(value ?? 0, baseline, metric === 'distractions' || metric === 'away')
  const Arrow = change.direction > 0 ? ArrowUpRight : ArrowDownRight
  return <article className="card analysis-stat">
    <div className="stat-heading"><span style={{color}}><Icon size={18}/></span>{label}</div>
    <div className="stat-value">
      <strong title={value !== null && metric !== 'completed' && metric !== 'distractions' ? time(value) : undefined}>
        {value === null ? '—' : format(value)}
      </strong>
      {metric && <span style={{color}}><Sparkline metric={metric} points={points}/></span>}
    </div>
    <div className="stat-change">
      {!metric ? 'Scores aren’t recorded' : !previous.sessions.length ? 'No prior sessions' : <>
        {change.direction !== 0 ? <b className={change.improvement ? 'better' : 'worse'}>
          <Arrow size={14}/><span className="sr-only">{change.direction > 0 ? 'Up' : 'Down'}</span>
          {change.percent === null ? format(Math.abs(current[metric] - baseline)) : percent(change.percent)}
        </b> : 'No change'}
        <span>vs {format(baseline)} prior</span>
      </>}
    </div>
  </article>
}

export function Overview({report}: {report: Report}) {
  return <section aria-label="Overview" className="analysis-stats">
    <Stat report={report} label="Total focus time" metric="focused" icon={Timer} color="var(--accent)"/>
    <Stat report={report} label="Average focus score" icon={Gauge} color="var(--a-blue)"/>
    <Stat report={report} label="Sessions completed" metric="completed" icon={CircleCheckBig} color="var(--a-green)"/>
    <Stat report={report} label="Total distractions" metric="distractions" icon={Zap} color="var(--a-orange)"/>
    <Stat report={report} label="Total time lost" metric="away" icon={Hourglass} color="var(--a-rose)"/>
    <Stat report={report} label="Daily average focus time" metric="daily" icon={CalendarClock} color="var(--accent)"/>
  </section>
}
