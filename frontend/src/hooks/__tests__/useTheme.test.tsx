import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ThemeProvider, useTheme } from '@/hooks/useTheme'

function wrapper({ children }: { children: ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>
}

function mockMatchMedia(initialMatches: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const mql = {
    matches: initialMatches,
    media: '(prefers-color-scheme: dark)',
    addEventListener: vi.fn((_: string, callback: (event: MediaQueryListEvent) => void) => {
      listeners.add(callback)
    }),
    removeEventListener: vi.fn((_: string, callback: (event: MediaQueryListEvent) => void) => {
      listeners.delete(callback)
    }),
    emit(nextMatches: boolean) {
      listeners.forEach((callback) => callback({ matches: nextMatches } as MediaQueryListEvent))
    },
  }
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => mql),
  )
  return mql
}

describe('ThemeProvider', () => {
  it('无存储时跟随系统偏好并响应系统变化', () => {
    const mql = mockMatchMedia(false)
    const { result } = renderHook(() => useTheme(), { wrapper })
    expect(result.current.theme).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    act(() => mql.emit(true))
    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.style.colorScheme).toBe('dark')
  })

  it('手动切换后写入 localStorage 且不再跟随系统', () => {
    const mql = mockMatchMedia(false)
    const { result } = renderHook(() => useTheme(), { wrapper })

    act(() => result.current.toggle())
    expect(result.current.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')

    act(() => mql.emit(false))
    expect(result.current.theme).toBe('dark')
  })

  it('优先读取已保存的主题', () => {
    localStorage.setItem('theme', 'dark')
    mockMatchMedia(false)
    const { result } = renderHook(() => useTheme(), { wrapper })
    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })
})
