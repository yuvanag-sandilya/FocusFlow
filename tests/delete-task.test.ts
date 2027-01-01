import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exampleWorkspace } from '../src/data/workspace.ts'
import { removeTask } from '../src/features/tasks/lifecycle.ts'
import { measure } from '../src/features/focus/session.ts'

function fixture() {
  const data = exampleWorkspace()
  const first = data.tasks[0]
  const block = {id:'a', date:'2027-01-01', startSeconds:3600, seconds:600,
    taskId:first.id, subjectId:first.subjectId, title:first.title, kind:'Study' as const}
  data.blocks = [block, {...block,id:'b',date:'2027-01-02'}, {...block,id:'c',taskId:'2',startSeconds:7200}]
  data.session = {subject:'Computer Science',subjectId:'cs',task:first.title,taskId:first.id,
    goal:600000,start:100,interruptions:[{start:5100}]}
  data.history = [{...data.session,interruptions:[],end:1100,focused:1000,away:0}]
  return data
}

test('removing an active task keeps the session clock, its interruptions and recorded history',()=>{
  const data = fixture()
  const result = removeTask(data,'1')
  assert.equal(result.tasks.some(t => t.id==='1'),false)
  assert.equal(result.session,data.session)
  assert.equal(measure(result.session!, 8100).focused,5000)
  assert.equal(measure(result.session!, 8100).current,3000)
  assert.equal(result.history,data.history)
})

test('linked blocks stay scheduled by default with no dangling task references',()=>{
  const data = fixture()
  const result = removeTask(data,'1')
  assert.deepEqual(result.blocks.map(b=>b.taskId),[undefined,undefined,'2'])
  assert.equal(result.blocks[0].title,data.tasks[0].title)
  assert.equal(data.blocks[0].taskId,'1')
  assert.equal(removeTask(result,'1'),result)
})

test('explicit removal deletes only the selected task and its linked blocks',()=>{
  const data = fixture()
  const result = removeTask(data,'1',true)
  assert.deepEqual(result.blocks,[data.blocks[2]])
  assert.deepEqual(result.tasks,data.tasks.slice(1))
})

test('completed and archived tasks can be removed independently by ID',()=>{
  const data = fixture()
  const archived = {...data.tasks[4],id:'old',completedOn:'2025-01-01'}
  data.tasks.push(archived)
  const recentDeleted = removeTask(data,'5')
  assert.ok(recentDeleted.tasks.includes(archived))
  const result = removeTask(recentDeleted,'old')
  assert.deepEqual(result.tasks,data.tasks.filter(t=>t.id!=='old' && t.id!=='5'))
})
