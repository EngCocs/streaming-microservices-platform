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

  const token = localStorage.getItem('token') || sessionStorage.getItem('token'); 

  // Usamos fetch nativo para que el navegador maneje el archivo binario a la perfeccion
  const res = await fetch('/api/admin/catalog', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: formData
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Error ${res.status}: ${errorText}`);
  }
  return res.json();
}

export async function updateAdminContent(contentId: string, payload: AdminContentPayload, posterFile?: File | null, videoFile?: File | null): Promise<AdminContentResponse> {
  const formData = new FormData();
  formData.append('data', JSON.stringify(payload));
  if (posterFile) formData.append('poster', posterFile);
  if (videoFile) formData.append('video', videoFile);

  const token = localStorage.getItem('token') || sessionStorage.getItem('token');

  const res = await fetch(`/api/admin/catalog/${contentId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: formData
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Error ${res.status}: ${errorText}`);
  }
  return res.json();
}

export function deleteAdminContent(contentId: string): Promise<DeleteContentResponse> {
  return apiRequest<DeleteContentResponse>('DELETE', `/admin/catalog/${contentId}`);
}

export function scheduleContentRelease(contentId: string, publishedAt: string): Promise<AdminContentResponse> {
  return apiRequest<AdminContentResponse>('PATCH', `/admin/catalog/${contentId}/schedule`, {
    body: { publishedAt } as any,
  });
}