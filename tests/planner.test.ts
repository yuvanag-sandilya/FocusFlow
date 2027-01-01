import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exampleWorkspace, restoreWorkspace } from '../src/data/workspace.ts'
import { insertRow, unscheduled } from '../src/features/planner/backlog.ts'
import { changeBlock, nextDate, onDates, upcoming, validate, week, type Block } from '../src/features/planner/schedule.ts'

const monday = '2027-02-01'
const daily:Block = {
  id:'class', date:monday, startSeconds:9*3600, seconds:3000,
  kind:'Fixed event', title:'College', repeat:{days:[1,2,3,4,5,6,0]},
}
const custom:Block = {...daily,id:'custom',repeat:{days:[3,0],until:'2027-02-14'}}
const dates = (blocks:Block[],start:string) => onDates(blocks,week(start)).map(b=>b.date)

test('weekday selection starts on the next match and includes the final day',()=>{
  assert.equal(nextDate(custom,monday),'2027-02-03')
  assert.deepEqual(dates([custom],monday),['2027-02-03','2027-02-07'])
  assert.deepEqual(dates([custom],'2027-02-08'),['2027-02-10','2027-02-14'])
  assert.deepEqual(dates([custom],'2027-02-15'),[])
  assert.ok(validate([{...daily,repeat:{days:[]}}],[]))
  assert.ok(validate([{...daily,repeat:{days:[0],until:monday}}],[]))
})

test('open-ended repeats have no four-occurrence cutoff and fill the dashboard in order',()=>{
  assert.equal(dates([daily],'2032-02-29').length,7)
  assert.deepEqual(upcoming([daily],new Date('2027-02-01T09:50:00')).map(b=>b.date),['2027-02-02','2027-02-03'])
  assert.equal(nextDate({...daily,repeat:{days:[1],skip:[monday,'2027-02-08']}},monday),'2027-02-15')
})

test('overlaps use common dates, exclusions and end dates even for distant future series',()=>{
  const late:Block = {...custom,date:'2030-02-01',repeat:{days:[1]}}
  assert.match(validate([daily],[late]),/2030-02-04/)
  assert.match(validate([late],[daily]),/2030-02-04/)
  assert.equal(validate([custom],[{...daily,repeat:{days:[1,2]}}]),'')
  assert.equal(validate([daily],[{...late,startSeconds:daily.startSeconds+daily.seconds}]),'')
  const once = {...daily,repeat:undefined,date:'2027-02-14'}
  assert.match(validate([custom],[once]),/2027-02-14/)
  assert.equal(validate([custom],[{...once,date:'2027-02-17'}]),'')
  assert.equal(validate([custom],[{...daily,repeat:{days:[0],until:'2027-02-08',skip:['2027-02-07']}}]),'')
})

test('moving or resizing just one occurrence skips its original slot and protects all others',()=>{
  const instance = {...daily,date:'2027-02-03'}
  const changed = changeBlock([daily],instance,{...instance,startSeconds:36000,seconds:900})
  assert.equal(changed.error,'')
  assert.deepEqual(onDates(changed.blocks,week(monday)).map(b=>b.seconds),[3000,3000,900,3000,3000,3000,3000])
  assert.equal(validate([{...custom,date:instance.date,repeat:undefined}],changed.blocks),'')
  const conflict = changeBlock([daily],instance,{...instance,date:'2027-02-04'})
  assert.match(conflict.error,/overlap/)
  assert.deepEqual(conflict.blocks,[daily])
})

test('editing future occurrences preserves earlier ones, and stopping ends the series',()=>{
  const instance = {...daily,date:'2027-02-03'}
  const split = changeBlock([daily],instance,{...instance,repeat:{days:[3,5]}},true)
  assert.equal(split.error,'')
  assert.deepEqual(dates(split.blocks,monday),[monday,'2027-02-02','2027-02-03','2027-02-05'])
  assert.deepEqual(dates(split.blocks,'2027-02-08'),['2027-02-10','2027-02-12'])
  const stopped = changeBlock([daily],instance,undefined,true)
  assert.deepEqual(dates(stopped.blocks,monday),[monday,'2027-02-02'])
  assert.deepEqual(dates(stopped.blocks,'2027-02-08'),[])
  assert.deepEqual(changeBlock([daily],daily,undefined,true).blocks,[])
})

