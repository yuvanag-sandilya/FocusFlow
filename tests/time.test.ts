import { test } from 'node:test'
import assert from 'node:assert/strict'
import { restoreWorkspace, exampleWorkspace } from '../src/data/workspace.ts'
import { clockParts, clockSeconds, hms, duration, DAY } from '../src/ui/time.ts'
import { upcoming, validate, timeOf, type Block } from '../src/features/planner/schedule.ts'

const block:Block = {
  id:'study', date:'2026-12-30', subjectId:'cs', title:'Study', kind:'Study',
  startSeconds: 0, seconds: 30,
}

test('duration and time-of-day formatting retain second precision', () => {
  assert.equal(hms(0),'00:00:00')
  assert.equal(hms(1530),'00:25:30')
  assert.equal(hms(DAY),'24:00:00')
  assert.equal(duration(3601),'1h 1s')
  assert.equal(timeOf(15),'12:00:15 AM')
})

test('planner uses a 12-hour clock for the whole day and the midnight end boundary', () => {
  assert.equal(timeOf(0),'12:00 AM')
  assert.equal(timeOf(9*3600),'9:00 AM')
  assert.equal(timeOf(12*3600),'12:00 PM')
  assert.equal(timeOf(13*3600 + 5*60),'1:05 PM')
  assert.equal(timeOf(DAY-1),'11:59:59 PM')
  assert.equal(timeOf(DAY),'12:00 AM')
  for (let hour = 0; hour < 24; hour++) {
    const start = hour * 3600 + 17 * 60 + 8
    assert.equal(clockSeconds(clockParts(start)),start)
  }
  assert.equal(clockSeconds({...clockParts(0), period:'PM'}),12*3600)
  assert.equal(clockSeconds({...clockParts(12*3600), period:'AM'}),0)
})

test('planner compares adjacent blocks to the second and respects midnight', () => {
  assert.ok(validate([{...block,id:'second',startSeconds:29}],[block]))
  assert.equal(validate([{...block,id:'second',startSeconds:30}],[block]),'')
  assert.equal(validate([{...block,startSeconds:DAY-1,seconds:1}],[]),'')
  assert.ok(validate([{...block,startSeconds:DAY-1,seconds:2}],[]))
  assert.ok(validate([{...block,seconds:0}],[]))
  assert.equal(upcoming([block],new Date(block.date+'T00:00:29')).length,1)
  assert.equal(upcoming([block],new Date(block.date+'T00:00:30')).length,0)
})

test('old estimates, archived items and daily goals convert exactly once', () => {
  const {dailySeconds, ...rest} = exampleWorkspace()
  const tasks = [{id:'t',subjectId:'cs',title:'Task',minutes:25,done:false}]
  const blocks = [{id:'b',subjectId:'cs',date:block.date,start:540,minutes:40,kind:'Study' as const,title:'Plan'}]
  const saved = restoreWorkspace({
    ...rest, tasks, blocks, dailyMinutes:dailySeconds/60,
    archivedSubjects:[{subject:rest.subjects[0],tasks,blocks}],
    session:{subject:'CS',goal:1500000,start:100,interruptions:[]},
  })
  assert.equal(saved.dailySeconds,14400)
  assert.equal(saved.tasks[0].seconds,1500)
  assert.equal(saved.blocks[0].seconds,2400)
  assert.equal(saved.blocks[0].startSeconds,32400)
  assert.equal(saved.session?.goal,1500000)
  assert.deepEqual(saved.archivedSubjects[0].blocks,saved.blocks)
  assert.deepEqual(saved.archivedSubjects[0].tasks,saved.tasks)
  assert.deepEqual(restoreWorkspace(saved),saved)
})
