import { of } from 'rxjs';
import { WatchPartyService } from './watch-party.service';
import type { WatchPartyClient } from './watch-party.types';

function client(id: string, accountId: string, plan: 'BASIC' | 'STANDARD' | 'PREMIUM'): WatchPartyClient & { sent: Record<string, unknown>[] } {
  const sent: Record<string, unknown>[] = [];
  return {
    id,
    user: { accountId, email: `${accountId}@quetxal.test`, role: 'user', plan },
    sent,
    send: (payload) => sent.push(payload),
  };
}

describe('WatchPartyService', () => {
  function createService() {
    const auth = { validateToken: jest.fn() };
    const subscriptions = { getCurrentSubscription: jest.fn() };
    const service = new WatchPartyService(
      { getService: jest.fn().mockReturnValue(auth) } as never,
      { getService: jest.fn().mockReturnValue(subscriptions) } as never,
    );
    service.onModuleInit();
    return { service, auth, subscriptions };
  }

  it('authenticates with current subscription plan when JWT plan is stale', async () => {
    const { service, auth, subscriptions } = createService();
    auth.validateToken.mockReturnValue(of({ valid: true, accountId: '7', email: 'u@test.com', role: 'user', plan: 'NONE' }));
    subscriptions.getCurrentSubscription.mockReturnValue(of({ hasSubscription: true, subscription: { plan: { name: 'Premium' } } }));

    await expect(service.authenticate('token')).resolves.toMatchObject({ accountId: '7', plan: 'PREMIUM' });
  });

  it('rejects invalid JWTs during authentication', async () => {
    const { service, auth } = createService();
    auth.validateToken.mockReturnValue(of({ valid: false }));

    await expect(service.authenticate('bad-token')).rejects.toThrow('Invalid token');
  });

  it('keeps token plan when account id cannot be checked against subscriptions', async () => {
    const { service, auth, subscriptions } = createService();
    auth.validateToken.mockReturnValue(of({ valid: true, accountId: 'not-a-number', email: 'u@test.com', role: 'user', plan: 'Estándar' }));

    await expect(service.authenticate('token')).resolves.toMatchObject({ accountId: 'not-a-number', plan: 'STANDARD' });
    expect(subscriptions.getCurrentSubscription).not.toHaveBeenCalled();
  });

  it('keeps token plan when there is no active subscription', async () => {
    const { service, auth, subscriptions } = createService();
    auth.validateToken.mockReturnValue(of({ valid: true, accountId: '9', email: 'u@test.com', role: 'user', plan: 'Básico' }));
    subscriptions.getCurrentSubscription.mockReturnValue(of({ hasSubscription: false }));

    await expect(service.authenticate('token')).resolves.toMatchObject({ accountId: '9', plan: 'BASIC' });
  });

  it('rejects room creation for non Premium users', () => {
    const { service } = createService();
    const basic = client('c1', '1', 'BASIC');

    service.processMessage(basic, { event: 'room:create', contentId: 'movie-1' });

    expect(basic.sent).toContainEqual(expect.objectContaining({ event: 'error', code: 'PLAN_REQUIRED' }));
  });

  it('rejects Premium room creation without content id', () => {
    const { service } = createService();
    const premium = client('creator', '1', 'PREMIUM');

    service.processMessage(premium, { event: 'room:create', contentId: '   ' });

    expect(premium.sent).toContainEqual(expect.objectContaining({ event: 'error', code: 'CONTENT_REQUIRED' }));
  });

  it('rejects unsupported events and room operations for unknown rooms', () => {
    const { service } = createService();
    const premium = client('creator', '1', 'PREMIUM');

    service.processMessage(premium, { event: 'error' });
    service.processMessage(premium, { event: 'room:join', roomId: 'NOPE' });
    service.processMessage(premium, { event: 'playback:play', roomId: 'NOPE' });

    expect(premium.sent).toContainEqual(expect.objectContaining({ event: 'error', message: 'Unsupported Watch Party event' }));
    expect(premium.sent).toContainEqual(expect.objectContaining({ event: 'error', code: 'ROOM_NOT_FOUND' }));
  });

  it('creates a room for Premium users and lets any plan join', () => {
    const { service } = createService();
    const premium = client('creator', '1', 'PREMIUM');
    const standard = client('guest', '2', 'STANDARD');

    service.processMessage(premium, { event: 'room:create', contentId: 'movie-1' });
    const roomId = premium.sent.find((payload) => payload.event === 'room:created')?.roomId as string;
    service.processMessage(standard, { event: 'room:join', roomId });

    expect(roomId).toBeTruthy();
    expect(service.getRoom(roomId)?.participants.size).toBe(2);
    expect(standard.sent).toContainEqual(expect.objectContaining({ event: 'room:joined', roomId }));
  });

  it('lets guests join with an invitation URL or copied room label', () => {
    const { service } = createService();
    const premium = client('creator', '1', 'PREMIUM');
    const standard = client('guest', '2', 'STANDARD');
    const basic = client('guest-2', '3', 'BASIC');

    service.processMessage(premium, { event: 'room:create', contentId: 'movie-1' });
    const roomId = premium.sent.find((payload) => payload.event === 'room:created')?.roomId as string;

    service.processMessage(standard, { event: 'room:join', roomId: `http://8.232.127.115/watch/movie-1?watchPartyRoom=${roomId}` });
    service.processMessage(basic, { event: 'room:join', roomId: `Watch Party: ${roomId}` });

    expect(service.getRoom(roomId)?.participants.size).toBe(3);
    expect(standard.sent).toContainEqual(expect.objectContaining({ event: 'room:joined', roomId }));
    expect(basic.sent).toContainEqual(expect.objectContaining({ event: 'room:joined', roomId }));
  });

  it('allows only the Premium room creator to control playback', () => {
    const { service } = createService();
    const premium = client('creator', '1', 'PREMIUM');
    const guest = client('guest', '2', 'BASIC');

    service.processMessage(premium, { event: 'room:create', contentId: 'movie-1' });
    const roomId = premium.sent.find((payload) => payload.event === 'room:created')?.roomId as string;
    service.processMessage(guest, { event: 'room:join', roomId });
    service.processMessage(guest, { event: 'playback:pause', roomId, positionSeconds: 12 });
    service.processMessage(premium, { event: 'playback:seek', roomId, positionSeconds: 44, timestamp: 123 });

    expect(guest.sent).toContainEqual(expect.objectContaining({ event: 'error', code: 'CREATOR_REQUIRED' }));
    expect(guest.sent).toContainEqual(expect.objectContaining({ event: 'playback:seek', roomId, positionSeconds: 44, timestamp: 123 }));
  });

  it('notifies participants when a guest leaves and closes the room when creator leaves', () => {
    const { service } = createService();
    const premium = client('creator', '1', 'PREMIUM');
    const guest = client('guest', '2', 'BASIC');

    service.processMessage(premium, { event: 'room:create', contentId: 'movie-1' });
    const roomId = premium.sent.find((payload) => payload.event === 'room:created')?.roomId as string;
    service.processMessage(guest, { event: 'room:join', roomId });
    service.processMessage(guest, { event: 'room:leave', roomId });
    service.processMessage(premium, { event: 'room:leave', roomId });

    expect(guest.sent).toContainEqual(expect.objectContaining({ event: 'room:left', roomId }));
    expect(premium.sent).toContainEqual(expect.objectContaining({
      event: 'room:left',
      roomId,
      userId: '2',
      participants: expect.arrayContaining([expect.objectContaining({ userId: '1', isCreator: true })]),
    }));
    expect(service.getRoom(roomId)).toBeUndefined();
  });

  it('removes disconnected clients from their rooms', () => {
    const { service } = createService();
    const premium = client('creator', '1', 'PREMIUM');
    const guest = client('guest', '2', 'STANDARD');

    service.processMessage(premium, { event: 'room:create', contentId: 'movie-1' });
    const roomId = premium.sent.find((payload) => payload.event === 'room:created')?.roomId as string;
    service.processMessage(guest, { event: 'room:join', roomId });
    (service as any).removeClientFromRooms('guest');

    expect(service.getRoom(roomId)?.participants.size).toBe(1);
    expect(premium.sent).toContainEqual(expect.objectContaining({
      event: 'room:left',
      roomId,
      userId: '2',
      participants: expect.arrayContaining([expect.objectContaining({ userId: '1', isCreator: true })]),
    }));
  });

  it('parses access_token query parameter and rejects empty URLs', () => {
    const { service } = createService();

    expect((service as any).extractToken('/watch-party?access_token=abc')).toBe('abc');
    expect((service as any).extractToken('/watch-party')).toBeNull();
  });

  it('sends only when socket is open and validates message payloads', () => {
    const { service } = createService();
    const openSocket = { readyState: 1, send: jest.fn() };
    const closedSocket = { readyState: 3, send: jest.fn() };

    (service as any).send(openSocket, { event: 'ok' });
    (service as any).send(closedSocket, { event: 'ignored' });

    expect(openSocket.send).toHaveBeenCalledWith('{"event":"ok"}');
    expect(closedSocket.send).not.toHaveBeenCalled();
    expect((service as any).parseMessage('{"event":"room:create"}')).toEqual({ event: 'room:create' });
    expect(() => (service as any).parseMessage('{}')).toThrow('event is required');
  });

  it('handles WebSocket connection lifecycle', async () => {
    const { service, auth, subscriptions } = createService();
    const handlers: Record<string, (...args: any[]) => void> = {};
    const socket = {
      readyState: 1,
      sent: [] as string[],
      close: jest.fn(),
      send(payload: string) { this.sent.push(payload); },
      on: jest.fn((event: string, handler: (...args: any[]) => void) => { handlers[event] = handler; }),
    };
    auth.validateToken.mockReturnValue(of({ valid: true, accountId: '7', email: 'u@test.com', role: 'user', plan: 'Premium' }));
    subscriptions.getCurrentSubscription.mockReturnValue(of({ hasSubscription: true, subscription: { plan: { name: 'Premium' } } }));

    await (service as any).handleConnection(socket, '/watch-party?token=token');
    handlers.message(Buffer.from('{"event":"room:create","contentId":"movie-1"}'));
    handlers.message(Buffer.from('{}'));
    handlers.close();

    expect(socket.close).not.toHaveBeenCalled();
    expect(socket.sent.some((payload) => payload.includes('connected'))).toBe(true);
    expect(socket.sent.some((payload) => payload.includes('room:created'))).toBe(true);
    expect(socket.sent.some((payload) => payload.includes('event is required'))).toBe(true);
  });

  it('closes WebSocket connections without token or with invalid auth', async () => {
    const { service, auth } = createService();
    const missingTokenSocket = { close: jest.fn() };
    const invalidTokenSocket = { close: jest.fn() };
    auth.validateToken.mockReturnValue(of({ valid: false }));

    await (service as any).handleConnection(missingTokenSocket, '/watch-party');
    await (service as any).handleConnection(invalidTokenSocket, '/watch-party?token=bad');

    expect(missingTokenSocket.close).toHaveBeenCalledWith(1008, 'Missing token');
    expect(invalidTokenSocket.close).toHaveBeenCalledWith(1008, 'Invalid token');
  });
});
