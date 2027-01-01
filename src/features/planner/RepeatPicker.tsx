import { CalendarDays, Repeat2, X } from 'lucide-react'
import { localDay, shift, type Repeat } from './schedule'

const weekdays = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
const all = [1,2,3,4,5,6,0]

export function RepeatPicker({date,repeat,change}: {
  date:string; repeat?:Repeat; change:(repeat?:Repeat)=>void
}) {
  const daily = repeat?.days.length === 7
  const mode = !repeat ? 'Once' : daily ? 'Every day' : 'Pick days'
  return <div className="repeat-picker">
    <div className="repeat-heading"><Repeat2 size={16}/>Repeat</div>
    <div className="tabs" role="group" aria-label="Repeat">
      {['Once','Every day','Pick days'].map(label =>
        <button key={label} type="button" aria-pressed={label === mode} onClick={() => {
          if (label !== mode) change(label === 'Once' ? undefined : {...repeat,days:label === 'Every day' ? all : []})
        }}>{label}</button>)}
    </div>
    {repeat && <>
      <div className="weekdays" role="group" aria-label="Repeat on">
        {all.map(day => {
          const selected = repeat.days.includes(day)
          return <button type="button" key={day} aria-label={weekdays[day]} aria-pressed={selected}
            onClick={()=>change({...repeat,days:selected ? repeat.days.filter(d=>d!==day) : [...repeat.days,day]})}>
            {weekdays[day].slice(0,2)}
          </button>
        })}
      </div>
      <div className="repeat-end">
        {repeat.until === undefined ? <>
          <span>No end date</span>
          <button type="button" className="text-link" disabled={!date}
            onClick={()=>change({...repeat,until:shift(date,28)})}><CalendarDays size={15}/>Set end date</button>
        </> : <>
          <label>Ends on<input type="date" min={date} required value={repeat.until}
            onChange={e=>change({...repeat,until:e.target.value})}/></label>
          <button type="button" className="icon" aria-label="Remove end date" onClick={()=>change({...repeat,until:undefined})}><X/></button>
        </>}
      </div>
      {date && repeat.days.length > 0 && !repeat.days.includes(localDay(date).getDay()) &&
        <p>Starts on the first selected day after this date.</p>}
    </>}
  </div>
}
