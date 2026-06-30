import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { of } from 'rxjs';
import { PlanGuard, SubscriptionPlan } from './plan.guard';

function makeContext(user: Record<string, unknown>): ExecutionContext {
  const request = { user };
  return {
    getHandler: () => function handler() {},
    getClass: () => class TestController {},
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('PlanGuard', () => {
  let reflector: { getAllAndOverride: jest.Mock };
  let subscriptionClient: { getService: jest.Mock };
  let getCurrentSubscription: jest.Mock;

  function createGuard(requiredPlans: SubscriptionPlan[]) {
    reflector = { getAllAndOverride: jest.fn().mockReturnValue(requiredPlans) };
    getCurrentSubscription = jest.fn();
    subscriptionClient = {
      getService: jest.fn().mockReturnValue({ getCurrentSubscription }),
    };
    const guard = new PlanGuard(reflector as unknown as Reflector, subscriptionClient as never);
    guard.onModuleInit();
    return guard;
  }

  it('allows requests when token already has an accepted plan', async () => {
    const guard = createGuard(['PREMIUM']);
    const context = makeContext({ accountId: '1', plan: 'PREMIUM' });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(getCurrentSubscription).not.toHaveBeenCalled();
  });

  it('normalizes Spanish plan names from current subscription', async () => {
    const guard = createGuard(['STANDARD']);
    const context = makeContext({ accountId: '1', plan: 'NONE' });
    getCurrentSubscription.mockReturnValue(of({
      hasSubscription: true,
      subscription: { plan: { name: 'Estándar' } },
    }));

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(getCurrentSubscription).toHaveBeenCalledWith({ accountId: 1 });
  });

  it('rejects requests when the subscription plan is not allowed', async () => {
    const guard = createGuard(['PREMIUM']);
    const context = makeContext({ accountId: '1', plan: 'BASIC' });
    getCurrentSubscription.mockReturnValue(of({
      hasSubscription: true,
      subscription: { plan: { name: 'Básico' } },
    }));

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('uses current subscription when token plan is stale', async () => {
    const guard = createGuard(['PREMIUM']);
    const context = makeContext({ accountId: '1', plan: 'BASIC' });
    getCurrentSubscription.mockReturnValue(of({
      hasSubscription: true,
      subscription: { plan: { name: 'Premium' } },
    }));

    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('rejects requests without an active subscription when token has no plan', async () => {
    const guard = createGuard(['STANDARD']);
    const context = makeContext({ accountId: '1', plan: 'NONE' });
    getCurrentSubscription.mockReturnValue(of({ hasSubscription: false }));

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows requests when no plan metadata is required', async () => {
    const guard = createGuard([]);
    const context = makeContext({ accountId: '1', plan: 'BASIC' });

    await expect(guard.canActivate(context)).resolves.toBe(true);
  });
});
