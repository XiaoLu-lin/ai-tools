import { Save } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { adminSettingsApi } from '@/api-services'
import { Button, LoadError, Spinner, toast } from '@/components'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { AboutCard, BasicInfoCard, FooterCard, HeroCard, SettingsSkeleton } from './components'
import {
  MAX_LINKS,
  fromSettings,
  newLinkKey,
  serialize,
  toSettings,
  validate,
  type LinkRow,
  type ScalarField,
  type ScalarFormField,
  type SettingsErrors,
  type SettingsForm,
} from './lib/settings'

export function AdminSettingsPage() {
  useDocumentTitle('站点设置 · 管理后台')

  const state = useAsyncData(async () => {
    const res = await adminSettingsApi.get()
    const data = res.data.data
    if (!data) throw new Error('数据为空')
    return data
  }, [])

  const [form, setForm] = useState<SettingsForm | null>(null)
  const [baseline, setBaseline] = useState('')
  const [errors, setErrors] = useState<SettingsErrors>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!state.data) return
    const next = fromSettings(state.data)
    setForm(next)
    setBaseline(serialize(next))
    setErrors({})
  }, [state.data])

  const dirty = form !== null && serialize(form) !== baseline

  useEffect(() => {
    if (!dirty) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  function clearError(key: keyof SettingsErrors) {
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  function updateField(key: ScalarFormField, value: string) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev))
    if (key !== 'iconUrl') clearError(key as ScalarField)
  }

  function updateLink(key: string, patch: Partial<Pick<LinkRow, 'label' | 'url'>>) {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            links: prev.links.map((link) => (link.key === key ? { ...link, ...patch } : link)),
          }
        : prev,
    )
    setErrors((prev) => {
      const current = prev.links?.[key]
      if (!current) return prev
      const nextCurrent = { ...current }
      if ('label' in patch) delete nextCurrent.label
      if ('url' in patch) delete nextCurrent.url
      const nextLinks = { ...prev.links }
      if (nextCurrent.label || nextCurrent.url) nextLinks[key] = nextCurrent
      else delete nextLinks[key]
      const next = { ...prev }
      if (Object.keys(nextLinks).length > 0) next.links = nextLinks
      else delete next.links
      return next
    })
  }

  function addLink() {
    if (!form || form.links.length >= MAX_LINKS) return
    setForm((prev) =>
      prev ? { ...prev, links: [...prev.links, { key: newLinkKey(), label: '', url: '' }] } : prev,
    )
    clearError('linksCount')
  }

  function removeLink(key: string) {
    setForm((prev) =>
      prev ? { ...prev, links: prev.links.filter((link) => link.key !== key) } : prev,
    )
  }

  function handleUndo() {
    if (!baseline) return
    setForm(fromSettings(JSON.parse(baseline) as Htools.SiteSettings))
    setErrors({})
    toast('已恢复为上次保存的内容')
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form) return
    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      toast.error('请检查表单中标红的字段')
      return
    }
    setSaving(true)
    try {
      const res = await adminSettingsApi.save(toSettings(form))
      const saved = res.data.data
      if (saved) {
        const next = fromSettings(saved)
        setForm(next)
        setBaseline(serialize(next))
        setErrors({})
        toast.success('站点设置已保存')
      }
    } catch {
      // 请求层已弹错误提示
    } finally {
      setSaving(false)
    }
  }

  if (state.error) {
    return (
      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
        <LoadError className="flex flex-1 flex-col justify-center" onRetry={state.reload} />
      </div>
    )
  }

  if (!form) {
    return <SettingsSkeleton />
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSave} noValidate>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-foreground">站点设置</h1>
            <p className="mt-1 text-xs text-text-2">
              站点名称、首页首屏、关于页内容与页脚信息，保存后立即在前台生效。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" disabled={!dirty || saving} onClick={handleUndo}>
              撤销修改
            </Button>
            <Button type="submit" disabled={!dirty || saving}>
              {saving ? (
                <Spinner className="size-3.5" />
              ) : (
                <Save className="size-3.5" aria-hidden="true" />
              )}
              {saving ? '保存中…' : '保存设置'}
            </Button>
          </div>
        </div>

        <div className="relative mt-5 min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
          <div className="flex flex-col gap-4 pb-1">
            <BasicInfoCard form={form} errors={errors} onFieldChange={updateField} />
            <HeroCard form={form} errors={errors} onFieldChange={updateField} />
            <AboutCard form={form} errors={errors} onFieldChange={updateField} />
            <FooterCard
              form={form}
              errors={errors}
              onFieldChange={updateField}
              onLinkChange={updateLink}
              onAddLink={addLink}
              onRemoveLink={removeLink}
            />
          </div>
        </div>
      </form>
    </div>
  )
}
