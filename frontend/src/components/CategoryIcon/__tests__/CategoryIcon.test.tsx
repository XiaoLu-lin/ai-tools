import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CategoryIcon } from '@/components/CategoryIcon'

describe('CategoryIcon', () => {
  it('渲染 lucide 图标', () => {
    const { container } = render(<CategoryIcon icon={{ type: 'lucide', value: 'bot' }} />)
    expect(container.querySelector('svg')).toBeTruthy()
    expect(container.querySelector('img')).toBeNull()
  })

  it('未知 lucide 名称回退到默认图标', () => {
    const { container } = render(
      <CategoryIcon icon={{ type: 'lucide', value: 'not-exist-icon' }} />,
    )
    expect(container.querySelector('svg')).toBeTruthy()
  })

  it('支持图片地址与内联 SVG', () => {
    const { container, rerender } = render(
      <CategoryIcon icon={{ type: 'image', value: '/uploads/2026/12/a.png' }} />,
    )
    const img = container.querySelector('img')
    expect(img?.getAttribute('src')).toBe('/uploads/2026/12/a.png')

    rerender(
      <CategoryIcon
        icon={{
          type: 'svg',
          value: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>',
        }}
      />,
    )
    expect(container.querySelector('svg circle')).toBeTruthy()
  })

  it('icon 为空时回退默认图标', () => {
    const { container } = render(<CategoryIcon icon={null} />)
    expect(container.querySelector('svg')).toBeTruthy()
  })
})
