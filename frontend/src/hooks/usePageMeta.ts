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
    const full = `${title} | StorySpark AI`
    document.title = full
    setMeta('description', description)
    setMeta('og:title', full, 'property')
    setMeta('og:description', description, 'property')
    setMeta('robots', noindex ? 'noindex, nofollow' : 'index, follow')
  }, [title, description, noindex])
}
