import { Code2, Palette, Zap, type LucideIcon } from 'lucide-react'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'

interface Audience {
  icon: LucideIcon
  title: string
  description: string
  gradient: string
}

const AUDIENCES: Audience[] = [
  {
    icon: Code2,
    title: '独立开发者',
    description: '快速找到能直接上手的基础设施、开发工具与 AI 服务，把时间花在真正重要的构建上。',
    gradient: 'from-[#2f6fb5] to-[#7c5cff]',
  },
  {
    icon: Palette,
    title: '产品与设计',
    description: '从绘图、写作到演示与协作，按场景发现趁手工具，让一个好想法更快落地。',
    gradient: 'from-[#0ea5e9] to-[#6366f1]',
  },
  {
    icon: Zap,
    title: '效率探索者',
    description: '编辑精选与最新收录持续更新，配合快捷搜索，随时发现下一款提升效率的心头好。',
    gradient: 'from-[#8b5cf6] to-[#d946ef]',
  },
]

/** 首页受众区块：面向三类人群的介绍卡片。 */
export function AudienceSection() {
  return (
    <section className={cn(PAGE_WIDTH, 'mt-16 sm:mt-20')}>
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          为发现好工具的人而建
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-text-2">
          不管你在找趁手的工具、寻找灵感，还是想持续关注新东西，这里都有入口。
        </p>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {AUDIENCES.map((audience) => (
          <article
            key={audience.title}
            className="rounded-2xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-ring/30 hover:shadow-md"
          >
            <span
              className={cn(
                'flex size-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm',
                audience.gradient,
              )}
            >
              <audience.icon className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-base font-semibold text-foreground">{audience.title}</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-text-2">{audience.description}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
