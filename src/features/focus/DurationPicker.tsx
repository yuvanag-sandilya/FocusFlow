import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { Dialog } from '../../ui/Dialog'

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
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') { e.preventDefault(); setTyping(null) }
      }}
      onBlur={() => {
        if (typing) jump(center + Math.min(limit-1, Number(typing)), false)
        setTyping(null)
      }}/>}
  </div>
}

export function DurationPicker({ seconds, save, close }: {
  seconds: number; save: (n: number) => void; close: () => void
}) {
  const [duration, setDuration] = useState(seconds)
  return <Dialog title="Custom focus time" close={close}>
    <div className="wheels">
      {['Hours','Minutes','Seconds'].map((label, i) => {
        const unit = [3600,60,1][i]
        const limit = i ? 60 : 24
        const part = (n: number) => Math.floor(n / unit) % limit
        return <Wheel key={label} label={label} initial={part(seconds)} limit={limit}
          change={n => setDuration(prev => prev + (n - part(prev)) * unit)} />
      })}
    </div>
    <p className="text-center text-sm my-4">Scroll or select the middle number to type.</p>
    <button className="primary w-full disabled:opacity-50" disabled={!duration} onClick={() => save(duration)}>Set duration</button>
  </Dialog>
}
