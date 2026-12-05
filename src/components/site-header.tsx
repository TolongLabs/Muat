'use client'

import { Moon, Sun } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'

const routes = [
  { href: '/', label: 'Plan' },
  { href: '/crew', label: 'Crew view' },
  { href: '/proof', label: 'Proof' }
] as const

const subscribe = () => () => {}

function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme()
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
  const dark = hydrated && resolvedTheme === 'dark'
  const label = dark ? 'Switch to light theme' : 'Switch to dark theme'

  return (
    <Button
      type="button"
      size="icon"
      variant="outline"
      className="col-start-2 row-start-1 size-11 rounded-[10px] sm:col-start-3"
      aria-label={label}
      title={label}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  )
}

export function SiteHeader() {
  const pathname = usePathname()

  return (
    <header className="z-10 bg-background/95 shadow-material-base backdrop-blur-sm sm:sticky sm:top-0">
      <div className="mx-auto grid min-h-[76px] max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-6 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <Link
          href="/"
          className="grid min-h-11 w-fit content-center gap-1 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <span className="font-brand text-[22px] leading-none font-bold tracking-[-0.05em] text-primary-ink">
            Muat
          </span>
          <span className="type-copy-14 text-muted-foreground">Adaptive Bulky Load Planner</span>
        </Link>
        <nav
          aria-label="Primary"
          className="col-span-2 row-start-2 flex flex-wrap gap-1 sm:col-span-1 sm:row-start-1"
        >
          {routes.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? 'page' : undefined}
              className="inline-flex min-h-11 items-center rounded-[8px] px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=page]:bg-soft-tint aria-[current=page]:font-semibold aria-[current=page]:text-soft-tint-foreground aria-[current=page]:underline aria-[current=page]:underline-offset-4"
            >
              {label}
            </Link>
          ))}
        </nav>
        <ThemeSwitch />
      </div>
    </header>
  )
}
