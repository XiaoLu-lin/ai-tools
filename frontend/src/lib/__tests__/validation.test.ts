import { describe, expect, it } from 'vitest'
import {
  isDefaultIconPath,
  isHttpUrl,
  isImageUrl,
  isUploadPath,
  parseTags,
  SLUG_PATTERN,
  slugifyAscii,
} from '@/lib/validation'

describe('isHttpUrl', () => {
  it('仅接受 http/https 且带主机名的地址', () => {
    expect(isHttpUrl('https://example.com')).toBe(true)
    expect(isHttpUrl('http://localhost:3000/a')).toBe(true)
    expect(isHttpUrl('ftp://example.com')).toBe(false)
    expect(isHttpUrl('javascript:alert(1)')).toBe(false)
    expect(isHttpUrl('not a url')).toBe(false)
    expect(isHttpUrl('')).toBe(false)
  })
})

describe('isUploadPath / isImageUrl', () => {
  it('接受站内上传路径与 http(s) 图片地址', () => {
    expect(isUploadPath('/uploads/2026/12/abcdef0123456789.png')).toBe(true)
    expect(isUploadPath('/uploads/../secret.png')).toBe(false)
    expect(isImageUrl('/uploads/2026/12/a.webp')).toBe(true)
    expect(isImageUrl('https://cdn.example.com/a.jpg')).toBe(true)
  })

  it('拒绝 data: 与非法协议', () => {
    expect(isImageUrl('data:image/svg+xml;base64,AAAA')).toBe(false)
    expect(isImageUrl('javascript:alert(1)')).toBe(false)
    expect(isImageUrl('')).toBe(false)
  })

  it('接受在内置默认图标目录下的 svg 路径', () => {
    expect(isDefaultIconPath('/defaults/tool-icons/ai-chat.svg')).toBe(true)
    expect(isDefaultIconPath('/defaults/tool-icons/AI.svg')).toBe(false)
    expect(isDefaultIconPath('/defaults/tool-icons/../secret.svg')).toBe(false)
    expect(isDefaultIconPath('/defaults/tool-icons/a.png')).toBe(false)
    expect(isImageUrl('/defaults/tool-icons/coding.svg')).toBe(true)
    expect(isImageUrl('/defaults/other/coding.svg')).toBe(false)
  })
})

describe('parseTags', () => {
  it('支持中英文逗号与换行分隔并去重', () => {
    expect(parseTags('AI, 写作，AI\n开源, ,  ')).toEqual(['AI', '写作', '开源'])
    expect(parseTags('')).toEqual([])
  })
})

describe('SLUG_PATTERN', () => {
  it('只允许小写字母、数字与单个连字符连接', () => {
    expect(SLUG_PATTERN.test('best-ai-tools')).toBe(true)
    expect(SLUG_PATTERN.test('a1')).toBe(true)
    expect(SLUG_PATTERN.test('-abc')).toBe(false)
    expect(SLUG_PATTERN.test('abc-')).toBe(false)
    expect(SLUG_PATTERN.test('Abc')).toBe(false)
    expect(SLUG_PATTERN.test('a--b')).toBe(false)
    expect(SLUG_PATTERN.test('a_b')).toBe(false)
  })
})

describe('slugifyAscii', () => {
  it('由标题生成 ASCII slug', () => {
    expect(slugifyAscii('Best AI Tools 2026!')).toBe('best-ai-tools-2026')
    expect(slugifyAscii('  Hello---World  ')).toBe('hello-world')
  })

  it('过滤非 ASCII 字符，纯中文返回空串', () => {
    expect(slugifyAscii('纯中文标题')).toBe('')
    expect(slugifyAscii('中文 English 混排')).toBe('english')
  })
})
