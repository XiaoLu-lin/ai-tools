export interface DefaultToolIcon {
  slug: string
  label: string
  src: string
}

/** 后台表单可选的内置默认图标，文件位于 public/defaults/tool-icons/。 */
export const DEFAULT_TOOL_ICONS: DefaultToolIcon[] = [
  { slug: 'ai-chat', label: 'AI 对话', src: '/defaults/tool-icons/ai-chat.svg' },
  { slug: 'writing', label: '写作创作', src: '/defaults/tool-icons/writing.svg' },
  { slug: 'coding', label: '编程开发', src: '/defaults/tool-icons/coding.svg' },
  { slug: 'design', label: '图像设计', src: '/defaults/tool-icons/design.svg' },
  { slug: 'search', label: '搜索问答', src: '/defaults/tool-icons/search.svg' },
  { slug: 'productivity', label: '效率办公', src: '/defaults/tool-icons/productivity.svg' },
  { slug: 'deploy', label: '部署托管', src: '/defaults/tool-icons/deploy.svg' },
  { slug: 'docs', label: '文档笔记', src: '/defaults/tool-icons/docs.svg' },
  { slug: 'data', label: '数据分析', src: '/defaults/tool-icons/data.svg' },
  { slug: 'media', label: '影音媒体', src: '/defaults/tool-icons/media.svg' },
  { slug: 'translate', label: '语言翻译', src: '/defaults/tool-icons/translate.svg' },
  { slug: 'security', label: '安全工具', src: '/defaults/tool-icons/security.svg' },
]
