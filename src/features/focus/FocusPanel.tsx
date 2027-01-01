import { DeleteTask } from '../tasks/DeleteTask'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { BellOff, BookOpen, Check, ChevronDown, Expand, Image, Minimize2, Pause, Pencil, Play, SlidersHorizontal, Square, Timer } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import type { Controller } from '../../app/useWorkspace'
import { Dialog } from '../../ui/Dialog'
import { Dial } from './Dial'
import { TimePicker } from '../../ui/TimePicker'
import { hms } from '../../ui/time'
import { clock } from './session'

const environments = {
  twilight: ['Kyoto dusk', '/twilight.jpg'],
  studio: ['Morning studio', '/studio.jpg'],
  lake: ['Alpine lake', '/alpine-lake.jpg'],
}
const presets = [25,50,90,120]

function Setup({app, custom, compact}: {app: Controller; custom: () => void; compact: boolean}) {
  const { selection, setSelection, data } = app
  const {subjectId, seconds, task} = selection
  const subject = data.subjects.find(s => s.id === subjectId)!
  const tasks = data.tasks.filter(t => !t.done && t.subjectId === subjectId)
  return <div className="setup">
    <label className="subject-picker">
      <BookOpen size={20} style={{color: subject.color}}/>
      <span className="truncate">{subject.name}</span><ChevronDown size={16} className="ml-auto"/>
      <select aria-label="Focus subject" value={subjectId}
        onChange={e => setSelection({ subjectId: e.target.value, seconds, task: undefined })}>
        {data.subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </label>
    {(!compact || task) && <div className="task-choice"><select aria-label="Focus task" className="task-picker" value={task?.id ?? ''}
      onChange={e => {
        const task = tasks.find(t => t.id === e.target.value)
        setSelection({subjectId, task, seconds: task ? task.seconds : seconds})
      }}>
      <option value="">No specific task</option>
      {tasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
    </select>
      {task && <DeleteTask app={app} task={task}/>}
    </div>}
    <div className="presets">
      {presets.map(n => <button key={n} aria-pressed={seconds === n*60}
        onClick={() => setSelection({...selection, seconds: n*60})}>{n >= 60 ? (n === 90 ? '1h 30' : '2h') : n + 'm'}</button>)}
    </div>
    <button className="custom" onClick={custom}><Pencil size={14}/>Custom duration <b>{hms(seconds)}</b></button>
  </div>
}

function Stats({app}: {app: Controller}) {
  const {elapsed, data: {session}} = app
  if (!elapsed || !session) return null
  return <section className={'card stats' + (elapsed.paused ? ' interrupted' : '')}>
    <div className="card-heading">
      <h2><BellOff/>Distractions</h2>
      {elapsed.paused && <strong className="ml-auto">Live</strong>}
    </div>
    <div className="counts">
      <p>Count<b>{session.interruptions.length}</b></p>
      <p>Total time<b>{clock(elapsed.away)}</b></p>
    </div>
    <div className="current">Current distraction <b>{clock(elapsed.current)}</b></div>
  </section>
}

export function FocusPanel({ app, expanded = false }: { app: Controller; expanded?: boolean }) {
  const { data: { session, environment }, elapsed, selection } = app
  const navigate = useNavigate()
  const [modal, setModal] = useState<'custom' | 'end' | 'scene' | null>(null)
  const [zen, setZen] = useState(false)
  const [name, url] = environments[environment]
  useEffect(() => {
    if (!zen) return
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setZen(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown',escape)
  }, [zen])
  useEffect(() => {
    if (!session && modal === 'end') setModal(null)
  }, [session,modal])

  if (!app.data.subjects.length) return <div className="card">
    <h2>Choose a subject to start focusing</h2>
    <button className="primary mt-4" onClick={()=>navigate('/subjects')}>Create or restore a subject</button>
  </div>

  const controls = <div className="session-actions">
    {session ? <>
      <button className="primary" onClick={app.toggle}>
        {elapsed?.paused ? <><Play/>Resume focus</> : <><Pause/>I’m distracted</>}
      </button>
      <button className="soft" onClick={() => setModal('end')}><Square/>End session</button>
    </> : <button className="primary" onClick={() => { app.start(); if (!expanded) navigate('/focus') }}>
      <Play/>Start focus
    </button>}
  </div>
  const setup = <Setup app={app} custom={() => setModal('custom')} compact={!expanded}/>
  const showSide = expanded || session
  return <div className={'focus-layout' + (expanded ? ' full' : '') + (showSide ? ' split' : '') + (zen ? ' zen' : '')}>
    <section aria-label="Focus timer" className="scene">
      <AnimatePresence initial={false}>
        <motion.img key={url} alt="" src={url} className="wallpaper" initial={{opacity:0}}
          animate={{opacity:1}} exit={{opacity:0}} transition={{duration:.45}}/>
      </AnimatePresence>
      <div className="scenery">
        <button onClick={() => setModal('scene')} aria-label="Choose wallpaper"><Image size={17}/>{name}</button>
        <button onClick={() => expanded ? setZen(!zen) : navigate('/focus')}
          aria-label={zen ? 'Exit immersive mode' : 'Expand focus timer'}>
          {zen ? <Minimize2 size={18}/> : <Expand size={18}/>}
        </button>
      </div>
      <div className="centerpiece">
        <Dial goal={session?.goal ?? selection.seconds * 1000} focused={elapsed?.focused ?? 0}
          status={!elapsed ? 'Focus time' : elapsed.paused ? 'Paused' : 'Focusing'} />
        {showSide && controls}
      </div>
      {!showSide && <div className="quick">{setup}{controls}</div>}
    </section>
    {showSide && <div className="session-column">
      {session && elapsed ? <>
        <section className="card context">
          <h2><BookOpen size={20}/>{session.subject}</h2>
          {session.task && <p>{session.task}</p>}
          <div><Timer size={17}/>Session time <b className="ml-auto">{clock(elapsed.total)}</b></div>
        </section>
        <Stats app={app}/>
      </> : <section className="card"><div className="card-heading mb-5"><h2><SlidersHorizontal/>Session setup</h2></div>{setup}</section>}
    </div>}
    {modal === 'scene' && <Dialog title="Focus environment" close={() => setModal(null)}>
      {(Object.keys(environments) as Array<keyof typeof environments>).map(key =>
        <button key={key} className="environment" aria-pressed={environment === key}
          onClick={() => {app.update({environment: key}); setModal(null)}}>
          <img alt="" src={environments[key][1]}/>{environments[key][0]}
          {environment === key && <Check className="ml-auto" size={18}/>}
        </button>)}
    </Dialog>}
    {modal === 'custom' && <TimePicker title="Custom focus time" kind="focus" seconds={selection.seconds} close={() => setModal(null)}
      save={seconds => {app.setSelection({...selection, seconds}); app.update({duration:seconds}); setModal(null)}}/>}
    {modal === 'end' && session && <Dialog close={() => setModal(null)} title="End session early?">
      <p>Your focused time and interruptions will be saved.</p>
      <div className="mt-6 flex gap-3 justify-end">
        <button className="soft" onClick={() => setModal(null)}>Cancel</button>
        <button className="primary" onClick={() => { setModal(null); app.end(Date.now()) }}>End session</button>
      </div>
    </Dialog>}
  </div>
}
