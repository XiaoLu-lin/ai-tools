import { describe, expect, it } from 'vitest'
import { excerptFromMarkdown, formatDate, formatDateTime, hostnameOf } from '@/utils/format'

describe('formatDate', () => {
  it('按东八区格式化 UTC 时间（含跨日）', () => {
    expect(formatDate('2026-12-20T16:30:00.000Z')).toBe('2026-12-21')
    expect(formatDate('2026-01-05T01:02:03Z')).toBe('2026-01-05')
  })

  it('无效输入返回空串', () => {
    expect(formatDate('')).toBe('')
    expect(formatDate(null)).toBe('')
    expect(formatDate(undefined)).toBe('')
    expect(formatDate('not-a-date')).toBe('')
  })
})

describe('formatDateTime', () => {
  it('按东八区格式化到分钟', () => {
    expect(formatDateTime('2026-12-20T16:05:00.000Z')).toBe('2026-12-21 00:05')
    expect(formatDateTime('2026-03-01T04:07:00.000Z')).toBe('2026-03-01 12:07')
  })

  it('无效输入返回空串', () => {
    expect(formatDateTime(undefined)).toBe('')
    expect(formatDateTime('bad')).toBe('')
  })
})

describe('hostnameOf', () => {
  it('去掉 www. 前缀', () => {
    expect(hostnameOf('https://www.example.com/path?x=1')).toBe('example.com')
    expect(hostnameOf('https://sub.example.com/')).toBe('sub.example.com')
  })

  it('非法链接返回空串', () => {
    expect(hostnameOf('not a url')).toBe('')
    expect(hostnameOf('')).toBe('')
    expect(hostnameOf(null)).toBe('')
  })
})

describe('excerptFromMarkdown', () => {
  it('去掉常见 Markdown 标记并合并空白', () => {
    const md = '# 标题\n\n这是 **加粗** 和 [链接](https://example.com)。\n\n- 列表项一\n- 列表项二'
    expect(excerptFromMarkdown(md)).toBe('标题 这是 加粗 和 链接。 列表项一 列表项二')
  })

  it('移除代码块与图片，保留行内代码文本', () => {
    const md = '前面\n```ts\nconst a = 1\n```\n![图](https://x.com/a.png)\n`inline` 后面'
    expect(excerptFromMarkdown(md)).toBe('前面 inline 后面')
  })

  it('超长时截断并追加省略号', () => {
    expect(excerptFromMarkdown('a'.repeat(20), 10)).toBe('aaaaaaaaaa…')
    expect(excerptFromMarkdown('短文本', 10)).toBe('短文本')
  })
})
