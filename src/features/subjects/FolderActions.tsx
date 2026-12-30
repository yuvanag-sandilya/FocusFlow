import { useState } from 'react'
import { Archive, ArrowLeft, ArrowRight, Pencil, Pin, PinOff, Trash2 } from 'lucide-react'
import type { Subject } from '../../data/workspace'
import type { Controller } from '../../app/useWorkspace'
import { Dialog } from '../../ui/Dialog'
import { inSession, removeSubject, reorder, togglePin } from './management'
import { SubjectEditor } from './SubjectEditor'

export function FolderActions({app,subject,close}: {app:Controller; subject:Subject; close:()=>void}) {
  const {data,update} = app
  const {subjects} = data
  const {id,name,pinned} = subject
  const position = subjects.indexOf(subject)
  const [action,setAction] = useState<'menu'|'edit'|'archive'|'delete'>('menu')
  const [destination,setDestination] = useState('')
  const tasks = data.tasks.filter(t => t.subjectId === id).length
  const blocks = data.blocks.filter(b => b.subjectId === id).length
  const hasItems = tasks + blocks > 0
  const busy = inSession(data,subject)
  function move(offset:number) {
    update({subjects:reorder(subjects,id,subjects[position+offset].id)})
    close()
  }

  if (action === 'edit') return <SubjectEditor app={app} subject={subject} close={close}/>
  if (action === 'menu') return <Dialog title={name} close={close}>
    <div className="folder-actions">
      <button onClick={()=>setAction('edit')}><Pencil/>Edit name, colour & icon</button>
      <button onClick={()=>{update({subjects:togglePin(subjects,id)}); close()}}>
        {pinned ? <><PinOff/>Unpin</> : <><Pin/>Pin to top</>}
      </button>
      <button disabled={position===0} onClick={()=>move(-1)}><ArrowLeft/>Move earlier</button>
      <button disabled={position===subjects.length-1} onClick={()=>move(1)}><ArrowRight/>Move later</button>
      <button disabled={busy} onClick={()=>setAction('archive')}><Archive/>Archive subject</button>
      <button disabled={busy} className="danger" onClick={()=>setAction('delete')}><Trash2/>Delete subject</button>
      {busy && <p className="mt-3">Finish the current session before archiving or deleting this subject.</p>}
    </div>
  </Dialog>

  const deleting = action === 'delete'
  return <Dialog title={deleting ? 'Delete subject?' : 'Archive subject?'} close={close}>
    <form onSubmit={e=>{
      e.preventDefault()
      update(removeSubject(data,id,action,destination === 'discard' ? undefined : destination))
      close()
    }}>
      <p><b>{name}</b> contains {tasks} {tasks===1?'task':'tasks'} and {blocks} planner {blocks===1?'block':'blocks'}. Focus history will stay intact.</p>
      {deleting && hasItems && <label>Tasks and planner blocks
        <select value={destination} required onChange={e=>setDestination(e.target.value)}>
          <option value="">Choose what to do…</option>
          {subjects.filter(s=>s.id!==id).map(s=><option key={s.id} value={s.id}>Move to {s.name}</option>)}
          <option value="discard">Permanently delete them</option>
        </select>
      </label>}
      {deleting ? <p>Deletion is permanent. To keep the entire folder for later, <button type="button" className="text-link"
        onClick={()=>{setDestination('');setAction('archive')}}>archive it instead</button>.</p>
        : <p>This hides the folder, its tasks and scheduled blocks until you restore it from Archived.</p>}
      <div className="flex gap-3 justify-end">
        <button type="button" className="soft" onClick={close}>Cancel</button>
        <button className={deleting?'primary destructive':'primary'}>{deleting?'Delete subject':'Archive subject'}</button>
      </div>
    </form>
  </Dialog>
}
