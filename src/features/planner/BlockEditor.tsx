import { DeleteTask } from '../tasks/DeleteTask'
import { TimeField } from '../../ui/TimePicker'
import { useState } from 'react'
import { Play, Trash2, CalendarMinus } from 'lucide-react'
import { Dialog } from '../../ui/Dialog'
import type { Controller } from '../../app/useWorkspace'
import { RepeatPicker } from './RepeatPicker'
import { blockKinds, changeBlock, nextDate, type Block } from './schedule'

export function BlockEditor({ app, block, close, select, start }: {
  app: Controller; block: Block; close: () => void; select: (date:string,time:number) => void; start: (b:Block) => void
}) {
  const {blocks, subjects, tasks, session} = app.data
  const [draft,setDraft] = useState(block)
  const [error,setError] = useState('')
  const [confirm,setConfirm] = useState(false)
  const [future,setFuture] = useState(false)
  const saved = blocks.some(b => b.id === block.id)
  const editing = saved && !block.unscheduled
  const patch = (change: Partial<Block>) => setDraft({...draft,...change})
  const study = draft.kind === 'Study'
  const linked = study ? tasks.find(t => t.id === draft.taskId) : undefined
  const subjectId = draft.subjectId ?? subjects[0]?.id
  return <Dialog title={editing ? 'Edit block' : 'Schedule block'} close={close}>
    <form className="block-form" onSubmit={e => {
      e.preventDefault()
      const next:Block = {
        ...draft, subjectId:study ? subjectId : undefined, taskId:linked?.id,
        title:linked?.title ?? (draft.title.trim() || draft.kind), unscheduled:undefined,
        repeat:block.repeat && !future ? undefined : draft.repeat,
      }
      if (block.repeat && JSON.stringify(block) === JSON.stringify(draft)) return close()
      const result = changeBlock(blocks,block,next,future)
      if (result.error) return setError(result.error)
      app.update({blocks:result.blocks})
      select(nextDate(next,next.date)!,next.startSeconds)
      close()
    }}>
      {block.repeat && <div className="series-scope">
        <span>Apply changes to</span>
        <div className="tabs" role="group" aria-label="Apply changes to">
          <button type="button" aria-pressed={!future} onClick={()=>setFuture(false)}>This date only</button>
          <button type="button" aria-pressed={future} onClick={()=>setFuture(true)}>This and future dates</button>
        </div>
      </div>}
      <div className="tabs block-kinds" role="group" aria-label="Block type">{blockKinds.map(kind =>
        <button type="button" key={kind} aria-pressed={draft.kind === kind}
          disabled={kind === 'Study' && !subjects.length}
          onClick={() => patch({kind})}>
          {kind === 'Fixed event' ? 'Fixed events' : kind}
        </button>)}</div>
      {study && <label>Subject<select value={subjectId} onChange={e => patch({subjectId:e.target.value,taskId:undefined,title:''})}>
        {subjects.map(s => <option value={s.id} key={s.id}>{s.name}</option>)}
      </select></label>}
      {study && <div className="task-choice"><label>Task<select value={draft.taskId ?? ''} onChange={e => {
        const task = tasks.find(t => t.id === e.target.value)
        patch({taskId:task?.id, title:task?.title ?? '', seconds:task?.seconds ?? draft.seconds})
      }}>
        <option value="">No linked task</option>
        {tasks.filter(t => t.subjectId === subjectId && (!t.done || t.id === draft.taskId))
          .map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
      </select></label>
        {linked && <DeleteTask key={linked.id} app={app} task={linked} afterDelete={close}/>}
      </div>}
      {!linked && <label>Title<input value={draft.title} required={draft.kind !== 'Break'} pattern=".*\S.*" maxLength={100}
        placeholder={draft.kind === 'Fixed event' ? 'e.g. College class' : draft.kind === 'Break' ? 'Break' : undefined}
        onChange={e => patch({title:e.target.value})}/></label>}
      <label>Date<input type="date" required value={draft.date} onChange={e => patch({date:e.target.value})}/></label>
      <div className="grid grid-cols-2 gap-3">
        <TimeField label="Start time" kind="start" seconds={draft.startSeconds} onChange={startSeconds=>patch({startSeconds})}/>
        <TimeField label="Duration" seconds={draft.seconds} onChange={seconds=>patch({seconds})}/>
      </div>
      {(!block.repeat || future) && <RepeatPicker date={draft.date} repeat={draft.repeat} change={repeat=>patch({repeat})}/>}
      {error && <p role="alert">{error}</p>}
      <button className="primary">Save block</button>
      {editing && !confirm && !future && <button className="text-link justify-self-center" type="button"
        onClick={()=>{
          app.update({blocks:changeBlock(blocks,block,{...block,unscheduled:true}).blocks})
          close()
        }}><CalendarMinus size={15}/>Move to Unscheduled</button>}
      {confirm && block.repeat && <p>{future ? 'Delete this and all future occurrences?' : 'Delete only this occurrence?'}</p>}
      {saved && (confirm ? <div className="flex gap-2 justify-between">
        <button type="button" className="soft" onClick={() => setConfirm(false)}>Cancel</button>
        <button type="button" className="primary destructive" onClick={() => {
          app.update({blocks:changeBlock(blocks,block,undefined,future).blocks})
          close()
        }}><Trash2 size={15}/>Confirm delete</button>
      </div> : <div className="flex gap-2 flex-wrap">
        {editing && study && block.kind === 'Study' && <button className="soft grow" type="button"
          disabled={!!session || !!tasks.find(t => t.id === block.taskId)?.done || JSON.stringify(block)!==JSON.stringify(draft)}
          onClick={() => start(block)}><Play size={15}/>Start focus</button>}
        <button type="button" className="soft" onClick={() => setConfirm(true)}><Trash2 size={15}/>Remove block</button>
      </div>)}
    </form>
  </Dialog>
}
