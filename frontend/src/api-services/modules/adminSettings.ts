import { request } from '@/utils/request'

export function get() {
  return request.get<GlobalResponse<Htools.SiteSettings>>('/api/admin/site-settings')
}

export function save(settings: Htools.SiteSettings) {
  return request.put<GlobalResponse<Htools.SiteSettings>>(
    '/api/admin/site-settings',
    { data: settings },
    { cacheRequest: false },
  )
}
