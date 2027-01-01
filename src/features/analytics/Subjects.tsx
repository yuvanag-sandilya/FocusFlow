import { ChartPie, ListOrdered, BookOpen } from 'lucide-react'
import { PieChart, Pie, Tooltip } from 'recharts'
import { useReducedMotion } from 'motion/react'
import { perHour, type Report } from './analytics'
import { number, percent, time } from './format'
import { Empty, Panel } from './shared'
import { tipStyle } from './Charts'

export function Subjects({report}: {report: Report}) {
  const {subjects, focused} = report.current
  const slices = subjects.filter(s => s.focused > 0).map(s => ({...s, fill:s.color}))
  const share = (ms: number) => percent(ms * 100 / focused)
  const reduced = useReducedMotion()
  return <div className="analysis-pair subject-charts">
    <Panel title="Subject distribution" icon={ChartPie}>
      {focused > 0 ? <div className="subject-share">
        <div className="subject-ring">
          <PieChart width={176} height={176}>
            <Pie data={slices} dataKey="focused" nameKey="name" innerRadius={60} outerRadius={83}
              startAngle={90} endAngle={-270} stroke="var(--surface)" strokeWidth={2}
              isAnimationActive={!reduced} animationDuration={350}/>
            <Tooltip contentStyle={tipStyle} wrapperStyle={{zIndex:2}} itemStyle={{color:'var(--ink)'}}
              allowEscapeViewBox={{x:true,y:true}}
              formatter={value => time(Number(value)) + ' · ' + share(Number(value))}/>
          </PieChart>
          <div><strong>{time(focused,true)}</strong><small>Focused</small></div>
        </div>
        <ul>{slices.map(s => <li key={s.id}>
          <i className="dot" style={{background:s.color}}/>
          <span>{s.name}<small>{time(s.focused)}</small></span><b>{share(s.focused)}</b>
        </li>)}</ul>
      </div> : <Empty icon={ChartPie} title="No focused time to distribute">Saved focus time will be grouped by subject.</Empty>}
    </Panel>
    <Panel title="Subject performance" icon={ListOrdered}>
      {subjects.length ? <div className="analysis-scroll" tabIndex={0} role="region" aria-label="Subject comparison">
        <table>
          <thead><tr><th>Subject</th><th>Focus time</th><th>Sessions</th><th>Avg. score</th><th>Distractions<br/>/ focus hour</th></tr></thead>
          <tbody>{subjects.map(s => <tr key={s.id}>
            <th scope="row"><span><i className="dot" style={{background:s.color}}/>{s.name}</span></th>
            <td data-label="Focus time">{time(s.focused)}</td><td data-label="Sessions">{s.sessions}</td>
            <td data-label="Avg. score" title="Focus scores aren’t recorded">—</td>
            <td data-label="Distractions / h">{number(perHour(s.distractions,s.focused))}</td>
          </tr>)}</tbody>
        </table>
      </div> : <Empty icon={BookOpen} title="No subjects studied">Save a session to compare subject performance.</Empty>}
    </Panel>
  </div>
}
