import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { randomUUID } from 'crypto';
import { Observable } from 'rxjs';
import { Server, WebSocket } from 'ws';
import { AUTH_CLIENT, SUBSCRIPTION_CLIENT } from '../grpc/grpc-clients.module';
import { callGrpc } from '../common/grpc';
import type {
  WatchPartyClient,
  WatchPartyMessage,
  WatchPartyParticipantInfo,
  WatchPartyPlan,
  WatchPartyRoom,
  WatchPartyUser,
} from './watch-party.types';

interface AuthGrpcService {
  validateToken(request: { accessToken: string }): Observable<{
    valid: boolean;
    accountId: string;
    email: string;
    role: string;
    plan: string;
  }>;
}

interface SubscriptionGrpcService {
  getCurrentSubscription(request: { accountId: number }): Observable<{
    hasSubscription: boolean;
    subscription?: { plan?: { name?: string } };
  }>;
}

@Injectable()
export class WatchPartyService {
  private readonly logger = new Logger(WatchPartyService.name);
  private readonly rooms = new Map<string, WatchPartyRoom>();
  private authService: AuthGrpcService;
  private subscriptionService: SubscriptionGrpcService;
  private server?: Server;

  constructor(
    @Inject(AUTH_CLIENT) private readonly authClient: ClientGrpc,
    @Inject(SUBSCRIPTION_CLIENT) private readonly subscriptionClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.authService = this.authClient.getService<AuthGrpcService>('AuthService');
    this.subscriptionService = this.subscriptionClient.getService<SubscriptionGrpcService>('SubscriptionService');
  }

  attach(httpServer: unknown): void {
    if (this.server) return;

    this.server = new Server({ server: httpServer as never, path: '/watch-party' });
    this.server.on('connection', (socket, request) => {
      void this.handleConnection(socket, request.url ?? '');
    });
    this.logger.log('Watch Party WebSocket server mounted at /watch-party');
  }

  async authenticate(accessToken: string, profileId?: string, profileName?: string): Promise<WatchPartyUser> {
    const validation = await callGrpc(this.authService.validateToken({ accessToken }));
    if (!validation?.valid) {
      throw new Error('Invalid token');
    }

    const accountId = String(validation.accountId);
    const tokenPlan = this.normalizePlan(validation.plan);
    const currentPlan = await this.resolveCurrentPlan(accountId, tokenPlan);

    return {
      accountId,
      email: String(validation.email ?? ''),
      role: String(validation.role ?? ''),
      plan: currentPlan,
      profileId,
      profileName,
    };
  }

  processMessage(client: WatchPartyClient, message: WatchPartyMessage): void {
    switch (message.event) {
      case 'room:create':
        this.createRoom(client, message);
        return;
      case 'room:join':
        this.joinRoom(client, message);
        return;
      case 'room:leave':
        this.leaveRoom(client, message.roomId);
        return;
      case 'room:chat':
        this.forwardChatMessage(client, message);
        return;
      case 'playback:play':
      case 'playback:pause':
      case 'playback:seek':
        this.forwardPlaybackEvent(client, message);
        return;
      default:
        client.send({ event: 'error', message: 'Unsupported Watch Party event' });
    }
  }

  getRoom(roomId: string): WatchPartyRoom | undefined {
    return this.rooms.get(roomId);
  }

