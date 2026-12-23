import { request } from '@/utils/request'

export function list() {
  return request.get<GlobalResponse<{ items: Htools.AdminCategory[] }>>('/api/admin/categories')
}

export function save(payload: Htools.CategoryPutInput) {
  return request.put<GlobalResponse<{ items: Htools.AdminCategory[] }>>(
    '/api/admin/categories',
    { data: payload },
    { cacheRequest: false },
  )
}
