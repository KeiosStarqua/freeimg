import { useEffect, useState } from 'react'

export type ThemeChoice = 'system' | 'dark' | 'light'

const STORAGE_KEY = 'freeimg.theme.v1'

function isThemeChoice(value: unknown): value is ThemeChoice {
  return value === 'system' || value === 'dark' || value === 'light'
}

export function getThemeChoice(): ThemeChoice {
  try {
    const stored = globalThis.localStorage?.getItem(STORAGE_KEY)
    return isThemeChoice(stored) ? stored : 'system'
  } catch {
    return 'system'
  }
}

export function applyTheme(choice: ThemeChoice): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (choice === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', choice)
}

export function setThemeChoice(choice: ThemeChoice): void {
  applyTheme(choice)
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, choice)
  } catch {
    // Theme still applies for this session when storage is blocked.
  }
}

export function useTheme(): { choice: ThemeChoice; set: (c: ThemeChoice) => void } {
  const [choice, setChoice] = useState<ThemeChoice>(getThemeChoice)

  useEffect(() => {
    applyTheme(choice)
    if (choice !== 'system' || typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme('system')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [choice])

  const set = (c: ThemeChoice) => {
    setThemeChoice(c)
    setChoice(c)
  }

  return { choice, set }
}
