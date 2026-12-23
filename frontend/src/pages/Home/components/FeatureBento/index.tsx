import { ArrowRight, ArrowUpRight, Moon, Search, Sun } from 'lucide-react'
import { useMemo } from 'react'
import { CategoryIcon } from '@/components'
import { useCategories } from '@/hooks/useCategories'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { useShowcaseStep } from '../../lib/useShowcaseStep'

interface DemoItem {
  name: string
  label: string
  icon: { type: string; value: string } | null
}

const FALLBACK_ITEMS: DemoItem[] = [
  { name: 'Notion AI', label: '效率工具', icon: { type: 'lucide', value: 'tags' } },
  { name: 'Cursor', label: '开发者工具', icon: { type: 'lucide', value: 'terminal' } },
  { name: 'Vercel', label: '部署服务', icon: { type: 'lucide', value: 'cloud' } },
  { name: 'ChatGPT', label: 'AI 工具', icon: { type: 'lucide', value: 'bot' } },
]

const FALLBACK_CATEGORIES: Htools.PublicCategory[] = [
  { slug: 'ai', label: 'AI 工具', icon: { type: 'lucide', value: 'bot' }, count: 4 },
  { slug: 'dev', label: '开发者工具', icon: { type: 'lucide', value: 'terminal' }, count: 3 },
  { slug: 'productivity', label: '效率工具', icon: { type: 'lucide', value: 'tags' }, count: 3 },
  { slug: 'design', label: '设计工具', icon: { type: 'lucide', value: 'palette' }, count: 2 },
]

/* ---------- 目录浏览演示 ---------- */

