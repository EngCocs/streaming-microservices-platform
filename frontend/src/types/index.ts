export interface Account {
  id: number
  email: string
  name: string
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
}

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
  ageRating: string
  posterUrl: string
  categories: string[]
  genres: string[]
  recommendationPercentage: number
}

export interface ContentDetail extends CatalogItem {
  trailerUrl: string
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
