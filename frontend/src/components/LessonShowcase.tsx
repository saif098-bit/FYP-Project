import { Icon } from './Icon'
import { useState } from 'react'
import cast from '../assets/meet-cast.webp'
import comic from '../assets/lesson-comic.webp'
import second from '../assets/comic-two.webp'
import cover from '../assets/watering.webp'
import clip from '../assets/sample.webm'

const modes = ['Story brief', 'Characters', 'Video', 'Comic', 'Activity'] as const
type Mode = typeof modes[number]

export function LessonShowcase() {
  const [mode,setMode] = useState<Mode>('Story brief')
  const [page,setPage] = useState(0)
  const [answer,setAnswer] = useState<number | null>(null)
  return <section id="showcase" className="public-section showcase">
    <div className="section-intro"><h2>Explore a sample lesson</h2><p>Follow <em>The Yellow Watering Can</em> from the first idea to the final activity.</p></div>
    <div className="demo-shell">
      <div className="demo-controls" aria-label="Lesson preview">{modes.map((m,i)=><button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}><Icon name={(['edit','user','film','book','quiz'] as const)[i]} size={18}/>{m}</button>)}</div>
      <div className="demo-body" aria-live="polite">
        {mode==='Story brief' && <div className="brief-demo"><img src={cover} alt="Children holding a yellow watering can beside their plants" loading="lazy"/><div><h3>The Yellow Watering Can</h3><dl><dt>Readers</dt><dd>Ages 5–7</dd><dt>Learning objective</dt><dd>Check the soil before watering a plant.</dd><dt>Story idea</dt><dd>Two friends investigate a drooping plant and discover that more water is not always what it needs.</dd></dl></div></div>}
        {mode==='Characters' && <figure><img src={cast} alt="Generated character introduction page for The Yellow Watering Can"/><figcaption>The character introduction from the generated story.</figcaption></figure>}
        {mode==='Video' && <figure><video controls playsInline preload="metadata" aria-label="Six-second silent excerpt from The Yellow Watering Can" src={clip}/><figcaption>Six-second visual excerpt from the narrated lesson. This preview is silent.</figcaption></figure>}
        {mode==='Comic' && <figure><img src={page===0?comic:second} alt={`Sample comic page ${page+1}`}/><div className="preview-pager"><button disabled={!page} onClick={()=>setPage(0)}>Previous</button><span>Page {page+1} of 2</span><button disabled={!!page} onClick={()=>setPage(1)}>Next</button></div></figure>}
        {mode==='Activity' && <div className="brief-demo"><img src={cover} alt="" /><fieldset><legend>The leaves are drooping. What should Maya do first?</legend>{['Water more quickly','Pull the plant out','Check the soil with a finger'].map((a,i)=><button key={a} aria-pressed={i===answer} onClick={()=>setAnswer(i)}>{a}</button>)}{answer!==null && <p role="status">{answer===2?'Yes. Feeling the soil helps Maya decide whether the plant needs water.':'Try again. How could Maya find out whether the soil is already wet?'}</p>}</fieldset></div>}
      </div></div>
  </section>
}