function DirectoryMock({ items }: { items: DemoItem[] }) {
  const rows = items.slice(0, 4)
  const step = useShowcaseStep(rows.length, 1500)

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card text-left shadow-sm">
      <div className="flex items-center justify-between border-b border-border bg-muted/60 px-3 py-2">
        <span className="text-[11px] font-medium text-text-2">全部工具</span>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-text-3">
          {rows.length} 个分类项
        </span>
      </div>
      <div className="space-y-1 p-1.5">
        {rows.map((row, index) => {
          const active = index === step
          return (
            <div
              key={row.name}
              className={cn(
                'flex items-center gap-2.5 rounded-md px-2 py-1.5 transition-all duration-300',
                active && 'bg-muted/80 ring-1 ring-ring/25',
              )}
            >
              <span
                className={cn(
                  'flex size-6 shrink-0 items-center justify-center rounded-md transition-colors duration-300',
                  active
                    ? 'bg-gradient-to-br from-[#2f6fb5] to-[#7c5cff] text-white'
                    : 'bg-muted text-ring',
                )}
              >
                <CategoryIcon icon={row.icon} className="size-3.5" />
              </span>
              <span
                className={cn(
                  'min-w-0 flex-1 truncate text-xs transition-colors duration-300',
                  active ? 'font-medium text-foreground' : 'text-text-2',
                )}
              >
                {row.name}
              </span>
              <span className="shrink-0 rounded-sm bg-muted px-1.5 py-px text-[10px] text-text-3">
                {row.label}
              </span>
              <ArrowUpRight
                className={cn(
                  'size-3 shrink-0 text-ring transition-opacity duration-300',
                  active ? 'opacity-100' : 'opacity-0',
                )}
                aria-hidden="true"
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- 快捷搜索演示 ---------- */

interface SearchFrame {
  query: string
  result: DemoItem | null
}

function buildSearchFrames(items: DemoItem[]): SearchFrame[] {
  const frames: SearchFrame[] = [{ query: '', result: null }]
  for (const item of items.slice(0, 2)) {
    for (let index = 1; index <= item.name.length; index += 1) {
      frames.push({ query: item.name.slice(0, index), result: null })
    }
    frames.push({ query: item.name, result: item })
    frames.push({ query: item.name, result: item })
    frames.push({ query: '', result: null })
  }
  return frames
}

function SearchMock({ items }: { items: DemoItem[] }) {
  const frames = useMemo(() => buildSearchFrames(items), [items])
  const step = useShowcaseStep(frames.length, 320)
  const frame = frames[step] ?? frames[0]

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-left shadow-sm">
        <Search className="size-3.5 shrink-0 text-text-3" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-xs text-foreground">
          {frame.query ? (
            frame.query
          ) : (
            <span className="text-text-3">搜索工具名称、简介或标签…</span>
          )}
          <span
            className="home-caret-blink ml-0.5 inline-block h-3.5 w-px translate-y-0.5 bg-ring"
            aria-hidden="true"
          />
        </span>
        <span className="hidden shrink-0 items-center gap-0.5 sm:flex" aria-hidden="true">
          <kbd className="rounded border border-border bg-muted px-1 font-sans text-[10px] leading-4 text-text-3">
            Ctrl
          </kbd>
          <kbd className="rounded border border-border bg-muted px-1 font-sans text-[10px] leading-4 text-text-3">
            K
          </kbd>
        </span>
      </div>

      {frame.result ? (
        <div className="flex items-center gap-2.5 rounded-lg border border-ring/25 bg-card px-3 py-2 shadow-sm">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#2f6fb5] to-[#7c5cff] text-white">
            <CategoryIcon icon={frame.result.icon} className="size-3.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium text-foreground">
              {frame.result.name}
            </span>
            <span className="block truncate text-[10.5px] text-text-3">
              {frame.result.label} · 回车打开详情
            </span>
          </span>
          <ArrowRight className="size-3.5 shrink-0 text-ring" aria-hidden="true" />
        </div>
      ) : frame.query ? (
        <div className="space-y-1.5 rounded-lg border border-border bg-card px-3 py-2.5">
          <div className="h-2.5 w-1/3 animate-pulse rounded bg-muted" />
          <div className="h-2 w-2/3 animate-pulse rounded bg-muted" />
        </div>
      ) : (
        <p className="px-1 text-[11px] text-text-3">输入关键词，实时匹配工具名称、简介与标签</p>
      )}
    </div>
  )
}

/* ---------- 分类筛选演示 ---------- */

function CategoryMock({ categories }: { categories: Htools.PublicCategory[] }) {
  const pool = (categories.length > 0 ? categories : FALLBACK_CATEGORIES).slice(0, 6)
  const step = useShowcaseStep(pool.length, 1300)

  return (
    <div className="flex flex-wrap items-center gap-2">
      {pool.map((item, index) => {
        const active = index === step
        return (
          <span
            key={item.slug}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] transition-all duration-300',
              active
                ? 'border-transparent bg-primary font-medium text-primary-foreground shadow-sm'
                : 'border-border bg-card text-text-2',
            )}
          >
            <CategoryIcon icon={item.icon} className="size-3.5" />
            {item.label}
            <span className={cn('text-[10px]', active ? 'opacity-70' : 'text-text-3')}>
              {item.count}
            </span>
          </span>
        )
      })}
    </div>
  )
}

/* ---------- 深色模式演示 ---------- */

function ThemeMock() {
  const step = useShowcaseStep(2, 2400)
  const dark = step === 1

  return (
    <div
      className={cn(
        'rounded-lg border p-3 transition-colors duration-500',
        dark ? 'border-[#2a2f38] bg-[#12151b]' : 'border-border bg-background',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded-md transition-colors duration-500',
              dark ? 'bg-[#22262e] text-[#6b9bd2]' : 'bg-muted text-ring',
            )}
          >
            <CategoryIcon icon={{ type: 'lucide', value: 'bot' }} className="size-3.5" />
          </span>
          <div className="flex-1 space-y-1.5">
            <span
              className={cn(
                'block h-1.5 w-2/3 rounded-full transition-colors duration-500',
                dark ? 'bg-[#343a45]' : 'bg-secondary',
              )}
            />
            <span
              className={cn(
                'block h-1.5 w-2/5 rounded-full transition-colors duration-500',
                dark ? 'bg-[#2a2f38]' : 'bg-muted',
              )}
            />
          </div>
        </div>
        <span
          className={cn(
            'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full px-0.5 transition-colors duration-500',
            dark ? 'bg-[#3b82f6]' : 'bg-secondary',
          )}
        >
          <span
            className={cn(
              'flex size-4 items-center justify-center rounded-full bg-white shadow transition-transform duration-300',
              dark ? 'translate-x-4' : 'translate-x-0',
            )}
          >
            {dark ? (
              <Moon className="size-2.5 text-[#3b82f6]" aria-hidden="true" />
            ) : (
              <Sun className="size-2.5 text-amber-500" aria-hidden="true" />
            )}
          </span>
        </span>
      </div>
      <div className="mt-3 flex gap-1.5">
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            className={cn(
              'h-7 flex-1 rounded-md transition-colors duration-500',
              dark ? 'bg-[#1c2027]' : 'bg-muted',
            )}
          />
        ))}
      </div>
    </div>
  )
}

