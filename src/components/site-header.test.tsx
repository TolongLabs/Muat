import { fireEvent, render, screen, within } from '@testing-library/react'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { expect, it, vi } from 'vitest'
import { SiteHeader } from './site-header'

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }))
vi.mock('next-themes', () => ({ useTheme: vi.fn() }))

it.each([
  ['/', 'Plan'],
  ['/crew', 'Crew view'],
  ['/proof', 'Proof']
])('marks the current route %s in primary navigation', (path, label) => {
  vi.mocked(usePathname).mockReturnValue(path)
  vi.mocked(useTheme).mockReturnValue({ resolvedTheme: 'light', setTheme: vi.fn(), themes: [] })
  render(<SiteHeader />)

  const nav = within(screen.getByRole('navigation', { name: 'Primary' }))
  expect(nav.getAllByRole('link', { current: 'page' })).toHaveLength(1)
  expect(nav.getByRole('link', { name: label, current: 'page' })).toHaveAttribute('href', path)
})

it.each([
  ['light', 'dark'],
  ['dark', 'light']
])('offers the destination theme when in %s mode', (current, target) => {
  const setTheme = vi.fn()
  vi.mocked(useTheme).mockReturnValue({ resolvedTheme: current, setTheme, themes: [] })
  render(<SiteHeader />)

  fireEvent.click(screen.getByRole('button', { name: `Switch to ${target} theme` }))
  expect(setTheme).toHaveBeenCalledExactlyOnceWith(target)
})
