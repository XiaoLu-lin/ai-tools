import { request } from '@/utils/request'
import type { ToolsQueryParams } from './public'

export function list(params: ToolsQueryParams = {}) {
  return request.get<GlobalResponse<Htools.ToolsPage>>('/api/admin/tools', { query: params })
}

export function create(input: Htools.ToolInput) {
  return request.post<GlobalResponse<{ tool: Htools.Tool }>>(
    '/api/admin/tools',
    { data: input },
    { cacheRequest: false },
  )
}

export function update(id: string, input: Htools.ToolInput) {
  return request.put<GlobalResponse<{ tool: Htools.Tool }>>(
    `/api/admin/tools/${encodeURIComponent(id)}`,
    { data: input },
    { cacheRequest: false },
  )
}

export function remove(id: string) {
  return request.delete<GlobalResponse<{ id: string }>>(
    `/api/admin/tools/${encodeURIComponent(id)}`,
    undefined,
    { cacheRequest: false },
  )
}
