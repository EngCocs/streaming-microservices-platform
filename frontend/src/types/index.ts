export interface Account {
  id: number
  email: string
  name: string
  role?: 'user' | 'admin' | string
  status: string
  emailVerified: boolean
  createdAt: string
}

export interface Profile {
  id: number | string
  accountId: number | string
  name: string
  avatarUrl: string
  isDefault: boolean
  active: boolean
  createdAt: string
  isChild?: boolean
  parentalControlEnabled?: boolean
  hasParentalPin?: boolean
  maxAllowedRating?: AgeRating
}

export type AgeRating = 'ALL' | 'PG13' | 'R'

export interface CastMember {
  actorId: string
  actorName: string
  characterName: string
  sortOrder: number
}

export interface Episode {
  episodeId: string
  episodeNumber: number
  title: string
  durationMinutes: number
  description?: string
}

export interface Season {
  seasonId: string
  seasonNumber: number
  title: string
  episodes: Episode[]
}

export interface CatalogItem {
  contentId: string
  title: string
  slug: string
  description: string
  contentType: 1 | 2
  releaseYear: number
  durationMinutes: number
  ageRating: AgeRating | string
  posterUrl: string
  categories: string[]
  genres: string[]
  recommendationPercentage: number
}

export interface ContentDetail extends CatalogItem {
  trailerUrl: string
  videoUrl: string
  cast: CastMember[]
  seasons: Season[]
}

export interface PaginatedResponse<T> {
  items: T[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export interface Plan {
  id: number
  name: string
  description: string
  priceUsd: number
  priceLocal: number
  currencyCode: string
  maxProfiles: number
  videoQuality: string
}

export interface CurrentSubscription {
  subscriptionId: number
  accountId: number
  plan: Plan
  status: 'ACTIVE' | 'CANCELLED' | 'EXPIRED'
  startDate: string
  endDate: string
}

export interface PlaybackItem {
  contentId: string
  contentType: string
  minuteStopped: number
  secondStopped: number
  season: number
  episode: number
  updatedAt: string
}

export interface NotificationLogEntry {
  id: number
  eventType: string
  email: string
  status: string
  errorDetail: string
  loggedAt: string
}

export interface AuditReportRow {
  id: string
  user_id: string
  action: string
  table_name: string
  occurred_at: string
  record_id: string | null
  changed_fields: string | null
  old_data: Record<string, unknown> | null
  new_data: Record<string, unknown> | null
  diff_new_values: Record<string, unknown> | null
}

export interface AuditReportFilters {
  table_name?: string
  action?: string
  user_id?: string
  from?: string
  to?: string
  limit?: number
  offset?: number
}

export interface AuditReportResponse {
  total: number
  data: AuditReportRow[]
}

export interface AuthResponse {
  account: Account
  defaultProfile: Profile
  accessToken: string
  accessTokenExpiresAt: number
  refreshTokenExpiresAt: number
}

export const CONTENT_TYPE_MOVIE = 1 as const
export const CONTENT_TYPE_SERIES = 2 as const
export const RATING_TYPE_STARS = 1 as const
export const RATING_TYPE_THUMB = 2 as const
export const SORT_ORDER_TITLE_ASC = 1 as const
export const SORT_ORDER_RECOMMENDATION_DESC = 4 as const

export const CONTENT_STATUS_DRAFT = 1 as const
export const CONTENT_STATUS_PUBLISHED = 2 as const
export const CONTENT_STATUS_UNAVAILABLE = 3 as const
export const CONTENT_STATUS_ARCHIVED = 4 as const

export type AdminContentStatus =
  | typeof CONTENT_STATUS_DRAFT
  | typeof CONTENT_STATUS_PUBLISHED
  | typeof CONTENT_STATUS_UNAVAILABLE
  | typeof CONTENT_STATUS_ARCHIVED

export interface AdminContentItem {
  contentId: string
  title: string
  slug: string
  description: string
  contentType: typeof CONTENT_TYPE_MOVIE | typeof CONTENT_TYPE_SERIES
  releaseYear: number
  durationMinutes: number
  ageRating: string
  posterUrl: string
  videoUrl: string
  status: AdminContentStatus
  publishedAt: string
  createdAt: string
  updatedAt: string
  categories: string[]
  genres: string[]
  cast: CastMember[]
  seasons: Season[]
}

export interface AdminCastPayload {
  actorName: string
  characterName?: string
  sortOrder?: number
}

export interface AdminEpisodePayload {
  episodeNumber: number
  title: string
  description?: string
  durationMinutes?: number
}

export interface AdminSeasonPayload {
  seasonNumber: number
  title?: string
  description?: string
  releaseYear?: number
  episodes?: AdminEpisodePayload[]
}

export interface AdminContentPayload {
  title: string
  slug?: string
  description?: string
  contentType: typeof CONTENT_TYPE_MOVIE | typeof CONTENT_TYPE_SERIES
  releaseYear?: number
  durationMinutes?: number
  ageRating?: AgeRating | string
  posterUrl?: string
  videoUrl?: string
  status?: AdminContentStatus
  publishedAt?: string
  categories?: string[]
  genres?: string[]
  cast?: AdminCastPayload[]
  seasons?: AdminSeasonPayload[]
}
