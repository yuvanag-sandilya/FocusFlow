import { memo, useMemo, useState } from 'react'
import { BookOpen, CalendarDays } from 'lucide-react'
import type { Workspace } from '../../data/workspace'
import type { RecordEntry } from '../focus/session'
import { analyze, catalog } from './analytics'
import { validRange, presets, previousRange, rangeFor, rangeLabel, type Preset } from './periods'
import { Overview } from './Overview'
import { Distractions, FocusCharts, StudyPlan } from './Charts'
import { Subjects } from './Subjects'
import { History } from './History'
import { Select } from './shared'
import './analytics.css'

export default memo(function Analytics({data, today, openSession}: {
  data: Workspace; today: string; openSession: (entry: RecordEntry) => void
}) {
  const [subject, setSubject] = useState('')
  const [preset, setPreset] = useState<Preset>('Last 7 days')
  const [custom, setCustom] = useState(() => rangeFor('Last 7 days', today))
  const index = useMemo(() => catalog(data), [data])
  const range = useMemo(() => rangeFor(preset, today, custom), [preset,today,custom])
  const valid = validRange(range, today)
  const report = useMemo(() => valid ? analyze(data,index,subject,range) : null, [valid,data,index,subject,range])

  return <div className="analytics">
    <div className="analysis-filters">
      <Select label="Date range" icon={CalendarDays} value={preset} onChange={value => setPreset(value as Preset)}>
        {presets.map(name => <option key={name}>{name}</option>)}
      </Select>
      <Select label="Subject" icon={BookOpen} value={subject} onChange={setSubject}>
        <option value="">All subjects</option>
        {[...index.subjects.values()].map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </Select>
      {preset === 'Custom range' && <div className="analysis-dates">
        {(['from','to'] as const).map(field => <label key={field}>{field === 'from' ? 'From' : 'To'}
          <input type="date" value={custom[field]} max={today}
            onChange={e => setCustom({...custom,[field]:e.target.value})}/>
        </label>)}
      </div>}
      {report && <div className="analysis-period" aria-live="polite">
        <strong>{rangeLabel(range)}</strong><p>Compared with {rangeLabel(previousRange(range))}</p>
      </div>}
    </div>
    {index.skipped > 0 && <p className="analysis-note" role="status">
      {index.skipped} saved {index.skipped === 1 ? 'session has' : 'sessions have'} incomplete timing records and
      {index.skipped === 1 ? ' is' : ' are'} excluded from analytics.
    </p>}
    {!report ? <p role="alert" className="card">Choose a valid start and end date in order, ending on or before today.</p> : <>
      <Overview report={report}/>
      <FocusCharts report={report} goal={!subject && report.unit === 'Daily' ? data.dailySeconds * 1000 : undefined}/>
      <Subjects report={report}/>
      <Distractions report={report}/>
      <StudyPlan report={report}/>
      <History key={subject + range.from + range.to} sessions={report.current.sessions} index={index} open={openSession}/>
    </>}
  </div>
})
