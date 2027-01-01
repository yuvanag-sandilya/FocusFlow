import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exampleWorkspace } from '../src/data/workspace.ts'
import { analyze, catalog, comparison, perHour } from '../src/features/analytics/analytics.ts'
import { dayCount, previousRange, rangeFor, validRange, type Range } from '../src/features/analytics/periods.ts'
import { finish, type RecordEntry } from '../src/features/focus/session.ts'
import type { Block } from '../src/features/planner/schedule.ts'

const min = 60000
const today = '2026-05-04'
const day = {from:today, to:today}
const week = rangeFor('Last 7 days', today, day)
const timestamp = (date: string, time: string) => +new Date(date + 'T' + time)
const start = timestamp(today, '09:30')
const session = {start, subject:'Computer Science', subjectId:'cs', taskId:'1', goal:60 * min, interruptions:[]}
const block: Block = {id:'plan', kind:'Study', title:'Study', subjectId:'cs', taskId:'1',
  date:today, startSeconds:34200, seconds:3600}

function report(history: RecordEntry[], range: Range = day, blocks: Block[] = [], subject = '') {
  const data = {...exampleWorkspace(), history, blocks}
  return analyze(data, catalog(data), subject, range)
}

test('inclusive local periods, equivalent baselines and grouping across leap years', () => {
  assert.deepEqual(week, {from:'2026-04-28',to:today})
  assert.deepEqual(previousRange(week), {from:'2026-04-21',to:'2026-04-27'})
  const year = rangeFor('This year','2024-12-31',day)
  assert.equal(dayCount(year),366)
  assert.equal(dayCount(previousRange(year)),366)
  assert.deepEqual(rangeFor('Custom range',today,year),year)
  for (const [preset, count, unit] of [
    ['Today',24,'Hourly'], ['Last 7 days',7,'Daily'], ['Last 30 days',30,'Daily'],
    ['Last 90 days',13,'Weekly'], ['This year',12,'Monthly'],
  ] as const) {
    const result = report([],rangeFor(preset,year.to,day))
    assert.equal(result.unit,unit)
    assert.equal(result.points.length,count)
  }
})

test('no history, no baselines and inverse trends remain meaningful', () => {
  const {current,plan} = report([])
  assert.equal(current.focused,0)
  assert.equal(current.averageRun,null)
  assert.equal(current.averageAway,null)
  assert.equal(current.frequency,null)
  assert.equal(plan.rate,null)
  assert.equal(perHour(1,0),null)
  assert.deepEqual(comparison(3,4,true),{direction:-1,improvement:true,percent:25})
  assert.equal(comparison(2,0,false).percent,null)
  assert.equal(comparison(5,4,true).improvement,false)
})

test('hourly elapsed time and planned wall time split independently, interrupted runs stay intact', () => {
  const entry = finish({...session, interruptions:[
    {start:start+25*min, end:start+35*min},
    {start:start+50*min, end:start+55*min},
  ]}, start+90*min)
  const {points,current,plan} = report([entry],day,[block])
  assert.deepEqual(points.slice(9,11).map(p => [p.focused/min,p.away/min,p.distractions,p.planned/min]),
    [[25,5,1,30],[35,10,1,30]])
  assert.equal(current.longestRun,25*min)
  assert.equal(current.averageRun,20*min)
  assert.equal(current.averageAway,7.5*min)
  assert.equal(current.longestAway,10*min)
  assert.equal(current.frequency,2)
  assert.equal(current.completed,1)
  assert.equal(current.clean,0)
  assert.equal(plan.planned,60*min)
})

test('overnight distraction counts once, elapsed time is clipped, history retains the full record', () => {
  const midnight = timestamp(today,'00:00')
  const overnight = finish({...session,start:midnight-30*min,
    interruptions:[{start:midnight-5*min,end:midnight+10*min}]},midnight+45*min)
  const {current,previous} = report([overnight])
  assert.deepEqual([previous.focused/min,previous.away/min,previous.distractions,previous.completed],[25,5,1,0])
  assert.deepEqual([current.focused/min,current.away/min,current.distractions,current.completed],[35,10,0,1])
  assert.equal(current.sessions[0], overnight)
  const whole = report([overnight],week)
  assert.equal(whole.current.daily,60*min/7)
  assert.equal(whole.current.averageAway,15*min)
  assert.equal(whole.current.distractions,1)
  const exact = report([finish({...session,start:midnight-60*min},midnight)])
  assert.equal(exact.previous.completed,1)
  assert.equal(exact.current.sessions.length,0)
})

