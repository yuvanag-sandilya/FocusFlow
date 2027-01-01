import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Filter, History as HistoryIcon, Search } from 'lucide-react'
import type { RecordEntry } from '../focus/session'
import { type Catalog, completed } from './analytics'
import { time } from './format'
import { Empty, Panel, Select } from './shared'

const columns = ['Date & time','Task','Subject','Planned','Focused','Distracted','Distractions','Score','Status'] as const
type Column = Exclude<typeof columns[number], 'Score'>
const pageSize = 10
const date = new Intl.DateTimeFormat('en-US', {year:'numeric',month:'short',day:'numeric'})
const clock = new Intl.DateTimeFormat('en-US', {hour:'numeric',minute:'2-digit'})
const statusOf = (s: RecordEntry) => completed(s) ? 'Completed' : 'Ended early'
const fields = (s: RecordEntry) => ({
  'Date & time':s.start, Task:s.task ?? 'No task', Subject:s.subject, Planned:s.goal,
  Focused:s.focused, Distracted:s.away, Distractions:s.interruptions.length, Status:statusOf(s),
})

export function History({sessions, index, open}: {
  sessions: RecordEntry[]; index: Catalog; open: (session: RecordEntry) => void
}) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [sort, setSort] = useState<{key:Column; ascending:boolean}>({key:'Date & time',ascending:false})
  const results = useMemo(() => {
    const term = query.trim().toLowerCase()
    return sessions.filter(s => (!status || statusOf(s) === status) &&
      (!term || [fields(s).Task, s.subject, date.format(s.start)].some(v => v.toLowerCase().includes(term))))
      .sort((a,b) => {
        const x = fields(a)[sort.key], y = fields(b)[sort.key]
        const diff = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
        return sort.ascending ? diff : -diff
      })
  }, [query, status, sessions, sort])
  const pages = Math.ceil(results.length / pageSize)
  const current = Math.min(page, Math.max(0,pages-1))
  const start = current * pageSize

  function sortBy(key: Column) {
    setSort({key, ascending:key !== sort.key || !sort.ascending})
    setPage(0)
  }

  return <Panel icon={HistoryIcon} title="Session history" actions={<div className="history-tools">
    <label><Search size={16}/><input type="search" aria-label="Search sessions" placeholder="Search sessions"
      value={query} onChange={e => {setQuery(e.target.value); setPage(0)}}/></label>
    <Select label="Session status" icon={Filter} value={status} onChange={value => {setStatus(value); setPage(0)}}>
      <option value="">All statuses</option><option>Completed</option><option>Ended early</option>
    </Select>
  </div>}>
    {!results.length ? <Empty icon={HistoryIcon} title={sessions.length ? 'No matching sessions' : 'No saved sessions'}>
      {sessions.length ? 'Try a different search or status.' : 'Sessions appear here when you finish or end the timer.'}
    </Empty> : <>
      <p className="history-help">Open a date to view the summary. Rows show full sessions, including time outside the selected dates.</p>
      <div className="history-sort">
        <Select label="Sort sessions by" icon={ArrowUpDown} value={sort.key} onChange={key => sortBy(key as Column)}>
          {columns.filter(key => key !== 'Score').map(key => <option key={key}>{key}</option>)}
        </Select>
        <button className="soft" onClick={() => sortBy(sort.key)}>
          {sort.ascending ? <ArrowUp size={15}/> : <ArrowDown size={15}/>}
          {sort.ascending ? 'Ascending' : 'Descending'}
        </button>
      </div>
      <div className="analysis-scroll history-table" role="region" aria-label="Sessions" tabIndex={0}>
        <table>
          <thead><tr>{columns.map(key => {
            const active = sort.key === key
            const Icon = !active ? ArrowUpDown : sort.ascending ? ArrowUp : ArrowDown
            return <th key={key} scope="col" aria-sort={active ? sort.ascending ? 'ascending' : 'descending' : undefined}>
              {key === 'Score' ? key : <button onClick={() => sortBy(key)}>{key}<Icon size={12}/></button>}
            </th>
          })}</tr></thead>
          <tbody>{results.slice(start,start + pageSize).map((s,i) => <tr key={s.start + '-' + i} onClick={() => open(s)}>
            <th scope="row"><button className="text-link">{date.format(s.start)}<small>{clock.format(s.start)}</small></button></th>
            <td>{s.task ?? 'No task'}</td>
            <td><span><i className="dot" style={{background:index.subjects.get(index.key(s))?.color}}/>{s.subject}</span></td>
            <td data-label="Planned">{time(s.goal)}</td><td data-label="Focused">{time(s.focused)}</td>
            <td data-label="Distracted">{time(s.away)}</td>
            <td data-label="Distractions">{s.interruptions.length}</td><td data-label="Score" title="Focus scores aren’t recorded">—</td>
            <td><b className={completed(s) ? 'better' : 'early'}>{statusOf(s)}</b></td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="history-pages">
        <span aria-live="polite">{start + 1}–{Math.min(start + pageSize,results.length)} of {results.length} sessions</span>
        {pages > 1 && <>
          <button className="icon" aria-label="Previous page" disabled={!current} onClick={() => setPage(current-1)}><ChevronLeft/></button>
          {current+1} / {pages}
          <button className="icon" aria-label="Next page" disabled={current+1 === pages} onClick={() => setPage(current+1)}><ChevronRight/></button>
        </>}
      </div>
    </>}
  </Panel>
}
