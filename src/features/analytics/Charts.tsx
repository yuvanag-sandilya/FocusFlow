import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartColumn, ChartNoAxesCombined, ChartSpline, ClipboardList, Zap } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import type { Report } from './analytics'
import { number, percent, time } from './format'
import { Empty, Metrics, Panel } from './shared'

const series = {
  focused: {name:'Focused', color:'var(--a-purple)'},
  away: {name:'Distracted', color:'var(--a-coral)'},
  distractions: {name:'Distractions', color:'var(--a-orange)'},
  planned: {name:'Planned', color:'var(--a-plan)'},
}
type Key = keyof typeof series

export const tipStyle = {
  background:'var(--surface)', color:'var(--ink)', border:'1px solid var(--line)',
  borderRadius:12, fontSize:13, boxShadow:'0 6px 22px #12103014', maxWidth:210, overflowWrap:'anywhere' as const,
}

// Choose whole clock intervals so the chart scale reads in minutes or hours.
function timeTicks(max: number) {
  const units = [1,2,5,10,15,30,60,120,300,600,900,1800,3600,7200,10800,21600,43200]
  const seconds = units.find(step => step * 5000 >= max) ?? Math.ceil(max / 18000000) * 3600
  const step = seconds * 1000
  return Array.from({length:Math.ceil(max / step) + 1}, (_,i) => i * step)
}

function axisTime(ms: number) {
  if (!ms) return '0'
  if (ms % 3600000 === 0) return ms / 3600000 + 'h'
  return ms % 60000 === 0 ? ms / 60000 + 'm' : ms / 1000 + 's'
}

function Bars({report, keys, goal, stacked, empty}: {
  report: Report; keys: Key[]; goal?: number; stacked?: boolean; empty: string
}) {
  const [hidden, setHidden] = useState<Key[]>([])
  const [showGoal, setShowGoal] = useState(true)
  const reduced = useReducedMotion()
  const {points} = report
  const counts = keys[0] === 'distractions'
  const active = keys.filter(k => !hidden.includes(k))
  const hasData = points.some(point => keys.some(key => point[key] > 0))
  const maximum = points.reduce((high,p) => Math.max(high, stacked
    ? active.reduce((sum,k) => sum + p[k],0) : Math.max(...active.map(k => p[k]))), showGoal ? goal ?? 0 : 0)
  const ticks = !counts && maximum > 0 ? timeTicks(maximum) : undefined
  const toggle = (key: Key) => setHidden(hidden.includes(key) ? hidden.filter(k => k !== key) : [...hidden, key])
  return <div className="analysis-bars">
    <div className="analysis-legend">
      {keys.map(key => <button key={key} aria-pressed={!hidden.includes(key)}
        disabled={active.length === 1 && active.includes(key)} onClick={() => toggle(key)}>
        <i style={{background:series[key].color}}/>{series[key].name}
      </button>)}
      {goal && <button className="analysis-goal" aria-pressed={showGoal} onClick={() => setShowGoal(!showGoal)}>
        Daily goal · {time(goal)}
      </button>}
      <small>{report.unit}</small>
    </div>
    <div className="bar-plot">
      {hasData ? <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{top:10, right:6, left:0, bottom:0}} barGap={3} barCategoryGap="20%">
          <CartesianGrid stroke="var(--line)" strokeDasharray="4 4" vertical={false}/>
          <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={10}
            tick={{fill:'var(--muted)',fontSize:11}} minTickGap={12} interval="preserveStartEnd"/>
          <YAxis ticks={ticks} domain={ticks ? [0,ticks.at(-1)!] : [0,'auto']} width={48} axisLine={false} tickLine={false} tickMargin={9} allowDecimals={false}
            tick={{fill:'var(--muted)',fontSize:11}} tickFormatter={counts ? number : axisTime}/>
          <Tooltip cursor={{fill:'var(--tint)',opacity:.55}} contentStyle={tipStyle}
            itemStyle={{color:'var(--ink)',paddingBottom:0}}
            labelFormatter={(_,payload) => payload[0]?.payload.detail}
            formatter={value => counts ? number(Number(value)) : time(Number(value))}/>
          {showGoal && goal && <ReferenceLine y={goal} stroke="var(--muted)" strokeDasharray="5 4" ifOverflow="extendDomain"/>}
          {active.map((key,i) => <Bar key={key} dataKey={key} name={series[key].name}
            stackId={stacked ? 'time' : undefined} fill={series[key].color} maxBarSize={38}
            radius={stacked && i < active.length-1 ? 0 : [5,5,0,0]}
            isAnimationActive={!reduced} animationDuration={330}/>)}
        </BarChart>
      </ResponsiveContainer> : <Empty icon={ChartColumn} title={empty}>
        {report.current.sessions.length ? 'Try a different period or subject.' : 'Choose another period or save a focus session.'}
      </Empty>}
    </div>
  </div>
}

export function FocusCharts({report, goal}: {report: Report; goal?: number}) {
  return <div className="analysis-pair focus-charts">
    <Panel icon={ChartColumn} title="Focus time analysis">
      <Bars report={report} keys={['focused','away']} stacked goal={goal} empty="No focus time recorded"/>
    </Panel>
    <Panel icon={ChartSpline} title="Focus score trend">
      <Empty icon={ChartNoAxesCombined} title="Focus score unavailable">
        Focus Flow records time and interruptions. It doesn’t calculate a focus score, so there’s no trend to display.
      </Empty>
    </Panel>
  </div>
}

export function Distractions({report}: {report: Report}) {
  const [frequency, setFrequency] = useState(true)
  const {current: c} = report
  return <Panel icon={Zap} title="Distraction analysis" actions={<div className="tabs">
    <button aria-pressed={frequency} onClick={() => setFrequency(true)}>Frequency</button>
    <button aria-pressed={!frequency} onClick={() => setFrequency(false)}>Duration</button>
  </div>}>
    <div className="analysis-detail">
      <Bars report={report} keys={frequency ? ['distractions'] : ['away']}
        empty={frequency ? 'No distractions started in this period' : 'No distracted time recorded'}/>
      <Metrics items={[
        ['Total distractions',number(c.distractions)], ['Distracted time',time(c.away)],
        ['Average distraction',time(c.averageAway)], ['Longest distraction',time(c.longestAway)],
        ['Distractions / focus hour',number(c.frequency)], ['Distraction-free sessions',number(c.clean)],
        ['Average uninterrupted focus',time(c.averageRun)], ['Longest uninterrupted focus',time(c.longestRun)],
      ]}/>
    </div>
  </Panel>
}

export function StudyPlan({report}: {report: Report}) {
  const {plan, current} = report
  return <Panel icon={ClipboardList} title="Planned vs actual study">
    <div className="analysis-detail">
      <Bars report={report} keys={['planned','focused']} empty="No study blocks or focus time"/>
      <Metrics items={[
        ['Planned study', time(plan.planned)], ['Actual focus', time(current.focused)],
        ['Completed tasks', number(plan.done)], ['Partially completed', number(plan.partial)],
        ['Rescheduled tasks', '—'], ['Overdue tasks','—'],
        ['Tasks in period',number(plan.total)], ['Completion rate',percent(plan.rate)],
      ]}/>
    </div>
    <p className="analysis-note">Plans use scheduled study blocks. Tasks scheduled, studied or marked complete in this period count once.
      Partial means studied and still open at period end. Due dates and rescheduling history aren’t recorded.</p>
  </Panel>
}
