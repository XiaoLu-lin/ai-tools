import { request } from '@/utils/request'

/** 上传图片（multipart 字段名 file）。FormData 直接作为 data 传入，不走 objToFormData。 */
export function uploadImage(file: File) {
  const form = new FormData()
  form.append('file', file)
  return request.post<GlobalResponse<Htools.UploadResult>>(
    '/api/admin/uploads',
    { data: form },
    { cacheRequest: false },
  )
}
