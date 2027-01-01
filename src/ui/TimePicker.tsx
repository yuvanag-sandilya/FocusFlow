import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { createPortal } from 'react-dom'
import { Clock3 } from 'lucide-react'
import { Dialog } from './Dialog'
import { ClockPicker } from './ClockPicker'
import { DAY, hms, MAX_BLOCK, timeOf } from './time'
import './time-picker.css'

const height = 42
const format = (n: number) => String(n).padStart(2, '0')

function Wheel({ label, limit, initial, change }: {
  label: string; limit: number; initial: number; change: (n: number) => void
}) {
  const track = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const center = limit * 5
  const [row, setRow] = useState(center + initial)
  const [typing, setTyping] = useState<string | null>(null)
  const value = row % limit

  useEffect(() => {
    const el = track.current!
    el.scrollTop = (center + initial) * height
    function recenter() {
      const index = Math.round(el.scrollTop / height)
      if (index < limit * 3 || index >= limit * 8)
        el.scrollTop = (center + (index % limit)) * height
    }
    el.addEventListener('scrollend', recenter)
    return () => el.removeEventListener('scrollend', recenter)
  }, [center, initial, limit])

  function jump(index: number, animate = true) {
    track.current!.scrollTo({top: index * height, behavior: animate && !reduced ? 'smooth' : 'instant'})
    if (!animate) {
      setRow(index)
      change(index % limit)
    }
  }

  return <div className="wheel">
    <span>{label}</span>
    <div role="spinbutton" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={limit-1}
      tabIndex={0} className="track-wheel" ref={track}
      onScroll={e => {
        const index = Math.round(e.currentTarget.scrollTop / height)
        if (index !== row) { setRow(index); change(index % limit) }
      }}
      onKeyDown={e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault()
          jump(row + (e.key === 'ArrowDown' ? 1 : -1), false)
        } else if (/^[0-9]$/.test(e.key)) {
          e.preventDefault()
          setTyping(e.key)
        } else if (e.key === 'Enter') setTyping('')
      }}>
      {Array.from({length: limit * 11}, (_, index) =>
        <div key={index} aria-hidden="true" className={row === index ? 'chosen-number' : ''}
          onClick={() => row === index ? setTyping('') : jump(index)}>
          {format(index % limit)}
        </div>)}
    </div>
    {typing !== null && <input autoFocus inputMode="numeric" aria-label={'Enter ' + label}
      value={typing} placeholder={format(value)} maxLength={2}
      onChange={e => setTyping(e.target.value.replace(/\D/g,''))}
      onKeyDown={e => {
        if (e.key === 'Enter') {
          e.preventDefault()
          e.currentTarget.blur()
        }
        if (e.key === 'Escape') { e.preventDefault(); setTyping(null) }
      }}
      onBlur={() => {
        if (typing) jump(center + Math.min(limit-1, Number(typing)), false)
        setTyping(null)
      }}/>}
  </div>
}

interface PickerProps {
  seconds: number
  title: string
  save: (seconds: number) => void
  close: () => void
  kind: 'goal' | 'duration' | 'focus'
}

export function TimePicker({ seconds, title, save, close, kind }: PickerProps) {
  const [value, setValue] = useState(seconds)
  const max = kind === 'duration' ? MAX_BLOCK : kind === 'goal' ? DAY : DAY - 1
  const error = value === 0 ? 'Choose at least one second.'
    : value > max ? 'Maximum duration is ' + hms(max) + '.' : ''
  const action = kind === 'goal' ? 'Set daily goal' : 'Set duration'

  return <Dialog title={title} close={close}>
    <div className="wheels">
      {['Hours','Minutes','Seconds'].map((label, i) => {
        const unit = [3600,60,1][i]
        const limit = i ? 60 : Math.floor(max / 3600) + 1
        const part = (n: number) => Math.floor(n / unit) % limit
        return <Wheel key={label} label={label} initial={part(seconds)} limit={limit}
          change={n => setValue(prev => prev + (n - part(prev)) * unit)} />
      })}
    </div>
    <p className="text-center text-sm my-4" aria-live="polite">
      {error || 'Scroll or select the middle number to type.'}
    </p>
    <button type="button" className="primary w-full" disabled={!!error} onClick={() => save(value)}>{action}</button>
  </Dialog>
}

// Portal keeps wheel keyboard entry and Escape independent of the surrounding editor form.
export function TimeField({ label, seconds, onChange, kind = 'duration' }: {
  label: string; seconds: number; onChange: (seconds: number) => void; kind?: 'start' | 'duration'
}) {
  const [open,setOpen] = useState(false)
  const display = kind === 'start' ? timeOf(seconds) : hms(seconds)
  const picker = { seconds, title:label, close:()=>setOpen(false),
    save:(value:number)=>{onChange(value);setOpen(false)} }
  return <div className="time-field">
    <span>{label}</span>
    <button type="button" aria-label={label + ' ' + display} aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <Clock3 size={16}/>{display}
    </button>
    {open && createPortal(kind === 'start' ? <ClockPicker {...picker}/> : <TimePicker {...picker} kind={kind}/>, document.body)}
  </div>
}
