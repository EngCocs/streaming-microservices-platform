import { HttpException, HttpStatus } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';

export function callGrpc<T>(call: Observable<T>): Promise<T> {
  return firstValueFrom(call).then((response) => normalizeGrpcResponse(response) as T).catch((error: any) => {
    const code = Number(error?.code);
    const message = error?.details || error?.message || 'gRPC service error';

    const statusByGrpcCode: Record<number, HttpStatus> = {
      3: HttpStatus.BAD_REQUEST,
      5: HttpStatus.NOT_FOUND,
      6: HttpStatus.CONFLICT,
      7: HttpStatus.FORBIDDEN,
      16: HttpStatus.UNAUTHORIZED,
    };

    throw new HttpException(
      { message, grpcCode: Number.isNaN(code) ? undefined : code },
      statusByGrpcCode[code] ?? HttpStatus.BAD_GATEWAY,
    );
  });
}

function normalizeGrpcResponse(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalizeGrpcResponse);
  }

  if (!value || typeof value !== 'object') {
    return value;
  }

  if (isLongLike(value)) {
    return value.toNumber();
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, normalizeGrpcResponse(item)]),
  );
}

function isLongLike(value: object): value is { toNumber: () => number } {
  return (
    'low' in value &&
    'high' in value &&
    'unsigned' in value &&
    'toNumber' in value &&
    typeof value.toNumber === 'function'
  );
}
