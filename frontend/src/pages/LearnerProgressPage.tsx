import {ProgressCharts} from '../components/ProgressCharts'
import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {request} from '../api/client'
import {Button} from '../components/Button'
import {usePageMeta} from '../hooks/usePageMeta'

type Result = {learner:string;story_id:string;title:string;objective:string|null;prompt:string;outcome:string;recorded_at:string}
export default function LearnerProgressPage(){
  usePageMeta('Learner progress','Review activity results and choose what to practise next.',true)
  const [results,setResults]=useState<Result[]|null>(null)
  const [error,setError]=useState(false)
  const [reload,setReload]=useState(0)
  const [who,setWho]=useState('')
  const [revisit,setRevisit]=useState(false)
  useEffect(()=>{let active=true;setError(false);request<Result[]>('/learner-progress').then(data=>{if(active)setResults(data)}).catch(()=>{if(active)setError(true)});return()=>{active=false}},[reload])
  const latest=new Map<string,Result>()
  for(const item of results || []){
    const key=JSON.stringify([item.learner,item.story_id,item.prompt])
    if(!latest.has(key))latest.set(key,item)
  }
  const needsPractice=(r:Result)=>r.outcome==='with practice'||r.outcome==='skipped'
  const shown=[...latest.values()].filter(r=>(!who||who===r.learner)&&(!revisit||needsPractice(r)))
  const reviewAfter = Date.now() - 24 * 60 * 60 * 1000
  const dueStories = new Map<string,Result>()
  for (const result of latest.values()) {
    if (who && result.learner !== who) continue
    if (!['independent', 'with practice'].includes(result.outcome)) continue
    if (!(Date.parse(result.recorded_at) <= reviewAfter)) continue
    const key = JSON.stringify([result.learner, result.story_id])
    if (!dueStories.has(key)) dueStories.set(key, result)
  }
  return <div className="page"><header className="page-head"><div><h1>Learner progress</h1><p className="lead">The latest response to each story activity, by learner.</p></div></header>
    {error ? <p role="alert">Progress could not load. <Button onClick={()=>setReload(reload+1)}>Retry</Button></p> : !results ? <p>Loading progress…</p> : <>
    <div className="shelf-tools"><label>Learner<select value={who} onChange={e=>setWho(e.target.value)}><option value="">All learners</option>{[...new Set(results.map(r=>r.learner))].sort().map(n=><option key={n}>{n}</option>)}</select></label>
    <label>Show<select value={revisit?'revisit':'all'} onChange={e=>setRevisit(e.target.value==='revisit')}><option value="all">All activity results</option><option value="revisit">Worth revisiting</option></select></label></div>
    {shown.length > 0 && <ProgressCharts results={shown} />}
    {dueStories.size > 0 && <section className="panel" aria-labelledby="recall-heading">
      <h2 id="recall-heading">Recall practice</h2>
      <p>Try the activities from memory. Then revisit the comic or video if you need a clue.</p>
      <ul>{[...dueStories.entries()].map(([key, result]) => <li key={key}>
        <Link className="link" to={'/stories/'+result.story_id+'/learn?step=quiz'}>{result.title}</Link> · {result.learner}
      </li>)}</ul>
    </section>}
    {!shown.length && <p className="panel">{results.length?'No activities match those filters.':'Open a completed story and finish an activity to see a learner’s first result here.'}</p>}
    <ul className="story-grid">{shown.map(r=><li className="story-card" key={JSON.stringify([r.learner,r.story_id,r.prompt])}><strong>{r.learner} · {r.title}</strong>
    <p>{r.objective && <>Learning goal: {r.objective}<br/></>}{r.prompt}</p>
    <p>{({independent:'Answered independently', 'with practice':'Solved with support or another try',skipped:'Activity skipped',reviewed:'Lesson reviewed'})[r.outcome]}</p>
    <Link className="link" to={'/stories/'+r.story_id+'/learn?step=quiz'}>{needsPractice(r)?'Revisit activity':'Open activities'}</Link></li>)}</ul></>}
  </div>
}