test('returning a block to Unscheduled preserves its details across reloads and frees its slot',()=>{
  for (const source of [daily,{...daily,kind:'Study' as const,subjectId:'cs',taskId:'1',repeat:undefined}]) {
    const parked = changeBlock([source],source,{...source,unscheduled:true})
    const {blocks} = restoreWorkspace({...exampleWorkspace(),blocks:parked.blocks})
    const saved = blocks.find(b=>b.unscheduled)!
    assert.equal(saved.seconds,source.seconds)
    assert.equal(saved.taskId,source.taskId)
    assert.equal(saved.kind,source.kind)
    assert.equal(saved.repeat,undefined)
    assert.deepEqual(onDates(blocks,[monday]),[])
    assert.deepEqual(upcoming([saved],new Date(monday+'T08:00:00')),[])
    const back = changeBlock(blocks,saved,{...saved,unscheduled:undefined})
    assert.equal(back.error,'')
    assert.equal(onDates(back.blocks,[monday]).length,1)
    assert.equal(onDates(back.blocks,['2027-02-02']).length,source.repeat ? 1 : 0)
  }
})

test('a returned study task stays linked when a different date still repeats',()=>{
  const study:Block = {...daily,kind:'Study',taskId:'1',subjectId:'cs'}
  const selected = {...study,date:'2027-02-05'}
  const returned = changeBlock([study],selected,{...selected,unscheduled:true})
  const saved = restoreWorkspace({...exampleWorkspace(),blocks:returned.blocks})
  assert.equal(saved.blocks.filter(b=>b.taskId==='1' && b.unscheduled).length,1)
  assert.equal(saved.tasks.filter(t=>t.id==='1').length,1)
  assert.deepEqual(onDates(saved.blocks,[selected.date]),[])
  assert.equal(onDates(saved.blocks,['2027-02-06'])[0].taskId,'1')
  const item = saved.blocks.find(b=>b.unscheduled)!
  const rejected = changeBlock(saved.blocks,item,{...item,unscheduled:undefined,date:'2027-02-06'})
  assert.ok(rejected.error)
  assert.equal(rejected.blocks,saved.blocks)
  const scheduled = changeBlock(saved.blocks,item,{...item,unscheduled:undefined,startSeconds:36000})
  assert.equal(scheduled.error,'')
  assert.equal(scheduled.blocks.some(b=>b.unscheduled),false)
  assert.equal(onDates(scheduled.blocks,[selected.date])[0].taskId,'1')
})

test('unscheduled order mixes standalone blocks and linked tasks without changing My Tasks',()=>{
  const data = exampleWorkspace()
  const original = data.tasks.map(t=>t.id)
  data.blocks = [
    {...daily,repeat:undefined,unscheduled:true},
    {...daily,id:'linked',kind:'Study',subjectId:'cs',taskId:'1',repeat:undefined,unscheduled:true},
  ]
  const rows = unscheduled(data,monday)
  assert.deepEqual(rows.map(r=>r.key),['block:class','block:linked','task:2','task:3','task:4'])
  const backlogOrder = insertRow(rows,'task:3',1)
  assert.deepEqual(backlogOrder,['block:class','task:3','block:linked','task:2','task:4'])
  const restored = restoreWorkspace({...data,backlogOrder})
  const reordered = unscheduled(restored,monday)
  assert.deepEqual(reordered.map(r=>r.key),backlogOrder)
  assert.deepEqual(insertRow(reordered,'block:class',5),['task:3','block:linked','task:2','task:4','block:class'])
  assert.deepEqual(restored.tasks.map(t=>t.id),original)
})

test('dropping from the calendar inserts a new list entry and ignores missing rows',()=>{
  const data = exampleWorkspace()
  data.backlogOrder = ['task:4','task:missing','task:2']
  const rows = unscheduled(data,monday)
  assert.deepEqual(insertRow(rows,'block:new',2),['task:4','task:2','block:new','task:1','task:3'])
})
