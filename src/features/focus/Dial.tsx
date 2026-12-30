import { clock } from './session'

const ticks = Array.from({length: 60}, (_, i) =>
  <path key={i} d={i % 5 ? 'M120 17v3' : 'M120 17v7'} transform={'rotate(' + i * 6 + ' 120 120)'}
    stroke="currentColor" strokeWidth={i % 5 ? 1 : 1.6} opacity={i % 5 ? .38 : .76} />)

export function Dial({ focused, goal, status }: { focused: number; goal: number; status: string }) {
  const progress = focused / goal
  return <div className="dial" role="progressbar" aria-label={status} aria-valuemin={0} aria-valuemax={100}
    aria-valuenow={Math.floor(progress * 100)} aria-valuetext={clock(focused) + ' of ' + clock(goal)}>
    <svg viewBox="0 0 240 240" aria-hidden="true">
      <circle cx="120" cy="120" r="112" className="track" strokeWidth="7" />
      {ticks}
      <circle cx="120" cy="120" r="112" stroke="var(--accent)" strokeWidth="7" fill="none"
        transform="rotate(-90 120 120)" strokeDasharray="100" pathLength="100" strokeDashoffset={100 - progress * 100} />
      <circle cx="120" cy="8" r="7" fill="var(--accent)" stroke="white" strokeWidth="2.5"
        transform={'rotate(' + progress * 360 + ' 120 120)'} />
    </svg>
    <span>{status}</span>
    <strong className={focused >= 3600000 ? 'hours' : ''}>{clock(focused)}</strong>
    <small>of {goal % 60000 === 0 && goal < 3600000 ? goal / 60000 + ' min' : clock(goal)}</small>
    {status !== 'Focus time' && <small>{clock(Math.ceil((goal - focused) / 1000) * 1000)} left</small>}
  </div>
}
