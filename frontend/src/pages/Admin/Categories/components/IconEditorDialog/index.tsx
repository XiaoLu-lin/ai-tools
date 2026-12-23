import { Image as ImageIcon, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Button,
  CategoryIcon,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  ImageUpload,
  Input,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@/components'
import { CATEGORY_ICON_NAMES, resolveCategoryIconComponent } from '@/lib/icon-map'
import { cn } from '@/lib/utils'
import { isImageUrl } from '@/lib/validation'
import { displayLabelOf, type DraftItem } from '../../lib/categories'

interface IconEditorDialogProps {
  item: DraftItem
  onClose: () => void
  onSave: (iconType: Htools.CategoryIconType, iconValue: string) => void
}

/** 分类图标设置弹窗：默认图标 / 图标库 / 图片 / SVG。 */
export function IconEditorDialog({ item, onClose, onSave }: IconEditorDialogProps) {
  const [tab, setTab] = useState<Htools.CategoryIconType>(item.iconType)
  const [lucide, setLucide] = useState(item.iconType === 'lucide' ? item.iconValue : '')
  const [image, setImage] = useState(item.iconType === 'image' ? item.iconValue : '')
  const [svg, setSvg] = useState(item.iconType === 'svg' ? item.iconValue : '')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  const filteredIcons = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return keyword
      ? CATEGORY_ICON_NAMES.filter((name) => name.includes(keyword))
      : CATEGORY_ICON_NAMES
  }, [search])

  function handleConfirm() {
    if (tab === 'default') {
      onSave('default', '')
      return
    }
    if (tab === 'lucide') {
      if (!lucide) {
        setError('请从图标库中选择一个图标')
        return
      }
      onSave('lucide', lucide)
      return
    }
    if (tab === 'image') {
      const value = image.trim()
      if (!value) {
        setError('请上传图片或填写图片地址')
        return
      }
      if (!isImageUrl(value)) {
        setError('图片地址需为 http(s) 链接或站内上传地址')
        return
      }
      onSave('image', value)
      return
    }
    const value = svg.trim()
    if (!value) {
      setError('请粘贴 SVG 代码')
      return
    }
    if (!/<svg[\s>]/i.test(value)) {
      setError('内容需为完整的 SVG 代码（包含 <svg> 标签）')
      return
    }
    onSave('svg', value)
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>设置「{displayLabelOf(item)}」的图标</DialogTitle>
          <DialogDescription>
            可选择默认图标、图标库、图片地址或自定义 SVG，保存更改后生效。
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={tab}
          onValueChange={(value) => {
            setTab(value as Htools.CategoryIconType)
            setError('')
          }}
        >
          <TabsList className="w-full">
            <TabsTrigger value="default" className="flex-1">
              默认
            </TabsTrigger>
            <TabsTrigger value="lucide" className="flex-1">
              图标库
            </TabsTrigger>
            <TabsTrigger value="image" className="flex-1">
              图片
            </TabsTrigger>
            <TabsTrigger value="svg" className="flex-1">
              SVG
            </TabsTrigger>
          </TabsList>

          <TabsContent value="default">
            <div className="flex items-center gap-3 rounded-md border border-border p-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-ring">
                <CategoryIcon
                  icon={{ type: 'lucide', value: item.defaultIcon || 'tags' }}
                  className="size-6"
                />
              </div>
              <div className="text-xs leading-relaxed text-text-2">
                <p className="font-medium text-foreground">使用默认图标</p>
                <p className="mt-0.5">
                  默认图标：{item.defaultIcon || 'tags'}
                  {item.isCustom ? '（自定义分类默认为 tags）' : ''}
                </p>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="lucide">
            <div className="flex flex-col gap-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-text-3"
                  aria-hidden="true"
                />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索图标名称，如 bot、code、chart…"
                  aria-label="搜索图标"
                  className="h-8 pr-3 pl-8 text-xs"
                />
              </div>
              <div className="grid max-h-64 grid-cols-6 gap-1.5 overflow-y-auto rounded-md border border-border p-2 [scrollbar-width:thin] sm:grid-cols-8">
                {filteredIcons.map((name) => {
                  const Icon = resolveCategoryIconComponent(name)
                  const active = lucide === name
                  return (
                    <button
                      key={name}
                      type="button"
                      title={name}
                      aria-label={name}
                      aria-pressed={active}
                      onClick={() => {
                        setLucide(name)
                        setError('')
                      }}
                      className={cn(
                        'flex aspect-square cursor-pointer items-center justify-center rounded-md border transition-colors',
                        active
                          ? 'border-primary bg-primary/10 text-ring'
                          : 'border-transparent text-text-2 hover:bg-muted hover:text-foreground',
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </button>
                  )
                })}
                {filteredIcons.length === 0 && (
                  <p className="col-span-full py-6 text-center text-xs text-text-3">
                    没有匹配的图标
                  </p>
                )}
              </div>
              <p className="text-xs text-text-3">已选择：{lucide || '未选择'}</p>
            </div>
          </TabsContent>

          <TabsContent value="image">
            <div className="flex flex-col gap-3">
              <ImageUpload
                value={image}
                onChange={(url) => {
                  setImage(url)
                  setError('')
                }}
                hint="支持 PNG / JPG / WebP / GIF / ICO，上传后自动回填地址。"
              />
              <Field
                label="或填写图片地址"
                htmlFor="category-icon-image-url"
                hint="支持 http(s) 外链或站内 /uploads/… 地址"
              >
                <Input
                  id="category-icon-image-url"
                  value={image}
                  placeholder="https://... 或 /uploads/..."
                  onChange={(e) => {
                    setImage(e.target.value)
                    setError('')
                  }}
                />
              </Field>
            </div>
          </TabsContent>

          <TabsContent value="svg">
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
                  {svg.trim() ? (
                    <img
                      src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`}
                      alt="SVG 预览"
                      className="size-8"
                    />
                  ) : (
                    <ImageIcon className="size-5 text-text-3" aria-hidden="true" />
                  )}
                </div>
                <Textarea
                  rows={6}
                  value={svg}
                  placeholder={'<svg viewBox="0 0 24 24" ...>...</svg>'}
                  aria-label="SVG 代码"
                  className="flex-1 font-mono text-xs"
                  onChange={(e) => {
                    setSvg(e.target.value)
                    setError('')
                  }}
                />
              </div>
              <p className="text-xs leading-relaxed text-text-3">
                粘贴完整的 SVG 代码；保存时后端会按白名单净化，移除脚本、事件属性与外链引用。
              </p>
            </div>
          </TabsContent>
        </Tabs>

        {error && (
          <p className="text-xs text-destructive" role="alert">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button type="button" onClick={handleConfirm}>
            确定
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
