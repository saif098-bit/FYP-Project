import { useCallback, useEffect, useState } from 'react'

/** Countdown in whole seconds, used for OTP resend cooldowns. */
export function useCooldown() {
  const [endsAt, setEndsAt] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (endsAt <= Date.now()) return
    const id = window.setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= endsAt) window.clearInterval(id)
    }, 500)
    return () => window.clearInterval(id)
  }, [endsAt])

  const start = useCallback((seconds: number) => {
    const t = Date.now()
    setNow(t)
    setEndsAt(t + seconds * 1000)
  }, [])

  return { remaining: Math.max(0, Math.ceil((endsAt - now) / 1000)), start }
}
