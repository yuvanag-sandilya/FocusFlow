import { useState } from 'react'
import { Atom, BookOpen, Calculator, Check, CodeXml, Feather, FlaskConical, Globe, Landmark, Languages, Music, Palette, Pencil, Sprout } from 'lucide-react'
import { colors, type Subject } from '../../data/workspace'
import type { Controller } from '../../app/useWorkspace'
import { Dialog } from '../../ui/Dialog'

const icons = { Book:BookOpen, Code:CodeXml, Maths:Calculator, Science:Atom, Design:Palette, Chemistry:FlaskConical,
  Geography:Globe, History:Landmark, Language:Languages, Biology:Sprout, Music, Writing:Feather }
const defaults: Record<string,string> = { cs:'Code', math:'Maths', physics:'Science', design:'Design' }

export function SubjectIcon({subject, size = 26}: {subject: Subject; size?: number}) {
  const Icon = icons[(subject.icon ?? defaults[subject.id]) as keyof typeof icons] ?? BookOpen
  return <Icon size={size} strokeWidth={1.85}/>
}

export function SubjectEditor({app,subject,close,saved}: {app:Controller;subject?:Subject;close:()=>void;saved?:()=>void}) {
  const {data,update} = app
  const [color,setColor] = useState(subject?.color ?? colors[data.subjects.length % colors.length])
  const [icon,setIcon] = useState(subject?.icon ?? defaults[subject?.id ?? ''] ?? 'Book')
  const [error,setError] = useState('')
  return <Dialog title={subject ? 'Edit subject' : 'Add subject'} close={close}>
    <form onSubmit={event => {
      event.preventDefault()
      const name = String(new FormData(event.currentTarget).get('name')).trim()
      if (!name) return setError('Enter a name for this subject.')
      const folders = [...data.subjects,...data.archivedSubjects.map(f => f.subject)]
      if (folders.some(s => s.id !== subject?.id && s.name.toLowerCase() === name.toLowerCase()))
        return setError('That name is already in use. Check archived folders too.')
      const edited = {...subject, id:subject?.id ?? crypto.randomUUID(), name,color,icon}
      update({subjects: subject ? data.subjects.map(s => s.id === subject.id ? edited : s) : [...data.subjects,edited]})
      saved?.()
      close()
    }}>
      <label>Subject name<input name="name" required maxLength={35} defaultValue={subject?.name} placeholder="e.g. Linear Algebra"/></label>
      {error && <p role="alert">{error}</p>}
      <fieldset><legend>Folder colour</legend>
        <div className="swatches">
          {colors.map((c,i) => <button type="button" key={c} style={{background:c}}
            aria-pressed={color===c} aria-label={['Blue','Purple','Orange','Mint','Pink','Cyan','Coral','Olive'][i]}
            onClick={()=>setColor(c)}>{color===c && <Check size={16}/>}</button>)}
          <label style={{background:colors.includes(color) ? 'var(--canvas)' : color}}>
            <Pencil size={14}/><input type="color" aria-label="Custom colour" value={color} onChange={e=>setColor(e.target.value)}/>
          </label>
        </div>
      </fieldset>
      <fieldset><legend>Folder icon</legend>
        <div className="icon-choices">{Object.entries(icons).map(([key,Icon]) =>
          <button type="button" aria-label={key} title={key} key={key} aria-pressed={key===icon}
            onClick={()=>setIcon(key)}><Icon size={21}/></button>)}</div>
      </fieldset>
      <button className="primary">{subject ? 'Save changes' : 'Create subject'}</button>
    </form>
  </Dialog>
}
