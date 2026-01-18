'use client'

import { useEffect, useMemo, useState } from 'react'

const KEY = 'documentolo.actorEmail'

export function useActorEmail(initial?: string) {
  const [email, setEmail] = useState<string>('')

  useEffect(() => {
    try {
      const fromStorage = window.localStorage.getItem(KEY)
      const value = (fromStorage ?? initial ?? '').trim().toLowerCase()
      setEmail(value)
    } catch {
      setEmail((initial ?? '').trim().toLowerCase())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const api = useMemo(
    () => ({
      email,
      setEmail: (next: string) => {
        const value = next.trim().toLowerCase()
        setEmail(value)
        try {
          window.localStorage.setItem(KEY, value)
        } catch {
          // ignore
        }
      },
      clear: () => {
        setEmail('')
        try {
          window.localStorage.removeItem(KEY)
        } catch {
          // ignore
        }
      },
    }),
    [email],
  )

  return api
}
