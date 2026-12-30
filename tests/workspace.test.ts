import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shift, week, upcoming, validate, localDay, type Block } from '../src/features/planner/schedule.ts'
import { taskGroup } from '../src/features/tasks/lifecycle.ts'
import { measure, toggleDistraction, finish } from '../src/features/focus/session.ts'

const block: Block = {
  id: 'a', date: '2026-12-30', start: 540, minutes: 50,
  title:'Linear algebra', subjectId:'math', kind:'Study',
}

test('weeks and repeats cross month and year boundaries in local time', () => {
  assert.equal(week(block.date)[0],'2026-12-28')
  assert.equal(week(block.date)[6],'2027-01-03')
  assert.equal(shift(block.date,7),'2027-01-06')
})

test('blocks may touch or move but cannot overlap other blocks or cross midnight', () => {
  assert.ok(validate([{...block,id:'b',start:589}],[block]))
  assert.equal(validate([{...block,id:'b',start:590}],[block]),'')
  assert.equal(validate([{...block,start:545}],[block]),'')
  assert.ok(validate([{...block,start:1420}],[]))
})

test('up next includes an ongoing block and excludes one at its end', () => {
  const future = {...block,date:shift(block.date,1),id:'b'}
  const now = localDay(block.date)
  now.setHours(9,49)
  assert.deepEqual(upcoming([future,block],now),[block,future])
  now.setMinutes(50)
  assert.deepEqual(upcoming([block,future],now),[future])
})

test('archive boundary uses calendar days and supports existing sample records', () => {
  const task = {id:'1',subjectId:'math',title:'Quiz',minutes:30,done:true}
  const sample = localDay(block.date).toDateString()
  const today = localDay(shift(block.date,30))
  assert.equal(taskGroup(task,localDay(shift(block.date,29)),sample),'Completed')
  assert.equal(taskGroup(task,today,sample),'Archived')
  assert.equal(taskGroup({...task,done:false},today,sample),'Active')
})

test('a second-level goal preserves task ownership through interruption and late wakeup', () => {
  const session = {start:0, subject:'Math', taskId:'quiz',goal:25000,interruptions:[]}
  const paused = toggleDistraction(session,5000)
  const resumed = toggleDistraction(paused,12000)
  assert.equal(measure(resumed,31999).complete,false)
  assert.equal(measure(resumed,32000).complete,true)
  const saved = finish(resumed,60000)
  assert.equal(saved.end,32000)
  assert.equal(saved.taskId,'quiz')
})