  private async handleConnection(socket: WebSocket, requestUrl: string): Promise<void> {
    const token = this.extractToken(requestUrl);
    const requestContext = this.describeConnectionRequest(requestUrl);
    this.logger.log(`Watch Party connection attempt ${requestContext}`);
    if (!token) {
      this.logger.warn(`Watch Party connection rejected missing token ${requestContext}`);
      socket.close(1008, 'Missing token');
      return;
    }

    const url = new URL(requestUrl, 'http://localhost');
    const profileId = url.searchParams.get('profileId') ?? undefined;
    const profileName = url.searchParams.get('profileName') ?? undefined;

    try {
      const user = await this.authenticate(token, profileId, profileName);
      const client: WatchPartyClient = {
        id: randomUUID(),
        user,
        send: (payload) => this.send(socket, payload),
      };
      this.logger.log(`Watch Party connection authenticated client=${client.id} user=${user.accountId} profile=${profileId ?? ''} plan=${user.plan ?? 'none'} ${requestContext}`);

      socket.on('message', (raw) => {
        try {
          this.processMessage(client, this.parseMessage(raw.toString()));
        } catch (error) {
          this.logger.warn(`Watch Party invalid message client=${client.id} user=${user.accountId} error=${error instanceof Error ? error.message : 'Invalid message'}`);
          client.send({ event: 'error', message: error instanceof Error ? error.message : 'Invalid message' });
        }
      });
      socket.on('close', (code, reason) => {
        const closeReason = reason?.toString?.() || 'none';
        this.logger.warn(`Watch Party socket closed client=${client.id} user=${user.accountId} code=${code ?? 'unknown'} reason=${closeReason}`);
        this.removeClientFromRooms(client.id, `socket_close:${code}`);
      });
      socket.on('error', (error) => {
        this.logger.error(`Watch Party socket error client=${client.id} user=${user.accountId}: ${error instanceof Error ? error.message : String(error)}`);
      });
      client.send({ event: 'room:joined', message: 'connected', userId: user.accountId });
    } catch (error) {
      this.logger.warn(`Watch Party connection rejected ${requestContext} error=${error instanceof Error ? error.message : 'Unauthorized'}`);
      socket.close(1008, error instanceof Error ? error.message : 'Unauthorized');
    }
  }

  private createRoom(client: WatchPartyClient, message: WatchPartyMessage): void {
    if (client.user.plan !== 'PREMIUM') {
      client.send({ event: 'error', code: 'PLAN_REQUIRED', message: 'Only Premium users can create a Watch Party' });
      return;
    }
    if (!message.contentId?.trim()) {
      client.send({ event: 'error', code: 'CONTENT_REQUIRED', message: 'contentId is required' });
      return;
    }

    const roomId = randomUUID().slice(0, 8).toUpperCase();
    const room: WatchPartyRoom = {
      id: roomId,
      creatorClientId: client.id,
      creatorAccountId: client.user.accountId,
      contentId: message.contentId.trim(),
      participants: new Map([[client.id, client]]),
      createdAt: Date.now(),
    };
    this.rooms.set(roomId, room);
    this.logger.log(`Watch Party room created roomId=${roomId} creatorClient=${client.id} creator=${client.user.accountId} plan=${client.user.plan} contentId=${room.contentId}`);

    client.send({
      event: 'room:created',
      roomId,
      contentId: room.contentId,
      creatorAccountId: client.user.accountId,
      participants: this.serializeParticipants(room),
    });
  }

  private joinRoom(client: WatchPartyClient, message: WatchPartyMessage): void {
    const room = this.requiredRoom(client, message.roomId);
    if (!room) return;

    room.participants.set(client.id, client);
    this.logger.log(`Watch Party room joined roomId=${room.id} client=${client.id} user=${client.user.accountId} plan=${client.user.plan} participants=${room.participants.size}`);
    this.broadcast(room, {
      event: 'room:joined',
      roomId: room.id,
      userId: client.user.accountId,
      participants: this.serializeParticipants(room),
    });
  }

  private leaveRoom(client: WatchPartyClient, roomId?: string): void {
    const room = this.requiredRoom(client, roomId);
    if (!room) return;

    room.participants.delete(client.id);
    this.logger.log(`Watch Party room leave requested roomId=${room.id} client=${client.id} user=${client.user.accountId} remaining=${room.participants.size}`);
    client.send({ event: 'room:left', roomId: room.id });
    this.cleanupOrNotify(room, client.user.accountId, 'client_leave');
  }

