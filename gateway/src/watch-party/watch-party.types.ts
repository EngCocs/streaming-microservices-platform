export type WatchPartyPlan = 'BASIC' | 'STANDARD' | 'PREMIUM';

export type WatchPartyEvent =
  | 'room:create'
  | 'room:created'
  | 'room:join'
  | 'room:joined'
  | 'room:leave'
  | 'room:left'
  | 'room:chat'
  | 'playback:play'
  | 'playback:pause'
  | 'playback:seek'
  | 'error';

/** Información de un participante serializada en los mensajes del servidor. */
export interface WatchPartyParticipantInfo {
  /** accountId del participante (string porque viene del JWT). */
  userId: string;
  /** true si este participante es el creador de la sala. */
  isCreator: boolean;
  profileId?: string;
  profileName?: string;
}

export interface WatchPartyUser {
  accountId: string;
  email: string;
  role: string;
  plan: WatchPartyPlan | null;
  profileId?: string;
  profileName?: string;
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
  /** Texto de un mensaje de chat (event: room:chat). */
  message?: string;
}

/**
 * Payload que el servidor emite a todos los participantes de la sala
 * cuando se recibe un evento room:chat.
 */
export interface WatchPartyChatPayload {
  event: 'room:chat';
  roomId: string;
  /** accountId del remitente. */
  userId: string;
  /** Parte del email antes del @ (nombre visible). */
  username: string;
  message: string;
  timestamp: number;
}

export interface WatchPartyRoom {
  id: string;
  creatorClientId: string;
  creatorAccountId: string;
  contentId: string;
  participants: Map<string, WatchPartyClient>;
  createdAt: number;
}
