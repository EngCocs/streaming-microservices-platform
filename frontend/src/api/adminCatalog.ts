import { apiRequest } from './client';
import type { 
  AdminContentItem, 
  AdminContentPayload, 
  AdminContentStatus, 
  PaginatedResponse 
} from '../types';

export interface ListAdminContentParams {
  page?: number;
  pageSize?: number;
  q?: string;
  status?: AdminContentStatus | '';
  contentType?: number | '';
}

export interface AdminContentResponse {
  content: AdminContentItem;
}

export interface DeleteContentResponse {
  success: boolean;
  message: string;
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
  });
}

export function getAdminContent(contentId: string): Promise<AdminContentResponse> {
  return apiRequest<AdminContentResponse>('GET', `/admin/catalog/${contentId}`);
}

export async function createAdminContent(payload: AdminContentPayload, posterFile?: File | null, videoFile?: File | null): Promise<AdminContentResponse> {
  const formData = new FormData();
  formData.append('data', JSON.stringify(payload));
  if (posterFile) formData.append('poster', posterFile);
  if (videoFile) formData.append('video', videoFile);

  return apiRequest<AdminContentResponse>('POST', '/admin/catalog', {
    body: formData as any, // Cast a 'any' para evitar que TS exija JSON estricto
  });
}

export async function updateAdminContent(contentId: string, payload: AdminContentPayload, posterFile?: File | null, videoFile?: File | null): Promise<AdminContentResponse> {
  const formData = new FormData();
  formData.append('data', JSON.stringify(payload));
  if (posterFile) formData.append('poster', posterFile);
  if (videoFile) formData.append('video', videoFile);

  return apiRequest<AdminContentResponse>('PATCH', `/admin/catalog/${contentId}`, {
    body: formData as any,
  });
}

export function deleteAdminContent(contentId: string): Promise<DeleteContentResponse> {
  return apiRequest<DeleteContentResponse>('DELETE', `/admin/catalog/${contentId}`);
}

export function scheduleContentRelease(contentId: string, publishedAt: string): Promise<AdminContentResponse> {
  return apiRequest<AdminContentResponse>('PATCH', `/admin/catalog/${contentId}/schedule`, {
    body: { publishedAt },
  });
}