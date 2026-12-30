import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { NavLink } from 'react-router'
import { CalendarRange, ListTodo, PanelsTopLeft, PanelLeft, Plus, Settings, Timer, X } from 'lucide-react'
import type { Workspace } from '../data/workspace'

const pages = [
  { label: 'Dashboard', path: '/', icon: PanelsTopLeft },
  { label: 'Focus timer', path: '/focus', icon: Timer },
  { label: 'My tasks', path: '/tasks', icon: ListTodo },
  { label: 'Planner', path: '/planner', icon: CalendarRange },
]

interface Props {
  data: Workspace
  mobile: boolean
  close: () => void
  collapse: () => void
  addSubject: () => void
}

export function Sidebar({ data, mobile, close, collapse, addSubject }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const drawer = ref.current!
    if (mobile) drawer.showModal()
    else drawer.close()
  }, [mobile])

  const contents = <>
    <div className="brand flex items-center">
      <img width="37" height="37" src="/flow.svg" alt="" />
      <span>Focus Flow</span>
      <button className="icon ml-auto" aria-label={mobile ? 'Close menu' : 'Toggle sidebar'}
        onClick={mobile ? close : collapse}>{mobile ? <X /> : <PanelLeft />}</button>
    </div>
    <nav aria-label="Workspace">
      <h3>Workspace</h3>
      {pages.map(({ path, label, icon: Icon }) =>
        <NavLink to={path} key={path} title={label} aria-label={label} onClick={close}>
          {({isActive}) => <>
            {isActive && <motion.i className="nav-highlight" layoutId={mobile ? 'drawer-page' : 'page'} transition={{type:'spring',stiffness:380,damping:34}}/>}
            <Icon /><span>{label}</span>
            {path === '/focus' && data.session && <i className="dot ml-auto bg-violet-500" />}
          </>}
        </NavLink>)}
      <h3>My subjects
        <button onClick={() => { close(); addSubject() }} className="icon ml-auto" aria-label="Add subject"><Plus /></button>
      </h3>
      {data.subjects.map(subject =>
        <NavLink className="shortcut" onClick={close} key={subject.id} to={'/subjects/' + subject.id}
          title={subject.name} aria-label={subject.name}>
          <i className="dot" style={{background: subject.color}} />
          <span className="truncate">{subject.name}</span>
        </NavLink>)}
    </nav>
    <div className="mt-auto pt-8">
      <NavLink onClick={close} to="/settings" aria-label="Settings" title="Settings"><Settings /><span>Settings</span></NavLink>
      <NavLink className="profile" onClick={close} to="/settings" aria-label="Edit profile">
        <b>{data.name.split(/\s+/).slice(0, 2).map(n => n[0]).join('').toUpperCase()}</b>
        <span className="truncate">{data.name}<small className="block">Student</small></span>
      </NavLink>
    </div>
  </>
  return <>
    <aside className="sidebar">{contents}</aside>
    <dialog ref={ref} aria-label="Navigation" className="drawer" onCancel={close}
      onClick={e => { if (e.target === ref.current) close() }}>
      {mobile && <div className="sidebar">{contents}</div>}
    </dialog>
  </>
}
