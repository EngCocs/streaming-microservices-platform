import { apiRequest } from './client'
import type { CatalogItem, ContentDetail, PaginatedResponse } from '../types'
import { SORT_ORDER_RECOMMENDATION_DESC } from '../types'

export interface ListCatalogParams {
  page?: number
  pageSize?: number
  sortOrder?: number
}

export interface SearchCatalogParams extends ListCatalogParams {
  q?: string
  category?: string
  genre?: string
  contentType?: number
}

export function listCatalog(params: ListCatalogParams = {}): Promise<PaginatedResponse<CatalogItem>> {
  return apiRequest<PaginatedResponse<CatalogItem>>('GET', '/catalog', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 40,
      sortOrder: params.sortOrder ?? SORT_ORDER_RECOMMENDATION_DESC,
    },
  })
}

export function searchCatalog(params: SearchCatalogParams = {}): Promise<PaginatedResponse<CatalogItem>> {
  return apiRequest<PaginatedResponse<CatalogItem>>('GET', '/catalog/search', {
    query: {
      q: params.q,
      category: params.category,
      genre: params.genre,
      contentType: params.contentType,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 40,
      sortOrder: params.sortOrder ?? SORT_ORDER_RECOMMENDATION_DESC,
    },
  })
}

export function getContentDetail(contentId: string): Promise<ContentDetail> {
  return apiRequest<ContentDetail>('GET', `/catalog/${contentId}`)
}

export interface RatingPayload {
  ratingType: 1 | 2
  stars?: number
  recommended?: boolean
  profileId?: number | string
}

export function rateContent(contentId: string, payload: RatingPayload): Promise<void> {
  return apiRequest<void>('POST', `/catalog/${contentId}/rating`, { body: payload })
}

export function getRecommendation(contentId: string): Promise<{ recommendationPercentage: number; totalRatings: number; positiveRatings: number }> {
  return apiRequest('GET', `/catalog/${contentId}/recommendation`)
}
