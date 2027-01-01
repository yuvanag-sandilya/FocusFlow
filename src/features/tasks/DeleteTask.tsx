import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Trash2 } from 'lucide-react'
import type { Controller } from '../../app/useWorkspace'
import type { Task } from '../../data/workspace'
import { Dialog } from '../../ui/Dialog'

interface Props {
  app: Controller
  task: Task
  afterDelete?: () => void
  showLabel?: boolean
}

export function DeleteTask({ app, task, afterDelete, showLabel }: Props) {
  const [open, setOpen] = useState(false)
  const [removeBlocks, setRemoveBlocks] = useState(false)
  const close = () => { setOpen(false); setRemoveBlocks(false) }
  const count = open ? app.data.blocks.filter(b => b.taskId === task.id).length : 0
  const running = app.data.session?.taskId === task.id

  return <>
    <button type="button" className={showLabel ? 'delete-task labelled' : 'delete-task'}
      title="Delete task" aria-label={'Delete task ' + task.title} aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <Trash2 size={16} />{showLabel && 'Delete task'}
    </button>
    {open && createPortal(
      <Dialog title="Delete task?" close={close}>
        <div className="delete-confirmation">
          <strong>{task.title}</strong>
          <p>This permanently deletes the task. Your focus history will stay intact.</p>
          {running && <p>Your current session will continue with the same timer.</p>}
          {count > 0 && <label>
            <input type="checkbox" checked={removeBlocks} onChange={e => setRemoveBlocks(e.target.checked)}/>
            <span>Also remove {count === 1 ? 'the linked planner block' : 'all ' + count + ' linked planner blocks'}
              <small>{count === 1 ? 'Otherwise the block keeps its title and time.' : 'Otherwise the blocks keep their titles and times.'}</small>
            </span>
          </label>}
          <div className="flex flex-wrap gap-3 justify-end">
            <button className="soft" type="button" onClick={close}>Cancel</button>
            <button className="primary destructive" type="button" onClick={() => {
              close()
              app.deleteTask(task.id,removeBlocks)
              afterDelete?.()
            }}>Delete task</button>
          </div>
        </div>
      </Dialog>, document.body)}
  </>
}
