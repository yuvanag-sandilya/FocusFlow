import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Ellipsis, FolderPlus, Pencil, Pin, RotateCcw, Search } from 'lucide-react'
import { motion } from 'motion/react'
import type { Subject } from '../../data/workspace'
import type { Controller } from '../../app/useWorkspace'
import { TaskList } from '../tasks/TaskList'
import { FolderActions } from './FolderActions'
import { SubjectEditor, SubjectIcon } from './SubjectEditor'
import { reorder, restoreSubject } from './management'
import './subjects.css'

export function Subjects({app,creating,close,create}: {
  app:Controller; creating:boolean; close:()=>void; create:()=>void
}) {
  const {data,update} = app
  const [archived,setArchived] = useState(false)
  const [query,setQuery] = useState('')
  const [selected,setSelected] = useState<Subject>()
  const [error,setError] = useState('')
  const [dragging,drag] = useState('')
  const all = archived ? data.archivedSubjects.map(f=>f.subject) : data.subjects
  const visible = all.filter(s=>s.name.toLowerCase().includes(query.toLowerCase().trim()))

  function restore(subject:Subject) {
    try {
      update(restoreSubject(data,subject.id))
      setArchived(false)
      setQuery('')
      setError('')
    } catch (err) { setError((err as Error).message) }
  }

  return <section className="library">
    <div className="library-tools">
      <div className="tabs">
        {['Active','Archived'].map((label,i)=>
          <button key={label} aria-pressed={archived===!!i} onClick={()=>{setArchived(!!i);setQuery('');setError('')}}>
            {label} <span>{i ? data.archivedSubjects.length : data.subjects.length}</span>
          </button>)}
      </div>
      <label><Search size={17}/><input type="search" placeholder="Search subjects" aria-label="Search subjects"
        value={query} onChange={e=>setQuery(e.target.value)}/></label>
    </div>
    {error && <p role="alert" className="mb-4">{error}</p>}
    {!visible.length && <p className="mb-5">{query ? 'No subjects match your search.' : archived
      ? 'Archived folders will appear here.' : 'Create a subject or restore an archived folder to get started.'}</p>}
    <div className="folders">
      {visible.map(subject=>{
        const {id,name,color} = subject
        const tasks = archived ? data.archivedSubjects.find(f=>f.subject.id===id)!.tasks : data.tasks.filter(t=>t.subjectId===id)
        const done = tasks.filter(t=>t.done).length
        const remaining = tasks.length-done
        const percent = tasks.length ? Math.round(100*done/tasks.length) : 0
        const contents = <>
          <div className="folder-symbol"><SubjectIcon subject={subject}/></div>
          <h2>{name}</h2>
          <div className="folder-meta">
            {tasks.length ? <>{remaining ? remaining+' pending' : 'All done'} <span>{done}/{tasks.length} done</span></> : 'No tasks yet'}
          </div>
          <div className="folder-meter"><div style={{width:percent+'%'}}/></div>
        </>
        return <motion.article key={id} layout="position" className="folder" style={{'--folder':color} as CSSProperties}
          onDragOver={e=>{if(dragging) e.preventDefault()}}
          onDrop={e=>{e.preventDefault(); if(dragging) update({subjects:reorder(data.subjects,dragging,id)});drag('')}}>
          {archived ? <div className="folder-front">{contents}</div> :
            <Link to={'/subjects/'+id} aria-label={'Open '+name} className="folder-front" draggable
              onDragStart={e=>{e.dataTransfer.setData('text/plain',name); drag(id)}} onDragEnd={()=>drag('')}>
              {contents}
            </Link>}
          <div className="folder-buttons">
            {subject.pinned && <Pin size={16} fill="currentColor" aria-label="Pinned"/>}
            {archived ? <button className="restore" onClick={()=>restore(subject)}><RotateCcw size={15}/>Restore</button>
              : <button aria-label={'Manage '+name} title="Manage subject" onClick={()=>setSelected(subject)}><Ellipsis size={21}/></button>}
          </div>
        </motion.article>
      })}
      {!archived && !query && <button className="new-folder" onClick={create}><FolderPlus/>New folder</button>}
    </div>
    {creating && <SubjectEditor app={app} close={close} saved={()=>{setArchived(false);setQuery('');setError('')}}/>}
    {selected && <FolderActions app={app} subject={selected} close={()=>setSelected(undefined)}/>}
  </section>
}

export function SubjectDetail({app,subject,add}:{app:Controller;subject:Subject;add:()=>void}) {
  const [editing,setEditing] = useState(false)
  const tasks = app.data.tasks.filter(t=>t.subjectId===subject.id)
  const done = tasks.filter(t=>t.done).length
  const focused = app.data.history.reduce((sum,entry)=>entry.subjectId===subject.id ? sum+entry.focused : sum,0)
  return <>
    <div className="subject-detail">
      <Link to="/subjects" className="text-link"><ArrowLeft size={16}/>All subjects</Link>
      <span>{done} of {tasks.length} tasks done · {Math.floor(focused/60000)} min focused</span>
      <button className="text-link" onClick={()=>setEditing(true)}><Pencil size={15}/>Edit subject</button>
    </div>
    <TaskList app={app} add={add} subjectId={subject.id}/>
    {editing && <SubjectEditor app={app} subject={subject} close={()=>setEditing(false)}/>}
  </>
}