/* ---------- 区块本体 ---------- */

interface FeatureBentoProps {
  tools: Htools.Tool[]
  categories: Htools.PublicCategory[]
}

/** 功能亮点 Bento：四张卡片各带一个循环播放的界面演示动效。 */
export function FeatureBento({ tools, categories }: FeatureBentoProps) {
  const { bySlug, labelOf } = useCategories()

  const demoItems = useMemo<DemoItem[]>(() => {
    if (tools.length === 0) return FALLBACK_ITEMS
    return tools.slice(0, 4).map((tool) => ({
      name: tool.name,
      label: labelOf(tool.category),
      icon: bySlug(tool.category)?.icon ?? { type: 'lucide', value: 'tags' },
    }))
  }, [tools, bySlug, labelOf])

  const cards = [
    {
      tag: '目录',
      title: '精选工具库',
      description:
        '人工整理的工具条目，每款都配有清晰的分类、标签与简介，点击卡片直达详情。',
      visual: <DirectoryMock items={demoItems} />,
    },
    {
      tag: '搜索',
      title: '快捷搜索',
      description:
        '按 Ctrl+K 随时唤起搜索面板，工具名称、简介与标签实时匹配，方向键选择、回车打开。',
      visual: <SearchMock items={demoItems} />,
    },
    {
      tag: '分类',
      title: '清晰的分类与图标',
      description:
        '每个分类都有可辨识的图标和工具数量，在工具导航页一键筛选，快速缩小范围。',
      visual: <CategoryMock categories={categories} />,
    },
    {
      tag: '主题',
      title: '深色模式',
      description: '浅色与深色主题可随时切换并记住你的选择，白天夜里都看得舒服。',
      visual: <ThemeMock />,
    },
  ]

  return (
    <section className={cn(PAGE_WIDTH, 'mt-16 sm:mt-20')}>
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          一个站点，覆盖发现、筛选与搜索
        </h2>
        <svg
          aria-hidden="true"
          className="mx-auto mt-2 h-3.5 w-40 text-[#7c5cff]/60"
          viewBox="0 0 316 22"
          fill="none"
        >
          <path
            d="M5 12C56 4 108 3 160 7s104 8 151 2"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="4"
          />
          <path
            d="M46 18c42-5 86-5 130-2s84 4 124-2"
            opacity="0.5"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2.5"
          />
        </svg>
        <p className="mt-3 text-sm leading-relaxed text-text-2">
          把分散的工具信息整理成可以持续浏览、随手检索的目录。
        </p>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {cards.map((card) => (
          <article
            key={card.title}
            className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 transition-all duration-200 hover:border-ring/30 hover:shadow-md sm:p-6"
          >
            <div>
              <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-ring">
                {card.tag}
              </span>
              <h3 className="mt-2.5 text-base font-semibold text-foreground">{card.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-text-2">{card.description}</p>
            </div>
            <div className="mt-auto rounded-xl border border-border bg-muted/40 p-3">
              {card.visual}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
