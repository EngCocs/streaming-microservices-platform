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

  it('rejects room creation for non Premium users', () => {
    const { service } = createService();
    const basic = client('c1', '1', 'BASIC');

    service.processMessage(basic, { event: 'room:create', contentId: 'movie-1' });

    expect(basic.sent).toContainEqual(expect.objectContaining({ event: 'error', code: 'PLAN_REQUIRED' }));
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
});
