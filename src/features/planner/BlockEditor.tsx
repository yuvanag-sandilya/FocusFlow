import { DeleteTask } from '../tasks/DeleteTask'
import { TimeField } from '../../ui/TimePicker'
import { useState } from 'react'
import { Play, Trash2 } from 'lucide-react'
import { Dialog } from '../../ui/Dialog'
import type { Controller } from '../../app/useWorkspace'
import { shift, validate, type Block } from './schedule'

export function BlockEditor({ app, block, close, select, start }: {
  app: Controller; block: Block; close: () => void; select: (date:string) => void; start: (b:Block) => void
}) {
  const {blocks, subjects, tasks, session} = app.data
  const [draft,setDraft] = useState(block)
  const [error,setError] = useState('')
  const [confirm,setConfirm] = useState(false)
  const editing = blocks.some(b => b.id === block.id)
  const patch = (change: Partial<Block>) => setDraft({...draft,...change})
  const linked = tasks.find(t => t.id === draft.taskId)
  return <Dialog title={editing ? 'Edit block' : 'Schedule block'} close={close}>
    <form className="block-form" onSubmit={e => {
      e.preventDefault()
      const step = Number(new FormData(e.currentTarget).get('repeat'))
      const proposed = Array.from({length: step ? 4 : 1}, (_,i) => ({
        ...draft, title:draft.title.trim(), date:shift(draft.date,i*step), id:i ? crypto.randomUUID() : draft.id
      }))
      const error = validate(proposed,blocks)
      if (error) return setError(error)
      app.update({blocks:[...blocks.filter(b => b.id !== block.id),...proposed]})
      select(draft.date)
      close()
    }}>
      <div className="tabs">{(['Study','Exam','Deadline'] as const).map(kind =>
        <button type="button" key={kind} aria-pressed={draft.kind === kind}
          onClick={() => patch({kind,taskId:undefined})}>{kind}</button>)}</div>
      <label>Subject<select value={draft.subjectId} onChange={e => patch({subjectId:e.target.value,taskId:undefined,title:''})}>
        {subjects.map(s => <option value={s.id} key={s.id}>{s.name}</option>)}
      </select></label>
      {draft.kind === 'Study' && <div className="task-choice"><label>Task<select value={draft.taskId ?? ''} onChange={e => {
        const task = tasks.find(t => t.id === e.target.value)
        patch({taskId:task?.id, title:task?.title ?? '', seconds:task?.seconds ?? draft.seconds})
      }}>
        <option value="">No linked task</option>
        {tasks.filter(t => t.subjectId === draft.subjectId && (!t.done || t.id === draft.taskId))
          .map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
      </select></label>
        {linked && <DeleteTask key={linked.id} app={app} task={linked} afterDelete={close}/>}
      </div>}
      {!linked && <label>Title<input value={draft.title} required pattern=".*\S.*" maxLength={100}
        onChange={e => patch({title:e.target.value})}/></label>}
      <label>Date<input type="date" required value={draft.date} onChange={e => patch({date:e.target.value})}/></label>
      <div className="grid grid-cols-2 gap-3">
        <TimeField label="Start time" kind="start" seconds={draft.startSeconds} onChange={startSeconds=>patch({startSeconds})}/>
        <TimeField label="Duration" seconds={draft.seconds} onChange={seconds=>patch({seconds})}/>
      </div>
      {!editing && <label>Repeat<select name="repeat"><option value="0">Once</option><option value="1">Daily · 4 occurrences</option>
        <option value="7">Weekly · 4 occurrences</option></select></label>}
      {error && <p role="alert">{error}</p>}
      <button className="primary">Save block</button>
      {editing && (confirm ? <div className="flex gap-2 justify-between">
        <button type="button" className="soft" onClick={() => setConfirm(false)}>Cancel</button>
        <button type="button" className="primary destructive" onClick={() => {
          app.update({blocks:blocks.filter(b => b.id!==block.id)})
          close()
        }}><Trash2 size={15}/>Confirm delete</button>
      </div> : <div className="flex gap-2 flex-wrap">
        {block.kind === 'Study' && <button className="soft grow" type="button"
          disabled={!!session || !!tasks.find(t => t.id === block.taskId)?.done || JSON.stringify(block)!==JSON.stringify(draft)}
          onClick={() => start(block)}><Play size={15}/>Start focus</button>}
        <button type="button" className="soft" onClick={() => setConfirm(true)}><Trash2 size={15}/>Remove block</button>
      </div>)}
    </form>
  </Dialog>
}
