import { useState } from 'react'
import { resumePage } from '../utils/resume'
import { Link, Navigate, useLocation } from 'react-router-dom'
import forest from '../assets/forest-1400.webp'
import compact from '../assets/forest-720.webp'
import { Logo } from '../components/Logo'
import { Icon } from '../components/Icon'
import { LessonShowcase } from '../components/LessonShowcase'
import { useAuth } from '../context/AuthContext'
import { usePageMeta } from '../hooks/usePageMeta'

import '../styles/landing-refinements.css'

const sections = [['Sample lesson','showcase'],['Features','features'],['How it works','journey'],['For teachers','teachers'],['For parents','parents'],['About','about']]
const features = [
  ['edit','Story ideas','Explore a theme or turn your own question into three editable story pitches.'],
  ['layers','Story planning','Build a five-scene arc around a dilemma, discovery or everyday decision.'],
  ['user','Character creation','Generate illustrated characters and reuse their references across scenes.'],
  ['image','Scene illustration','Draw each story moment from the cast, setting and key objects.'],
  ['film','Narrated video','Watch the illustrations unfold with voice and camera movement.'],
  ['book','Comic reader','Turn the pages together or download the comic as a PDF.'],
  ['trend','Learning goals','Choose an age group and up to five objectives for the story brief.'],
  ['quiz','Learning activities','Try story decisions, use clues and revisit the lesson through learner progress.'],
]
const journey = [['Choose a topic','Start with a subject, a saying or a story pitch.'],['Select the readers','Choose ages 5–7 or 7–11.'],['Define the goal','Describe what the child should be able to do.'],['Generate a story','Review the brief and start production.'],['Watch and read','Open the finished video and comic.'],['Try the lesson','Answer an activity and review the result.']]

export default function LandingPage(){
  usePageMeta('Illustrated stories, videos and quizzes for ages 5–11','Create illustrated lessons, narrated videos, comics and learning activities with Lernova AI.')
  const {user,loading}=useAuth()
  const location=useLocation()
  const [open,setOpen]=useState(false)
  if (location.key === 'default' && !location.hash && !location.search) {
    if (loading) return <div className="splash" role="status">Checking your session…</div>
    if (user) return <Navigate to={resumePage(user)} replace />
  }
  const start=user?'/stories/new':'/register'
  return <div className="landing atlas" id="home">
    <a className="skip-link" href="#public-main">Skip to content</a>
    <header className="landing-header atlas-nav"><Logo height={54}/><button className="nav-toggle" aria-expanded={open} aria-controls="site-menu" onClick={()=>setOpen(!open)} type="button">Menu</button>
    <nav aria-label="Site" id="site-menu" className={open?'is-open':''}>{sections.map(([label,id])=><a key={id} href={'#'+id} onClick={()=>setOpen(false)}>{label}</a>)}</nav>
    <div className="landing-nav">{!user && <Link className="link" to="/login">Sign in</Link>}<Link className="btn btn-primary" to={user?'/dashboard':start}>{user?'Dashboard':'Get started'}</Link></div></header>
    <main id="public-main">
      <section className="book-cover">
        <div className="book-copy">
          <div className="age-label"><Icon name="star" size={16}/> Story learning for ages 5–11</div>
          <h1>Every lesson <span>has a story.<svg aria-hidden="true" viewBox="0 0 360 22"><path d="M4 16Q145 -4 352 12Q359 14 353 17Q158 8 9 22Z" fill="#ffbd42"/></svg></span></h1>
          <p>Turn a topic into a narrated video, an illustrated comic and a quiz your learners can explore together.</p>
          <div className="cover-actions">
            <Link className="btn btn-primary" to={start}>Create a story <Icon name="arrow-right" size={18}/></Link>
            <a href="#showcase"><Icon name="play" size={17}/> Try a sample lesson</a>
          </div>
        </div>
        <img src={forest} srcSet={compact+' 720w, '+forest+' 1400w'} sizes="(max-width: 760px) 96vw, (max-width: 1240px) 54vw, 660px" width="1400" height="1120" alt="An explorer, a fox and a forest spring from an open storybook" fetchPriority="high"/>
      </section>
      <LessonShowcase/>
      <section className="public-section" id="features"><div className="section-intro"><h2>Everything inside a story</h2><p>Shape the lesson in your brief. Explore its different formats when it is ready.</p></div><div className="feature-matrix">{features.map(([icon,title,text])=><article key={title}><Icon name={icon}/><h3>{title}</h3><p>{text}</p></article>)}</div></section>
      <section id="journey" className="public-section"><h2>From topic to learning activity</h2><ol className="journey-list">{journey.map(([title,text],i)=><li key={title}><span>{i+1}</span><h3>{title}</h3><p>{text}</p></li>)}</ol></section>
      <div className="public-section audience-grid"><section id="teachers"><Icon name="layers"/><h2>For teachers</h2><p>Introduce a concept with a story, show the video in class and use activity responses to decide what to revisit.</p><Link to={start}>Plan a classroom story →</Link></section>
      <section id="parents"><Icon name="home"/><h2>For parents</h2><p>Start with your child’s question. Read together, pause at a decision and talk about how the lesson fits everyday life.</p><Link to={start}>Make a story together →</Link></section></div>
      <section id="about" className="public-section closing"><div><h2>What will your learners discover?</h2><p>Lernova AI is a visual learning project for families and educators. Choose a question your learners care about and explore it together.</p></div><Link className="btn btn-primary" to={start}>Start your story <Icon name="arrow-right" size={16}/></Link></section>
    </main><footer className="product-foot"><Logo height={36}/><p>© {new Date().getFullYear()} Lernova AI</p><a href="#features">Features</a><Link to="/privacy">Privacy Policy</Link><Link to="/terms">Terms of Service</Link></footer>
  </div>
}
