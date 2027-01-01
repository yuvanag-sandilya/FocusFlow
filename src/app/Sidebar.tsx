import { motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { NavLink } from 'react-router'
import { ChevronDown, Settings, X } from 'lucide-react'
import type { Workspace } from '../data/workspace'

const pages = [
  { label: 'Dashboard', path: '/', glyph: <>
    <rect className="tone" x="3" y="3" width="7" height="8" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/>
    <rect x="3" y="15" width="7" height="6" rx="2"/><rect className="tone" x="14" y="12" width="7" height="9" rx="2"/>
  </> },
  { label: 'Focus timer', path: '/focus', glyph: <>
    <circle className="tone" cx="12" cy="13.5" r="8.3"/><path d="M9 2h6M18.5 7l1.5-1.5M12 13.5 15 10"/>
  </> },
  { label: 'My tasks', path: '/tasks', glyph: <>
    <rect className="tone" x="3" y="3" width="18" height="18" rx="5"/><path d="m8 12 3 3 5-6"/>
  </> },
  { label: 'Planner', path: '/planner', glyph: <>
    <rect className="tone" x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M4 10h16M8 15h3"/>
  </> },
  { label: 'Analytics', path: '/analytics', glyph: <>
    <rect className="tone" x="3" y="12" width="4" height="9" rx="1.3"/>
    <rect x="10" y="3" width="4" height="18" rx="1.3"/>
    <rect className="tone" x="17" y="8" width="4" height="13" rx="1.3"/>
  </> },
  { label: 'My subjects', path: '/subjects', glyph: <>
    <path className="tone" d="M3 3h5v18H3zM10 5h4v16h-4z"/><path d="m15 5 4-1 4 16-4 1zM4 8h3"/>
  </> },
]

interface Props {
  data: Workspace
  mobile: boolean
  close: () => void
  collapsed: boolean
  collapse: () => void
}

function Navigation({ data, close, drawer = false }: Pick<Props,'data'|'close'> & {drawer?:boolean}) {
  const [open,setOpen] = useState(false)
  const list = useId()
  return <>
    <div className="brand flex items-center">
      <img width="37" height="37" src="/flow.svg" alt="" />
      <span>Focus Flow</span>
      {drawer && <button className="icon ml-auto" aria-label="Close menu" onClick={close}><X /></button>}
    </div>
    <nav aria-label="Workspace">
      {pages.map(({ path, label, glyph }) =>
        <div key={path} className="nav-row">
          <NavLink to={path} title={label} aria-label={label} onClick={close}>
            {({isActive}) => <>
              {isActive && <motion.i className="nav-highlight" layoutId={drawer ? 'drawer-page' : 'page'} transition={{type:'spring',stiffness:380,damping:34}}/>}
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">{glyph}</svg>
              <span>{label}</span>
              {path === '/focus' && data.session && <i className="dot ml-auto bg-violet-500" />}
            </>}
          </NavLink>
          {path === '/subjects' && <button className="icon subject-toggle" aria-controls={list}
            aria-expanded={open} aria-label={open ? 'Hide subject list' : 'Show subject list'} onClick={() => setOpen(!open)}>
            <ChevronDown/>
          </button>}
        </div>)}
      <div id={list} className="subject-links" inert={!open}>
        <div>
          {data.subjects.map(subject =>
            <NavLink className="shortcut" onClick={close} key={subject.id} to={'/subjects/' + subject.id}
              title={subject.name} aria-label={subject.name}>
              <i className="dot" style={{background: subject.color}} />
              <span className="truncate">{subject.name}</span>
            </NavLink>)}
          {!data.subjects.length && <p className="p-3 text-sm">No active subjects</p>}
        </div>
      </div>
    </nav>
    <footer>
      <NavLink onClick={close} to="/settings" aria-label="Settings" title="Settings"><Settings /><span>Settings</span></NavLink>
      <NavLink className="profile" onClick={close} to="/settings" aria-label="Edit profile">
        <b>{data.name.split(/\s+/).slice(0, 2).map(n => n[0]).join('').toUpperCase()}</b>
        <span className="truncate">{data.name}<small className="block">Student</small></span>
      </NavLink>
    </footer>
  </>
}

export function Sidebar({ data, mobile, close, collapse, collapsed }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const drawer = ref.current!
    if (mobile) drawer.showModal()
    else drawer.close()
  }, [mobile])

  return <>
    <aside className="sidebar">
      <button className="rail-toggle" aria-expanded={!collapsed}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={collapse}>
        <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true"
          fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="3.5" width="20" height="17" rx="4"/>
          <rect className="panel-bar" x="5" y="6.5" width="5" height="11" rx="1.5" fill="currentColor" stroke="none"/>
          <path className="panel-arrow" d="m16 9-3 3 3 3"/>
        </svg>
      </button>
      <Navigation data={data} close={close}/>
    </aside>
    <dialog ref={ref} aria-label="Navigation" className="drawer" onCancel={close}
      onClick={e => { if (e.target === ref.current) close() }}>
      {mobile && <div className="sidebar"><Navigation drawer data={data} close={close}/></div>}
    </dialog>
  </>
}
