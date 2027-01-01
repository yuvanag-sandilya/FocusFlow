import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exampleWorkspace } from '../src/data/workspace.ts'
import { removeSubject, restoreSubject, reorder, togglePin } from '../src/features/subjects/management.ts'

function fixture() {
  const data = exampleWorkspace()
  data.blocks.push({id:'plan',subjectId:'cs',taskId:'1',title:'Revision',kind:'Study',date:'2026-12-30',startSeconds:540 * 60,seconds:50 * 60})
  data.history.push({subject:'Computer Science',subjectId:'cs',taskId:'1',start:0,goal:3000,end:3000,focused:3000,away:0,interruptions:[]})
  return data
}

test('archive and restore keep tasks, links, plans and session history',()=>{
  const data = fixture()
  const archived = {...data,...removeSubject(data,'cs','archive')}
  assert.equal(archived.blocks.length,0)
  assert.ok(!archived.tasks.some(t=>t.subjectId==='cs'))
  const restored = {...archived,...restoreSubject(archived,'cs')}
  assert.deepEqual(restored.blocks,data.blocks)
  assert.deepEqual(restored.tasks.filter(t=>t.subjectId==='cs'),data.tasks.filter(t=>t.subjectId==='cs'))
  assert.deepEqual(restored.history,data.history)
  assert.equal(restored.archivedSubjects.length,0)
})

test('a schedule conflict leaves the archive recoverable',()=>{
  const data = fixture()
  const archived = {...data,...removeSubject(data,'cs','archive')}
  archived.blocks.push({...data.blocks[0],id:'other',subjectId:'math',taskId:'2'})
  assert.throws(()=>restoreSubject(archived,'cs'),/overlap/)
  assert.equal(archived.archivedSubjects.length,1)
})

test('deletion with transfer updates tasks and study blocks without rewriting history',()=>{
  const data = fixture()
  const result = {...data,...removeSubject(data,'cs','delete','math')}
  assert.equal(result.blocks[0].subjectId,'math')
  assert.equal(result.tasks.find(t=>t.id===result.blocks[0].taskId)?.subjectId,'math')
  assert.equal(result.history[0].subjectId,'cs')
  assert.throws(()=>removeSubject(data,'cs','delete','cs'))
})

test('the subject of a live session cannot be removed',()=>{
  const data = fixture()
  data.session = {subject:'Computer Science', subjectId:'cs',start:0,goal:60000,interruptions:[]}
  assert.throws(()=>removeSubject(data,'cs','archive'))
  assert.throws(()=>removeSubject(data,'cs','delete'))
})

test('pinning and reordering preserve the other folder IDs',()=>{
  const data = fixture()
  const pinned = togglePin(data.subjects,'design')
  assert.equal(pinned[0].id,'design')
  const moved = reorder(pinned,'physics','cs')
  assert.deepEqual(moved.map(s=>s.id),['design','physics','cs','math'])
  assert.equal(moved[0].pinned,true)
})
