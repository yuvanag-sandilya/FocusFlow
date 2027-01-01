import { hms } from '../ui/time'
import { Subjects, SubjectDetail } from '../features/subjects/Subjects'
import { SubjectEditor } from '../features/subjects/SubjectEditor'
import { Planner } from '../features/planner/Planner'
import { lazy, Suspense, useEffect, useState } from 'react'
import { matchPath, Navigate, Route, Routes, useLocation } from 'react-router'
import { Menu, Moon, MoonStar, Plus, Sun } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Sidebar } from './Sidebar'
import { Editor, Summary, type Modal } from './Dialogs'
import { useWorkspace } from './useWorkspace'
import { FocusPanel } from '../features/focus/FocusPanel'
import { TaskList } from '../features/tasks/TaskList'
import { Agenda, Progress } from '../features/dashboard/Overview'
import { dayKey } from '../features/planner/schedule'

const Analytics = lazy(() => import('../features/analytics/AnalyticsPage'))

const titles: Record<string, string> = {
  '/analytics': 'Analytics',
  '/subjects': 'My subjects', '/tasks': 'My tasks', '/planner': 'Planner', '/settings': 'Settings', '/focus': 'Focus timer',
}

export function App() {
  const app = useWorkspace()
  const { data, update } = app
  const [mobile, setMobile] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [creating, setCreating] = useState(false)
  const [modal, setModal] = useState<Modal | null>(null)
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    setMobile(false)
    setCreating(false)
  }, [pathname])
  const id = matchPath('/subjects/:id', pathname)?.params.id
  const subject = data.subjects.find(s => s.id === id)
  const date = new Date(app.now)
  const hour = date.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const dark = data.theme === 'dark'
  const library = pathname === '/subjects'
  const newSubject = () => setCreating(true)
  const add = data.subjects.length ? () => setModal('task') : newSubject
  const addLabel = library || !data.subjects.length ? 'Add subject' : 'Add task'
  const toggleTheme = () => update({ theme: dark ? 'light' : 'dark' })

  return <div className={collapsed ? 'shell compact' : 'shell'}>
    <Sidebar data={data} mobile={mobile} close={() => setMobile(false)} collapse={() => setCollapsed(!collapsed)}
      collapsed={collapsed} />
    <main>
      <header>
        <button aria-label="Open menu" className="icon menu" onClick={() => setMobile(true)}><Menu /></button>
        <div className="min-w-0">
          <h1>{pathname === '/' ? <>
            {greeting}, {data.name.split(' ')[0]}
            {dark ? <MoonStar className="sun" size={28} style={{color:'var(--accent)'}} /> :
              <Sun className="sun" size={29} fill="#ffca4b" strokeWidth={2.3} />}
          </> : subject?.name ?? titles[pathname]}</h1>
          <p>{pathname === '/analytics' ? 'Explore your focus, distractions and study progress.'
            : library ? data.subjects.length + ' active · ' + data.archivedSubjects.length + ' archived' : date.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'})}</p>
        </div>
        <button className="icon theme ml-auto" onClick={toggleTheme}
          aria-label={dark ? 'Use light theme' : 'Use dark theme'}>{dark ? <Sun /> : <Moon />}</button>
        <button className="primary add" aria-label={addLabel} onClick={library ? newSubject : add}><Plus size={19} /><span>{addLabel}</span></button>
      </header>
      {app.storageError && <p role="alert">Storage unavailable. Changes will only last in this tab.</p>}
      <motion.div key={pathname} initial={{opacity: 0, y: 5}} animate={{opacity: 1, y: 0}} transition={{duration: .2}}>
        <Routes>
          <Route path="/" element={<>
            <FocusPanel app={app} />
            <div className="overview">
              <TaskList preview app={app} add={add} />
              <div className="side-stack">
                <Progress app={app} edit={() => setModal('goal')} />
                <Agenda app={app} />
              </div>
            </div>
          </>} />
          <Route path="/focus" element={<FocusPanel app={app} expanded />} />
          <Route path="/tasks" element={<TaskList app={app} add={add} />} />
          <Route path="/subjects" element={<Subjects app={app} creating={creating} close={()=>setCreating(false)} create={newSubject}/>} />
          <Route path="/subjects/:id" element={subject
            ? <SubjectDetail app={app} subject={subject} add={add} /> : <Navigate replace to="/subjects" />} />
          <Route path="/planner" element={<Planner app={app} />} />
          <Route path="/analytics" element={<Suspense fallback={<p role="status">Loading analytics…</p>}>
            <Analytics data={data} today={dayKey(date)} openSession={app.setSummary}/>
          </Suspense>} />
          <Route path="/settings" element={<section className="card max-w-lg">
            <form onSubmit={e => {
              e.preventDefault()
              update({name: String(new FormData(e.currentTarget).get('name')).trim()})
            }}>
              <label>Display name<input name="name" defaultValue={data.name} required pattern=".*\S.*" maxLength={36}/></label>
              <button className="primary">Save name</button>
              <button type="button" className="soft" onClick={toggleTheme}>Use {dark ? 'light' : 'dark'} theme</button>
              <button type="button" className="soft" onClick={() => setModal('goal')}>Daily goal · {hms(data.dailySeconds)}</button>
            </form>
          </section>} />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      </motion.div>
    </main>
    {creating && !library && <SubjectEditor app={app} close={()=>setCreating(false)}/>}
    {modal && <Editor app={app} modal={modal} close={() => setModal(null)} subjectId={subject?.id}/>}
    <Summary app={app} />
    <AnimatePresence>
      {app.undo && <motion.div className="toast" role="status" key={app.undo.id} initial={{opacity:0,y:10}}
        animate={{opacity:1,y:0}} exit={{opacity:0,y:10}}>Task completed
        <button onClick={() => app.complete(app.undo!,false)}>Undo</button>
      </motion.div>}
    </AnimatePresence>
  </div>
}
