import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Dialog } from './Dialog'
import { clockParts, clockSeconds } from './time'

const fields = ['hours', 'minutes', 'seconds'] as const
type Field = typeof fields[number]
const marks = Array.from({length: 12}, (_, i) => i)
const pad = (n: number) => String(n).padStart(2, '0')

export function ClockPicker({ seconds, title, save, close }: {
  seconds: number; title: string; save: (seconds: number) => void; close: () => void
}) {
  const [time, setTime] = useState(() => clockParts(seconds))
  const [field, setField] = useState<Field>('hours')
  const typed = useRef({digits:'', at:0})
  const hours = field === 'hours'
  const steps = hours ? 12 : 60
  const angle = time[field] * 360 / steps

  function change(unit: Field, n: number) {
    setTime(prev => ({...prev, [unit]: n}))
  }

  function keyDown(e: KeyboardEvent, unit: Field) {
    const min = unit === 'hours' ? 1 : 0
    const max = unit === 'hours' ? 12 : 59
    const current = time[unit]
    if (/^\d$/.test(e.key)) {
      const digits = (e.timeStamp - typed.current.at < 1200 ? typed.current.digits : '') + e.key
      typed.current = {digits: digits.length === 1 ? digits : '', at:e.timeStamp}
      if (+digits >= min && +digits <= max) change(unit, +digits)
    } else {
      typed.current.digits = ''
      if (e.key === 'ArrowUp') change(unit, current === max ? min : current + 1)
      else if (e.key === 'ArrowDown') change(unit, current === min ? max : current - 1)
      else if (e.key === 'Home') change(unit, min)
      else if (e.key === 'End') change(unit, max)
      else return
    }
    e.preventDefault()
  }

  function point(e: PointerEvent<SVGSVGElement>) {
    // Tapping a printed number selects it exactly. Dragging uses every tick.
    if (e.type === 'pointerdown' && e.target instanceof SVGTextElement) {
      change(field, Number(e.target.textContent))
      return true
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2
    const y = e.clientY - rect.top - rect.height / 2
    if (Math.hypot(x, y) < rect.width * .1) return false
    const turns = Math.atan2(x, -y) / (Math.PI * 2)
    const value = Math.round((turns + 1) * steps) % steps
    change(field, hours ? value || 12 : value)
    return true
  }

  return <Dialog title={title} close={close}>
    <div className="clock-controls">
      {fields.map(unit => <div key={unit} className="clock-unit">
        <span>{unit}</span>
        <button type="button" role="spinbutton" aria-label={unit} aria-valuenow={time[unit]}
          aria-valuemin={unit === 'hours' ? 1 : 0} aria-valuemax={unit === 'hours' ? 12 : 59}
          className={field === unit ? 'active' : ''}
          onFocus={() => { typed.current.digits = ''; setField(unit) }}
          onClick={() => setField(unit)} onKeyDown={e => keyDown(e, unit)}>
          {pad(time[unit])}
        </button>
      </div>)}
      <div className="clock-period">
        {(['AM','PM'] as const).map(period =>
          <button key={period} type="button" aria-pressed={time.period === period}
            onClick={() => setTime({...time, period})}>{period}</button>)}
      </div>
    </div>
    <svg viewBox="0 0 260 260" className="clock-face" aria-hidden="true"
      onPointerDown={e => {
        if (e.isPrimary && e.button === 0 && point(e)) e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) point(e) }}
      onPointerUp={e => {
        if (e.currentTarget.hasPointerCapture(e.pointerId) && hours) setField('minutes')
      }}>
      {Array.from({length:60}, (_, i) =>
        <path key={i} transform={'rotate(' + i*6 + ' 130 130)'} d={i % 5 ? 'M130 4v3' : 'M130 4v6'}
          stroke="var(--muted)" opacity={i % 5 ? .35 : .8}/>)}
      <g transform={'rotate(' + angle + ' 130 130)'} fill="currentColor">
        <circle cx="130" cy="130" r="5"/>
        <path d="M130 130V32" stroke="currentColor" strokeWidth="2"/>
        {(hours || time[field] % 5 === 0) && <circle cx="130" cy="32" r="18"/>}
        <circle cx="130" cy="6" r="3"/>
      </g>
      {marks.map(i => {
        const n = hours ? i || 12 : i * 5
        const radians = i * Math.PI / 6
        return <text key={i} x={130 + 98 * Math.sin(radians)} y={130 - 98 * Math.cos(radians)}
          textAnchor="middle" dy=".35em" fill={time[field] === n ? 'white' : 'var(--ink)'}>
          {hours ? n : pad(n)}
        </text>
      })}
    </svg>
    <button type="button" className="primary w-full" onClick={() => save(clockSeconds(time))}>Set start time</button>
  </Dialog>
}
