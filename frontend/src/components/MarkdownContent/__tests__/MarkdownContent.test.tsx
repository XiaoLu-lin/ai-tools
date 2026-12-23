import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MarkdownContent } from '@/components/MarkdownContent'

describe('MarkdownContent', () => {
  it('渲染 GFM 表格与任务列表', () => {
    const md = '| 名称 | 说明 |\n| --- | --- |\n| A | 工具 |\n\n- [x] 完成\n- [ ] 待办'
    const { container } = render(<MarkdownContent content={md} />)
    expect(screen.getByRole('table')).toBeTruthy()
    expect(screen.getByText('工具')).toBeTruthy()
    expect(container.querySelectorAll('input[type="checkbox"]').length).toBe(2)
  })

  it('外链自动补充 target 与 rel', () => {
    render(<MarkdownContent content="[示例](https://example.com)" />)
    const link = screen.getByRole('link', { name: '示例' })
    expect(link.getAttribute('href')).toBe('https://example.com')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('净化危险 HTML 与 javascript: 链接', () => {
    const md = [
      '<script>window.__xss = 1</script>',
      '',
      '<img src="x" onerror="window.__xss = 2" />',
      '',
      '[点我](javascript:alert(1))',
    ].join('\n')
    const { container } = render(<MarkdownContent content={md} />)
    const win = window as unknown as Record<string, unknown>
    expect(container.querySelector('script')).toBeNull()
    expect(win.__xss).toBeUndefined()
    const img = container.querySelector('img')
    expect(img?.getAttribute('onerror')).toBeNull()
    const link = container.querySelector('a')
    expect(link?.textContent).toBe('点我')
    expect(link?.getAttribute('href') ?? '').not.toMatch(/^javascript:/i)
  })
})
