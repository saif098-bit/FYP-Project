import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { request } from '../api/client'
import { storiesApi } from '../api/stories'
import type { Story } from '../types/story'
import { Button } from './Button'

const themes: Record<string,string[]> = {
  Nature: ['Plants and seeds', 'Pollinators', 'Forest habitats', 'Animal camouflage', 'Changing seasons'],
  Friendship: ['Welcoming someone new', 'Taking turns', 'Repairing a disagreement', 'Listening with care'],
  'Values and feelings': ['Telling the truth', 'Keeping promises', 'Managing frustration', 'Showing courage'],
  'Clean living': ['Handwashing', 'Caring for shared spaces', 'Sorting waste', 'Saving water'],
  'Science and space': ['Moon phases', 'Light and shadows', 'The water cycle', 'Pushes and pulls'],
  Numbers: ['Sharing in equal parts', 'Spotting patterns', 'Comparing lengths', 'Counting in pairs'],
}
type Pitch = {title:string; premise:string; goal:string}

export function TopicExplorer({choose}:{choose:(pitch:Pitch)=>void}) {
  const [query,setQuery]=useState('')
  const [theme,setTheme]=useState('')
  const [subject,setSubject]=useState('')
  const [pitches,setPitches]=useState<Pitch[]>([])
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [picked,setPicked]=useState('')
  const [stories,setStories]=useState<Story[]>([])
  const revision=useRef(0)
  useEffect(()=>{
    let active=true
    storiesApi.list(100).then(d=>{if(active)setStories(d.items)}).catch(()=>{})
    return ()=>{active=false;revision.current++}
  },[])
  function clear(){
    revision.current++
    setBusy(false);setError('');setPitches([]);setPicked('');setSubject('')
  }
  async function explore(value:string){
    const topic=value.trim()
    if(topic.length<2)return
    clear()
    const current=revision.current
    setQuery(topic);setSubject(topic);setBusy(true)
    try{
      const result=await request<{stories:Pitch[]}>('/story-ideas',{method:'POST',body:{subject:topic}})
      if(current===revision.current)setPitches(result.stories)
    }catch(err){
      if(current===revision.current)setError(err instanceof Error ? err.message : 'Could not load ideas.')
    }finally{if(current===revision.current)setBusy(false)}
  }
  const words=subject.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)?.filter(w=>!['the','and','for','with','from','best','how'].includes(w)) || []
  const related=stories.filter(s=>s.status==='completed' && words.some(w=>[s.title,s.topic,...s.learning_objectives].join(' ').toLowerCase().includes(w)))
  return <section className="topic-explorer" aria-label="Story idea finder">
    <label htmlFor="topic-finder">What would you like children to learn?</label>
    <div className="idea-search"><input id="topic-finder" type="search" maxLength={200}
      placeholder="Enter a subject, a question or a saying" value={query}
      onChange={e=>{clear();setTheme('');setQuery(e.target.value)}}
      onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(!busy)void explore(query)}}}/>
      <Button type="button" disabled={busy || query.trim().length<2} onClick={()=>void explore(query)}>Suggest stories</Button></div>
    <h3>Browse themes</h3><div className="studio-options">{Object.keys(themes).map(t=><button type="button" key={t}
      aria-pressed={t===theme} onClick={()=>{clear();setQuery('');setTheme(t)}}>{t}</button>)}</div>
    {theme && <><h3>Topics in {theme}</h3><div className="studio-options">{themes[theme].map(t=><button type="button" key={t}
      aria-pressed={t===subject} onClick={()=>void explore(t)}>{t}</button>)}</div></>}
    <div aria-live="polite">{busy && 'Finding story ideas…'}{error && <p role="alert">{error}</p>}
    {pitches.length>0 && <><h3>Stories about {subject}</h3><div className="lesson-list">{pitches.map(p=><button type="button" key={p.title} aria-pressed={picked===p.title}
      onClick={()=>{choose(p);setPicked(p.title)}}><strong>{p.title}</strong><span>{p.premise}</span><span><b>Learning goal</b> · {p.goal}</span></button>)}</div>
      {picked && <p>Added “{picked}” to your editable brief below.</p>}</>}</div>
    {related.length>0 && <><h3>From your library</h3>{related.map(s=><Link className="link" key={s.id} to={'/stories/'+s.id+'/learn'}>{s.title}</Link>)}</>}
  </section>
}
