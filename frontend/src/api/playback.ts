import { apiRequest } from './client'
import type { PlaybackItem } from '../types'

export interface SaveProgressPayload {
  contentId: string
  contentType: string
  minuteStopped: number
  secondStopped?: number
  season?: number
  episode?: number
  profileId?: number | string
  parentalPin?: string
}

export function saveProgress(payload: SaveProgressPayload): Promise<{ success: boolean }> {
  return apiRequest('POST', '/playback/progress', { body: payload })
}

export function getResume(contentId: string): Promise<PlaybackItem> {
  return apiRequest('GET', `/playback/resume/${contentId}`)
}

export async function getRecentPlayback(profileId?: number | string): Promise<{ items: PlaybackItem[] }> {
  const res = await apiRequest<unknown>('GET', '/playback/recent', {
    query: { profileId },
  })
  const rawItems = extractItems(res)

  return {
    items: rawItems.map(item => normalizePlaybackItem(item)).filter((item): item is PlaybackItem => item !== null),
  }
}

export function deletePlaybackItem(contentId: string): Promise<{ success: boolean }> {
  return apiRequest('DELETE', `/playback/${contentId}`)
}

function extractItems(value: unknown): unknown[] {
  if (Array.isArray(value)) return value
  if (!value || typeof value !== 'object') return []

  const record = value as Record<string, unknown>
  if (Array.isArray(record.items)) return record.items
  if (Array.isArray(record.recent)) return record.recent
  if (Array.isArray(record.playback)) return record.playback

  return []
}

function normalizePlaybackItem(value: unknown): PlaybackItem | null {
  if (!value || typeof value !== 'object') return null
  const item = value as Record<string, unknown>
  const contentId = stringValue(item.contentId ?? item.content_id)

  if (!contentId) return null

  const minuteStopped = numberValue(item.minuteStopped ?? item.minute_stopped)

  return {
    contentId,
    contentType: stringValue(item.contentType ?? item.content_type),
    minuteStopped,
    secondStopped: numberValue(item.secondStopped ?? item.second_stopped ?? minuteStopped * 60),
    season: numberValue(item.season),
    episode: numberValue(item.episode),
    updatedAt: stringValue(item.updatedAt ?? item.updated_at),
  }
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function numberValue(value: unknown): number {
  const num = Number(value ?? 0)
  return Number.isFinite(num) ? num : 0
}
