import { isHttpUrl, isImageUrl, parseTags } from '@/lib/validation'

export interface CategoryOption {
  slug: string
  label: string
}

export interface FormState {
  name: string
  description: string
  url: string
  demoUrl: string
  image: string
  category: string
  tagsText: string
  githubLanguage: string
  githubLicense: string
  featured: boolean
  content: string
}

export type FormErrors = Partial<
  Record<
    | 'name'
    | 'description'
    | 'url'
    | 'demoUrl'
    | 'image'
    | 'category'
    | 'tags'
    | 'githubLanguage'
    | 'githubLicense'
    | 'content',
    string
  >
>

export const CONTENT_MAX_LENGTH = 50000

export const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  url: '',
  demoUrl: '',
  image: '',
  category: '',
  tagsText: '',
  githubLanguage: '',
  githubLicense: '',
  featured: false,
  content: '',
}

export function fromTool(tool: Htools.Tool): FormState {
  return {
    name: tool.name,
    description: tool.description,
    url: tool.url,
    demoUrl: tool.demoUrl,
    image: tool.image,
    category: tool.category,
    tagsText: tool.tags.join(', '),
    githubLanguage: tool.githubLanguage,
    githubLicense: tool.githubLicense,
    featured: tool.featured,
    content: tool.content ?? '',
  }
}

export interface MarkdownSnippet {
  label: string
  title: string
  mode: 'wrap' | 'block'
  before: string
  after?: string
  placeholder?: string
}

export const MARKDOWN_SNIPPETS: MarkdownSnippet[] = [
  { label: '标题', title: '插入二级标题', mode: 'block', before: '## 标题' },
  { label: '加粗', title: '加粗选中文字', mode: 'wrap', before: '**', after: '**', placeholder: '加粗文字' },
  { label: '列表', title: '插入无序列表', mode: 'block', before: '- 列表项' },
  { label: '引用', title: '插入引用', mode: 'block', before: '> 引用内容' },
  { label: '代码块', title: '插入代码块', mode: 'block', before: '```\n代码\n```' },
  { label: '链接', title: '插入链接', mode: 'wrap', before: '[', after: '](https://)', placeholder: '链接文字' },
  {
    label: '表格',
    title: '插入表格',
    mode: 'block',
    before: '| 列 1 | 列 2 |\n| --- | --- |\n| 内容 | 内容 |',
  },
  { label: '分割线', title: '插入分割线', mode: 'block', before: '---' },
]

export function validate(form: FormState): FormErrors {
  const errors: FormErrors = {}
  const name = form.name.trim()
  if (!name) errors.name = '请输入工具名称'
  else if (name.length > 80) errors.name = '工具名称不能超过 80 个字符'

  const description = form.description.trim()
  if (!description) errors.description = '请输入工具简介'
  else if (description.length > 500) errors.description = '简介不能超过 500 个字符'

  const url = form.url.trim()
  if (!url) errors.url = '请填写链接'
  else if (url.length > 500) errors.url = '链接不能超过 500 个字符'
  else if (!isHttpUrl(url)) errors.url = '链接必须以 http:// 或 https:// 开头且格式正确'

  const demoUrl = form.demoUrl.trim()
  if (demoUrl.length > 500) errors.demoUrl = '链接不能超过 500 个字符'
  else if (demoUrl && !isHttpUrl(demoUrl)) errors.demoUrl = '链接必须以 http:// 或 https:// 开头且格式正确'

  const image = form.image.trim()
  if (image.length > 500) errors.image = '图片地址不能超过 500 个字符'
  else if (image && !isImageUrl(image)) errors.image = '图片地址需为 http(s) 链接或站内图片地址'

  if (!form.category) errors.category = '请选择分类'

  const tags = parseTags(form.tagsText)
  if (tags.length > 8) errors.tags = '标签最多 8 个'
  else if (tags.some((tag) => tag.length > 24)) errors.tags = '单个标签不能超过 24 个字符'

  if (form.githubLanguage.trim().length > 40) errors.githubLanguage = '开发语言不能超过 40 个字符'
  if (form.githubLicense.trim().length > 40) errors.githubLicense = '开源协议不能超过 40 个字符'

  if (form.content.length > CONTENT_MAX_LENGTH) {
    errors.content = `详细介绍不能超过 ${CONTENT_MAX_LENGTH} 个字符`
  }
  return errors
}

export function toToolPayload(form: FormState): Htools.ToolInput {
  return {
    name: form.name.trim(),
    description: form.description.trim(),
    url: form.url.trim(),
    demoUrl: form.demoUrl.trim(),
    image: form.image.trim(),
    category: form.category,
    tags: parseTags(form.tagsText),
    githubLanguage: form.githubLanguage.trim(),
    githubLicense: form.githubLicense.trim(),
    featured: form.featured,
    content: form.content,
  }
}

/** 按选区把 Markdown 片段插入正文，并返回插入后的内容与新选区。 */
export function insertMarkdownSnippet(
  value: string,
  start: number,
  end: number,
  snippet: MarkdownSnippet,
): { next: string; selectStart: number; selectEnd: number } {
  if (snippet.mode === 'wrap') {
    const lineStart = value.lastIndexOf('\n', start - 1) + 1
    const beforeCursor = value.slice(lineStart, start)
    const needsBreak = /^(\||#{1,6}\s|>\s?|[-*+]\s|\d+\.\s)/.test(beforeCursor)
    const leadingBreak = needsBreak ? '\n' : ''
    const selected = value.slice(start, end) || snippet.placeholder || '文本'
    const next =
      value.slice(0, start) +
      leadingBreak +
      snippet.before +
      selected +
      (snippet.after ?? '') +
      value.slice(end)
    const selectStart = start + leadingBreak.length + snippet.before.length
    return { next, selectStart, selectEnd: selectStart + selected.length }
  }
  const leadingBreak = start > 0 && value[start - 1] !== '\n' ? '\n' : ''
  const inserted = leadingBreak + snippet.before
  const next = value.slice(0, start) + inserted + value.slice(end)
  const selectStart = start + inserted.length
  return { next, selectStart, selectEnd: selectStart }
}
