import { request } from '@/utils/request'

export interface VisitRecordsParams {
  date?: string
  page?: number
  limit?: number
  device?: string
  source?: string
  q?: string
}

export function getOverview(range: Htools.VisitRange) {
  return request.get<GlobalResponse<Htools.VisitOverview>>('/api/admin/visits/overview', {
    query: { range },
  })
}

export function getRecords(params: VisitRecordsParams = {}) {
  return request.get<GlobalResponse<Htools.VisitRecordsPage>>('/api/admin/visits/records', {
    query: params,
  })
}

export function getStats(range: Htools.VisitRange) {
  return request.get<GlobalResponse<Htools.VisitStats>>('/api/admin/visits/stats', {
    query: { range },
  })
}