  private forwardPlaybackEvent(client: WatchPartyClient, message: WatchPartyMessage): void {
    const room = this.requiredRoom(client, message.roomId);
    if (!room) return;

    if (room.creatorClientId !== client.id || client.user.plan !== 'PREMIUM') {
      client.send({ event: 'error', code: 'CREATOR_REQUIRED', message: 'Only the Premium room creator can control playback' });
      return;
    }

    this.broadcast(room, {
      event: message.event,
      roomId: room.id,
      contentId: room.contentId,
      positionSeconds: Number(message.positionSeconds ?? 0),
      timestamp: message.timestamp ?? Date.now(),
      senderAccountId: client.user.accountId,
    }, client.id);
  }

  private requiredRoom(client: WatchPartyClient, roomId?: string): WatchPartyRoom | null {
    const normalized = this.normalizeRoomId(roomId);
    const room = normalized ? this.rooms.get(normalized) : undefined;
    if (!room) {
      this.logger.warn(`Watch Party room not found requested=${this.safeLogValue(roomId)} normalized=${normalized ?? ''} user=${client.user.accountId} plan=${client.user.plan} available=${Array.from(this.rooms.keys()).join(',') || 'none'}`);
      client.send({ event: 'error', code: 'ROOM_NOT_FOUND', message: 'Watch Party room not found' });
      return null;
    }
    return room;
  }

  private removeClientFromRooms(clientId: string, reason = 'unknown'): void {
    for (const room of this.rooms.values()) {
      const participant = room.participants.get(clientId);
      if (!participant) continue;
      room.participants.delete(clientId);
      this.logger.warn(`Watch Party removing client from room roomId=${room.id} client=${clientId} user=${participant.user.accountId} reason=${reason} remaining=${room.participants.size}`);
      this.cleanupOrNotify(room, participant.user.accountId, reason);
    }
  }

  private cleanupOrNotify(room: WatchPartyRoom, accountId: string, reason = 'unknown'): void {
    if (room.creatorClientId && !room.participants.has(room.creatorClientId)) {
      // El creador se fue: notificamos con lista vacía y cerramos la sala
      this.logger.warn(`Watch Party closing room roomId=${room.id} creatorClient=${room.creatorClientId} creatorAccount=${room.creatorAccountId} triggeredBy=${accountId} reason=${reason} remainingParticipants=${room.participants.size}`);
      this.broadcast(room, {
        event: 'room:left',
        roomId: room.id,
        userId: accountId,
        closed: true,
        participants: [],
      });
      this.rooms.delete(room.id);
      return;
    }
    this.broadcast(room, {
      event: 'room:left',
      roomId: room.id,
      userId: accountId,
      participants: this.serializeParticipants(room),
    });
    this.logger.log(`Watch Party participant left roomId=${room.id} user=${accountId} reason=${reason} remainingParticipants=${room.participants.size}`);
  }

  /** Retransmite un mensaje de chat a todos los participantes de la sala. */
  private forwardChatMessage(client: WatchPartyClient, message: WatchPartyMessage): void {
    const room = this.requiredRoom(client, message.roomId);
    if (!room) return;

    const text = String(message.message ?? '').trim().slice(0, 280);
    if (!text) {
      client.send({ event: 'error', code: 'EMPTY_MESSAGE', message: 'Message cannot be empty' });
      return;
    }

    // Broadcast incluyendo al remitente (confirma entrega)
    this.broadcast(room, {
      event: 'room:chat',
      roomId: room.id,
      userId: client.user.accountId,
      username: client.user.profileName || this.extractUsername(client.user.email),
      message: text,
      timestamp: Date.now(),
    });
    this.logger.log(`Watch Party chat roomId=${room.id} user=${client.user.accountId}`);
  }

  /** Extrae el nombre de usuario a partir del email (parte antes del @). */
  private extractUsername(email: string): string {
    return email.split('@')[0] ?? email;
  }

