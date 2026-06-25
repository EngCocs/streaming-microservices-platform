import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { Observable } from 'rxjs';

@Injectable()
export class GrpcBusinessRulesInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const data = context.switchToRpc().getData<Record<string, unknown>>();

    if (this.isSaveProgress(data)) {
      this.requireAuthorizedPlaybackContext(data);
      this.enforceParentalPolicy(data);
    }

    return next.handle();
  }

  private isSaveProgress(data: Record<string, unknown>): boolean {
    return 'minute_stopped' in data || 'minuteStopped' in data;
  }

  private requireAuthorizedPlaybackContext(data: Record<string, unknown>): void {
    const accountId = Number(data.account_id ?? data.accountId ?? 0);
    if (!Number.isInteger(accountId) || accountId <= 0) {
      throw new RpcException({ code: status.PERMISSION_DENIED, message: 'Authorized account context is required' });
    }
  }

  private enforceParentalPolicy(data: Record<string, unknown>): void {
    const isChildProfile = Boolean(data.is_child_profile ?? data.isChildProfile);
    if (!isChildProfile) return;

    const contentRating = this.ratingLevel(data.content_age_rating ?? data.contentAgeRating);
    const allowedRating = this.ratingLevel(data.max_allowed_rating ?? data.maxAllowedRating);
    const parentalPinValidated = Boolean(data.parental_pin_validated ?? data.parentalPinValidated);

    if (contentRating > allowedRating && !parentalPinValidated) {
      throw new RpcException({ code: status.PERMISSION_DENIED, message: 'Parental PIN validation is required' });
    }
  }

  private ratingLevel(value: unknown): number {
    const normalized = String(value ?? 'ALL').trim().toUpperCase().replace('-', '');
    if (normalized === 'R') return 2;
    if (normalized === 'PG13') return 1;
    return 0;
  }
}
