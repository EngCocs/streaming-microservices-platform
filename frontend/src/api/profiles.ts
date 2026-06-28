import { apiRequest } from './client'
import type { AgeRating, Profile } from '../types'

export interface ProfilePayload {
  name: string
  avatarUrl?: string
  isChild?: boolean
  parentalPin?: string
  maxAllowedRating?: AgeRating
}

export interface ConfigureParentalControlPayload {
  isChild?: boolean
  parentalControlEnabled?: boolean
  parentalPin?: string
  maxAllowedRating?: AgeRating
}

export interface ProfileRestrictions {
  profileId: string
  isChild: boolean
  parentalControlEnabled: boolean
  hasParentalPin: boolean
  maxAllowedRating: AgeRating
}

export function listProfiles(): Promise<{ profiles: Profile[] }> {
  return apiRequest('GET', '/profiles')
}

export function createProfile(payload: ProfilePayload): Promise<{ profile: Profile }> {
  return apiRequest('POST', '/profiles', { body: payload })
}

export function updateProfile(profileId: number | string, payload: Pick<ProfilePayload, 'name' | 'avatarUrl'>): Promise<{ profile: Profile }> {
  return apiRequest('PATCH', `/profiles/${profileId}`, { body: payload })
}

export function deleteProfile(profileId: number | string): Promise<unknown> {
  return apiRequest('DELETE', `/profiles/${profileId}`)
}

export function selectProfile(profileId: number | string, parentalPin?: string): Promise<{ profile: Profile }> {
  return apiRequest('POST', `/profiles/${profileId}/select`, {
    body: parentalPin ? { parentalPin } : {},
  })
}

export function configureParentalControl(profileId: number | string, payload: ConfigureParentalControlPayload): Promise<{ profile: Profile }> {
  return apiRequest('PATCH', `/profiles/${profileId}/parental-control`, { body: payload })
}

export function validateParentalPin(profileId: number | string, parentalPin: string): Promise<{ valid: boolean }> {
  return apiRequest('POST', `/profiles/${profileId}/parental-pin/validate`, { body: { parentalPin } })
}

export function getProfileRestrictions(profileId: number | string): Promise<ProfileRestrictions> {
  return apiRequest('GET', `/profiles/${profileId}/restrictions`)
}
