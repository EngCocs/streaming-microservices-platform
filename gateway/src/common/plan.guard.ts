import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export const REQUIRED_PLANS_KEY = 'requiredPlans';
export type SubscriptionPlan = 'BASIC' | 'STANDARD' | 'PREMIUM';

export const RequirePlan = (...plans: SubscriptionPlan[]) => SetMetadata(REQUIRED_PLANS_KEY, plans);

@Injectable()
export class PlanGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPlans = this.reflector.getAllAndOverride<SubscriptionPlan[]>(REQUIRED_PLANS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPlans?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const plan = String(request.user?.plan ?? '').toUpperCase();

    if (!requiredPlans.includes(plan as SubscriptionPlan)) {
      throw new ForbiddenException(`Required subscription plan: ${requiredPlans.join(' or ')}`);
    }

    return true;
  }
}
