import { CanActivate, ExecutionContext, ForbiddenException, Inject, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { SUBSCRIPTION_CLIENT } from '../grpc/grpc-clients.module';
import { callGrpc } from './grpc';

export const REQUIRED_PLANS_KEY = 'requiredPlans';
export type SubscriptionPlan = 'BASIC' | 'STANDARD' | 'PREMIUM';

export const RequirePlan = (...plans: SubscriptionPlan[]) => SetMetadata(REQUIRED_PLANS_KEY, plans);
export const RequireStandardDownloadPlan = () => RequirePlan('STANDARD');
export const RequirePremiumWatchPartyPlan = () => RequirePlan('PREMIUM');

interface SubscriptionGrpcService {
  getCurrentSubscription(request: { accountId: number }): Observable<{
    hasSubscription: boolean;
    subscription?: {
      plan?: {
        name?: string;
      };
    };
  }>;
}

@Injectable()
export class PlanGuard implements CanActivate {
  private subscriptionService: SubscriptionGrpcService;

  constructor(
    private readonly reflector: Reflector,
    @Inject(SUBSCRIPTION_CLIENT) private readonly subscriptionClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.subscriptionService = this.subscriptionClient.getService<SubscriptionGrpcService>('SubscriptionService');
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPlans = this.reflector.getAllAndOverride<SubscriptionPlan[]>(REQUIRED_PLANS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPlans?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const plan = await this.resolveCurrentPlan(request, requiredPlans);

    if (!plan || !requiredPlans.includes(plan)) {
      throw new ForbiddenException(`Required subscription plan: ${requiredPlans.join(' or ')}`);
    }

    request.user.plan = plan;
    return true;
  }

  private async resolveCurrentPlan(request: any, requiredPlans: SubscriptionPlan[]): Promise<SubscriptionPlan | null> {
    const tokenPlan = this.normalizePlan(request.user?.plan);
    if (tokenPlan && requiredPlans.includes(tokenPlan)) {
      return tokenPlan;
    }

    const accountId = Number(request.user?.accountId);
    if (!Number.isInteger(accountId) || accountId <= 0) {
      return tokenPlan;
    }

    const current = await callGrpc(this.subscriptionService.getCurrentSubscription({ accountId }));
    if (!current?.hasSubscription) {
      return tokenPlan;
    }

    return this.normalizePlan(current.subscription?.plan?.name) ?? tokenPlan;
  }

  private normalizePlan(value: unknown): SubscriptionPlan | null {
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
}
