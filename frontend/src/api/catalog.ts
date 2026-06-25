import { apiRequest } from './client'
import type { CatalogItem, ContentDetail, PaginatedResponse } from '../types'
import { RATING_TYPE_STARS, RATING_TYPE_THUMB, SORT_ORDER_RECOMMENDATION_DESC } from '../types'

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

export interface DownloadAuthorizationResponse {
  allowed: boolean
  title: string
  downloadUrl: string
  message: string
}

export function authorizeDownload(contentId: string): Promise<DownloadAuthorizationResponse> {
  return apiRequest<DownloadAuthorizationResponse>('GET', `/catalog/${contentId}/download`)
}

export interface RecommendationsForYouResponse {
  sectionTitle: string
  items: CatalogItem[]
}

export function getRecommendationsForYou(profileId: number | string, limit = 12): Promise<RecommendationsForYouResponse> {
  return apiRequest<RecommendationsForYouResponse>('GET', '/catalog/recommendations/for-you', {
    query: { profileId, limit },
  })
}

export interface RatingPayload {
  ratingType: typeof RATING_TYPE_STARS | typeof RATING_TYPE_THUMB
  stars?: number
  recommended?: boolean
  profileId?: number | string
}

export interface Recommendation {
  contentId: string
  recommendationPercentage: number
  totalRatings: number
  positiveRatings: number
}

export interface RateContentResponse {
  success: boolean
  message: string
  ratingId: string
  recommendation?: Recommendation
}

export function rateContent(contentId: string, payload: RatingPayload): Promise<RateContentResponse> {
  return apiRequest<RateContentResponse>('POST', `/catalog/${contentId}/rating`, { body: payload })
}

export function getRecommendation(contentId: string): Promise<Recommendation> {
  return apiRequest('GET', `/catalog/${contentId}/recommendation`)
}