  /** Serializa la lista de participantes de una sala para enviarla a los clientes. */
  private serializeParticipants(room: WatchPartyRoom): WatchPartyParticipantInfo[] {
    return Array.from(room.participants.values()).map((p) => ({
      userId: p.user.accountId,
      isCreator: p.id === room.creatorClientId,
      profileId: p.user.profileId,
      profileName: p.user.profileName,
    }));
  }

  private broadcast(room: WatchPartyRoom, payload: Record<string, unknown>, exceptClientId?: string): void {
    for (const participant of room.participants.values()) {
      if (participant.id !== exceptClientId) {
        participant.send(payload);
      }
    }
  }

  private send(socket: WebSocket, payload: Record<string, unknown>): void {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(payload));
    }
  }

  private parseMessage(raw: string): WatchPartyMessage {
    const parsed = JSON.parse(raw) as WatchPartyMessage;
    if (!parsed?.event) {
      throw new Error('event is required');
    }
    return parsed;
  }

  private extractToken(requestUrl: string): string | null {
    const url = new URL(requestUrl, 'http://localhost');
    const token = url.searchParams.get('token') ?? url.searchParams.get('access_token');
    return token?.trim() || null;
  }

  private async resolveCurrentPlan(accountId: string, tokenPlan: WatchPartyPlan | null): Promise<WatchPartyPlan | null> {
    const numericAccountId = Number(accountId);
    if (!Number.isInteger(numericAccountId) || numericAccountId <= 0) {
      return tokenPlan;
    }

    const current = await callGrpc(this.subscriptionService.getCurrentSubscription({ accountId: numericAccountId }));
    if (!current?.hasSubscription) {
      return tokenPlan;
    }
    return this.normalizePlan(current.subscription?.plan?.name) ?? tokenPlan;
  }

  private normalizePlan(value: unknown): WatchPartyPlan | null {
    const normalized = String(value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toUpperCase();
    if (normalized === 'BASIC' || normalized === 'BASICO') return 'BASIC';
    if (normalized === 'STANDARD' || normalized === 'ESTANDAR') return 'STANDARD';
    if (normalized === 'PREMIUM') return 'PREMIUM';
    return null;
  }

  private normalizeRoomId(value?: string): string | null {
    const raw = String(value ?? '').trim();
    if (!raw) return null;

    try {
      const parsed = new URL(raw);
      const fromQuery =
        parsed.searchParams.get('watchPartyRoom') ??
        parsed.searchParams.get('roomId') ??
        parsed.searchParams.get('room') ??
        parsed.searchParams.get('code');
      if (fromQuery?.trim()) return fromQuery.trim().toUpperCase();
    } catch {
      // Not a full URL; treat it as a code or pasted label below.
    }

    const queryLike = raw.match(/[?&](?:watchPartyRoom|roomId|room|code)=([^&]+)/i);
    if (queryLike?.[1]) return decodeURIComponent(queryLike[1]).trim().toUpperCase();

    const code = raw.match(/[A-Z0-9]{8}/i)?.[0];
    return code ? code.toUpperCase() : raw.toUpperCase();
  }

  private safeLogValue(value?: string): string {
    return String(value ?? '').replace(/[A-Za-z0-9_-]{24,}/g, '<redacted>').slice(0, 160);
  }

  private describeConnectionRequest(requestUrl: string): string {
    const url = new URL(requestUrl || '/watch-party', 'http://localhost');
    const profileId = url.searchParams.get('profileId') ?? '';
    const profileName = url.searchParams.get('profileName') ?? '';
    const tokenPresent = Boolean(url.searchParams.get('token') ?? url.searchParams.get('access_token'));
    return `path=${url.pathname} profileId=${profileId} profileName=${this.safeLogValue(profileName)} tokenPresent=${tokenPresent}`;
  }
}
