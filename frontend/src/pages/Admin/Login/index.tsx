import { ArrowLeft, Lock } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button, Card, Label, PasswordInput, Spinner, ThemeToggle, toast } from '@/components'
import { useAuth } from '@/hooks/useAuth'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { getErrorMessage } from '@/utils/request'

function resolveTarget(from: unknown): string {
  return typeof from === 'string' &&
    from.startsWith('/admin') &&
    !from.startsWith('/admin/login')
    ? from
    : '/admin/tools'
}

export function AdminLoginPage() {
  useDocumentTitle('登录 · 管理后台')
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!password) {
      setError('请输入密码')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await signIn(password)
      toast.success('登录成功')
      const from = (location.state as { from?: unknown } | null)?.from
      navigate(resolveTarget(from), { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, '登录失败，请稍后重试'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-full flex-col items-center justify-center px-4 py-12">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-sm p-6 sm:p-7">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#2f6fb5] to-[#7c5cff] text-white shadow-sm">
            <Lock className="size-5" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-semibold text-foreground">管理后台</h1>
          <p className="text-xs text-text-2">请输入管理员密码登录</p>
        </div>

        <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="admin-password">管理员密码</Label>
            <PasswordInput
              id="admin-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                if (error) setError('')
              }}
              placeholder="请输入密码"
              aria-label="管理员密码"
              autoFocus
              autoComplete="current-password"
              maxLength={200}
              disabled={submitting}
              aria-invalid={Boolean(error) || undefined}
            />
            {error && (
              <p className="text-xs text-destructive" role="alert">
                {error}
              </p>
            )}
          </div>
          <Button type="submit" className="h-9 w-full" disabled={submitting}>
            {submitting && <Spinner className="size-3.5" />}
            {submitting ? '登录中…' : '登录'}
          </Button>
        </form>

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs text-text-3 transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            返回首页
          </Link>
        </div>
      </Card>
    </div>
  )
}
