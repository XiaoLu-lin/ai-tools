import { request } from '@/utils/request'

export interface ToolsQueryParams {
  page?: number
  limit?: number
  category?: string
  featured?: '1' | '0' | ''
  q?: string
  sort?: 'created' | 'name'
}

export function getSiteSettings() {
  return request.get<GlobalResponse<Htools.SiteSettings>>('/api/site-settings', undefined, {
    showMessage: false,
    cacheRequestFn: 'return',
  })
}

export function getCategories(options: { showMessage?: boolean } = {}) {
  return request.get<GlobalResponse<Htools.PublicCategory[]>>('/api/categories', undefined, {
    showMessage: options.showMessage,
    cacheRequestFn: 'return',
  })
}

export function getTools(params: ToolsQueryParams = {}) {
  return request.get<GlobalResponse<Htools.ToolsPage>>('/api/tools', { query: params })
}

export function getTool(id: string) {
  return request.get<GlobalResponse<Htools.ToolDetail>>(`/api/tools/${encodeURIComponent(id)}`)
}
