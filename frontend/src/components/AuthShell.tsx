import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import art from '../assets/leaves.webp'
import { useLocation } from 'react-router-dom'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { ProjectCredit } from './ProjectCredit'

export function AuthShell({ children }: { children: ReactNode }) {
  const signup = useLocation().pathname === '/register'
  return (
    <div className="auth">
      <aside className="auth-brand" aria-label="About StorySpark AI">
        <div className="auth-brand-inner">
          <Logo height={42} />
          <figure className="auth-illustration"><img src={art} alt="Two young explorers studying a leaf with a magnifying glass" />
            <figcaption>The Purple Magnifying Glass</figcaption></figure>
          <p className="auth-brand-title">{signup ? 'Create a world for your next lesson.' : 'Your stories are waiting.'}</p>
          <p className="auth-description">Build a lesson around a question, then explore it with your learners.</p>
          <ul className="auth-formats">{[['film','Watch'],['book','Read'],['quiz','Practise']].map(([icon,label])=><li key={label}><Icon name={icon} size={16}/>{label}</li>)}</ul>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-top">
          <Logo height={40} /><img className="auth-mobile-art" src={art} alt="" />
        </div>
        <motion.div
          className="auth-card"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
        >
          {children}
        </motion.div>
        <footer className="auth-footer">
          <ProjectCredit />
        </footer>
      </main>
    </div>
  )
}
