import { CallHandler, ExecutionContext } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { of } from 'rxjs';
import { GrpcBusinessRulesInterceptor } from './grpc-business-rules.interceptor';

function context(data: Record<string, unknown>): ExecutionContext {
  return {
    switchToRpc: () => ({ getData: () => data }),
  } as unknown as ExecutionContext;
}

describe('GrpcBusinessRulesInterceptor', () => {
  const next: CallHandler = { handle: jest.fn(() => of(true)) };

  beforeEach(() => jest.clearAllMocks());

  it('rejects SaveProgress without authorized account context', () => {
    const interceptor = new GrpcBusinessRulesInterceptor();

    expect(() => interceptor.intercept(context({ minuteStopped: 1 }), next)).toThrow(RpcException);
  });

  it('rejects child playback above allowed rating without PIN validation', () => {
    const interceptor = new GrpcBusinessRulesInterceptor();

    expect(() => interceptor.intercept(context({
      accountId: 1,
      minuteStopped: 1,
      isChildProfile: true,
      contentAgeRating: 'R',
      maxAllowedRating: 'PG13',
      parentalPinValidated: false,
    }), next)).toThrow(RpcException);
  });

  it('allows child playback above allowed rating after PIN validation', () => {
    const interceptor = new GrpcBusinessRulesInterceptor();

    expect(interceptor.intercept(context({
      accountId: 1,
      minuteStopped: 1,
      isChildProfile: true,
      contentAgeRating: 'R',
      maxAllowedRating: 'PG13',
      parentalPinValidated: true,
    }), next)).toBeDefined();
    expect(next.handle).toHaveBeenCalled();
  });
});
