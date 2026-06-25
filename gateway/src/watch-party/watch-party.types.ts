export type WatchPartyPlan = 'BASIC' | 'STANDARD' | 'PREMIUM';

export type WatchPartyEvent =
  | 'room:create'
  | 'room:created'
  | 'room:join'
  | 'room:joined'
  | 'room:leave'
  | 'room:left'
  | 'playback:play'
  | 'playback:pause'
  | 'playback:seek'
  | 'error';

export interface WatchPartyUser {
  accountId: string;
  email: string;
  role: string;
  plan: WatchPartyPlan | null;
}

export interface WatchPartyClient {
  id: string;
  user: WatchPartyUser;
  send(payload: Record<string, unknown>): void;
}

export interface WatchPartyMessage {
  event: WatchPartyEvent;
  roomId?: string;
  contentId?: string;
  positionSeconds?: number;
  timestamp?: number;
}

export interface WatchPartyRoom {
  id: string;
  creatorClientId: string;
  creatorAccountId: string;
  contentId: string;
  participants: Map<string, WatchPartyClient>;
  createdAt: number;
}