test('recurring, skipped and unscheduled blocks, early stops, split tasks and explicit completions', () => {
  const data = exampleWorkspace()
  data.blocks = [
    {...block,date:week.from,repeat:{days:[1,2,3,4,5,6,0],skip:['2026-05-02'],until:'2026-05-03'}},
    {...block,id:'2',unscheduled:true}, {...block,id:'3',kind:'Break'},
    {...block,id:'4',subjectId:'math',taskId:'2',seconds:1800},
  ]
  data.history = [finish(session,start+10*min),finish({...session,start:start+15*min},start+35*min)]
  data.tasks[1] = {...data.tasks[1],done:true,completedOn:new Date(start).toDateString()}
  const {plan,current} = analyze(data,catalog(data),'',week)
  assert.equal(current.focused,30*min)
  assert.equal(current.sessions.length,2)
  assert.equal(current.clean,2)
  assert.equal(current.completed,0)
  assert.deepEqual(plan,{planned:330*min,done:1,partial:1,total:2,rate:50})
  const math = analyze(data,catalog(data),'math',week)
  assert.equal(math.plan.planned,30*min)
  assert.equal(math.current.focused,0)
  assert.equal(math.plan.rate,100)
  const cs = analyze(data,catalog(data),'cs',week)
  assert.equal(cs.plan.total,1)
  assert.equal(cs.current.focused,30*min)
  assert.equal(cs.points.reduce((sum,p) => sum+p.planned,0),300*min)
})

test('legacy names, archived and removed subjects remain filterable without changing history', () => {
  const data = exampleWorkspace()
  const subject = data.subjects.shift()!
  data.archivedSubjects = [{subject,tasks:[],blocks:[]}]
  data.history = [
    finish({...session,subjectId:undefined},start+min),
    finish({...session,subjectId:'gone',subject:'Old subject'},start+2*min),
  ]
  const index = catalog(data)
  assert.equal(index.subjects.get('cs')?.color,subject.color)
  assert.equal(analyze(data,index,'cs',day).current.focused,min)
  assert.equal(analyze(data,index,'gone',day).current.subjects[0].name,'Old subject')
  assert.equal(data.history[0].subjectId,undefined)
})

test('calendar buckets preserve elapsed time through local clock changes', () => {
  for (const date of ['2026-03-08','2026-11-01']) {
    const first = timestamp(date,'00:00')
    const last = timestamp(date,'04:00')
    const entry = finish({...session,start:first,goal:last-first},last)
    const {points} = report([entry],{from:date,to:date})
    assert.equal(points.reduce((sum,p) => sum+p.focused,0),last-first)
    assert.equal(points[4].focused,0)
  }
})

test('incomplete timing records are flagged and never counted as uninterrupted focus', () => {
  const data = exampleWorkspace()
  const good = finish(session,start+min)
  data.history = [good,{...good,away:min,end:start+2*min},JSON.parse(JSON.stringify({...good,interruptions:undefined}))]
  const index = catalog(data)
  assert.equal(index.skipped,2)
  const {current} = analyze(data,index,'',day)
  assert.equal(current.focused,min)
  assert.equal(current.clean,1)
  assert.equal(data.history.length,3)
})

test('custom dates require an ordered range and monthly totals retain partial months', () => {
  assert.equal(validRange({from:'',to:today},today),false)
  assert.equal(validRange({from:today,to:'2026-04-01'},today),false)
  assert.equal(validRange({from:today,to:'2026-05-05'},today),false)
  const range = {from:'2025-12-31',to:today}
  assert.equal(validRange(range,today),true)
  const {points} = report([finish(session,start+min)],range,[block])
  assert.deepEqual(points.map(p=>p.days),[1,31,28,31,30,4])
  assert.equal(points.at(-1)?.planned,60*min)
  assert.equal(points.at(-1)?.focused,min)
})
