import { useEffect } from 'react'

function setMeta(name: string, content: string, attr: 'name' | 'property' = 'name') {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

/** Per-page title/description (and noindex for private pages). */
export function usePageMeta(title: string, description: string, noindex = false) {
  useEffect(() => {
    const full = `${title} | Lernova AI`
    document.title = full
    setMeta('description', description)
    setMeta('og:title', full, 'property')
    setMeta('og:description', description, 'property')
    const privatePage = noindex || /^\/(admin|dashboard|stories|history|progress|verify-email|forgot-password)(\/|$)/.test(location.pathname)
    setMeta('og:image', new URL('/lernova-social.png?v=4', location.origin).href, 'property')
    setMeta('robots', privatePage ? 'noindex, nofollow' : 'index, follow')
  }, [title, description, noindex])
}
