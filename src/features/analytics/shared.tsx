import type { ReactNode } from 'react'
import { ChevronDown, type LucideIcon } from 'lucide-react'

export function Panel({title, icon: Icon, actions, children, className = ''}: {
  title: string; icon: LucideIcon; actions?: ReactNode; children: ReactNode; className?: string
}) {
  return <section className={'card analysis-panel ' + className} aria-label={title}>
    <div className="card-heading"><h2><Icon/>{title}</h2>{actions}</div>
    {children}
  </section>
}

export function Empty({icon: Icon, title, children}: {icon: LucideIcon; title: string; children?: ReactNode}) {
  return <div className="analysis-empty">
    <span><Icon size={24}/></span>
    <strong>{title}</strong>
    {children && <p>{children}</p>}
  </div>
}

export function Select({label, icon: Icon, value, onChange, children}: {
  label: string; icon: LucideIcon; value: string; onChange: (value: string) => void; children: ReactNode
}) {
  return <label className="analysis-select">
    <Icon size={17}/>
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>{children}</select>
    <ChevronDown size={15}/>
  </label>
}

export function Metrics({items}: {items: [string, string][]}) {
  return <dl className="analysis-metrics">
    {items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>
}
