import { useCallback } from 'react'
import { ApiError } from '../api/client'
import { useAuth } from '../context/AuthContext'

/** Turns any thrown error into a user-friendly message; an expired session signs the user out. */
export function useErrorMessage() {
  const { setUser } = useAuth()
  return useCallback(
    (err: unknown): string => {
      if (err instanceof ApiError) {
        if (err.status === 401) setUser(null) // route guard then redirects to /login
        return err.message
      }
      return 'Something went wrong. Please try again.'
    },
    [setUser],
  )
}
