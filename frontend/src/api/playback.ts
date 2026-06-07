import { apiRequest } from './client'
import type { PlaybackItem } from '../types'

export interface SaveProgressPayload {
  contentId: string
  contentType: string
  minuteStopped: number
  season?: number
  episode?: number
  profileId?: number
}

export function saveProgress(payload: SaveProgressPayload): Promise<{ success: boolean }> {
  return apiRequest('POST', '/playback/progress', { body: payload })
}

export function getResume(contentId: string): Promise<PlaybackItem> {
  return apiRequest('GET', `/playback/resume/${contentId}`)
}

export function getRecentPlayback(): Promise<{ items: PlaybackItem[] }> {
  return apiRequest('GET', '/playback/recent')
}

export function deletePlaybackItem(contentId: string): Promise<{ success: boolean }> {
  return apiRequest('DELETE', `/playback/${contentId}`)
}
