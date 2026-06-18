import { client } from './client';

export const createAdminContent = async (payload: any, posterFile?: File | null, videoFile?: File | null) => {
  const formData = new FormData();
  formData.append('data', JSON.stringify(payload));
  if (posterFile) formData.append('poster', posterFile);
  if (videoFile) formData.append('video', videoFile);

  const res = await client.post('/admin/catalog', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const updateAdminContent = async (id: string, payload: any, posterFile?: File | null, videoFile?: File | null) => {
  const formData = new FormData();
  formData.append('data', JSON.stringify(payload));
  if (posterFile) formData.append('poster', posterFile);
  if (videoFile) formData.append('video', videoFile);

  const res = await client.patch(`/admin/catalog/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export interface ListAdminContentParams {
  page?: number
  pageSize?: number
  q?: string
  status?: AdminContentStatus | ''
  contentType?: number | ''
}

export interface AdminContentResponse {
  content: AdminContentItem
}

export interface DeleteContentResponse {
  success: boolean
  message: string
}

export function listAdminContent(params: ListAdminContentParams = {}): Promise<PaginatedResponse<AdminContentItem>> {
  return apiRequest<PaginatedResponse<AdminContentItem>>('GET', '/admin/catalog', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 50,
      q: params.q,
      status: params.status || undefined,
      contentType: params.contentType || undefined,
    },
  })
}

export function getAdminContent(contentId: string): Promise<AdminContentResponse> {
  return apiRequest<AdminContentResponse>('GET', `/admin/catalog/${contentId}`)
}

export function createAdminContent(payload: AdminContentPayload): Promise<AdminContentResponse> {
  return apiRequest<AdminContentResponse>('POST', '/admin/catalog', { body: payload })
}

export function updateAdminContent(contentId: string, payload: AdminContentPayload): Promise<AdminContentResponse> {
  return apiRequest<AdminContentResponse>('PATCH', `/admin/catalog/${contentId}`, { body: payload })
}

export function deleteAdminContent(contentId: string): Promise<DeleteContentResponse> {
  return apiRequest<DeleteContentResponse>('DELETE', `/admin/catalog/${contentId}`)
}

export function scheduleContentRelease(contentId: string, publishedAt: string): Promise<AdminContentResponse> {
  return apiRequest<AdminContentResponse>('PATCH', `/admin/catalog/${contentId}/schedule`, {
    body: { publishedAt },
  })
}
