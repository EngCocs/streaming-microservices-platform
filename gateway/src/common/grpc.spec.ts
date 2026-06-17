import { HttpException, HttpStatus } from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { callGrpc } from './grpc';

describe('callGrpc', () => {
  it('resolves with the response when the observable succeeds', async () => {
    const response = { id: '1', name: 'Test' };
    const result = await callGrpc(of(response));
    expect(result).toEqual(response);
  });

  it('maps gRPC code 3 (INVALID_ARGUMENT) to HTTP 400', async () => {
    const err = { code: 3, details: 'Bad input' };
    await expect(callGrpc(throwError(() => err))).rejects.toBeInstanceOf(HttpException);

    try {
      await callGrpc(throwError(() => err));
    } catch (e: any) {
      expect(e.getStatus()).toBe(HttpStatus.BAD_REQUEST);
    }
  });

  it('maps gRPC code 5 (NOT_FOUND) to HTTP 404', async () => {
    const err = { code: 5, details: 'Not found' };
    try {
      await callGrpc(throwError(() => err));
    } catch (e: any) {
      expect(e.getStatus()).toBe(HttpStatus.NOT_FOUND);
    }
  });

  it('maps gRPC code 6 (ALREADY_EXISTS) to HTTP 409', async () => {
    const err = { code: 6, details: 'Conflict' };
    try {
      await callGrpc(throwError(() => err));
    } catch (e: any) {
      expect(e.getStatus()).toBe(HttpStatus.CONFLICT);
    }
  });

  it('maps gRPC code 7 (PERMISSION_DENIED) to HTTP 403', async () => {
    const err = { code: 7, details: 'Forbidden' };
    try {
      await callGrpc(throwError(() => err));
    } catch (e: any) {
      expect(e.getStatus()).toBe(HttpStatus.FORBIDDEN);
    }
  });

  it('maps gRPC code 16 (UNAUTHENTICATED) to HTTP 401', async () => {
    const err = { code: 16, details: 'Unauthorized' };
    try {
      await callGrpc(throwError(() => err));
    } catch (e: any) {
      expect(e.getStatus()).toBe(HttpStatus.UNAUTHORIZED);
    }
  });

  it('maps unknown gRPC codes to HTTP 502 BAD_GATEWAY', async () => {
    const err = { code: 99, details: 'Unknown error' };
    try {
      await callGrpc(throwError(() => err));
    } catch (e: any) {
      expect(e.getStatus()).toBe(HttpStatus.BAD_GATEWAY);
    }
  });

  it('uses error.message when details is absent', async () => {
    const err = { code: 3, message: 'fallback message' };
    try {
      await callGrpc(throwError(() => err));
    } catch (e: any) {
      const body = e.getResponse() as { message: string };
      expect(body.message).toBe('fallback message');
    }
  });

  it('falls back to generic message when both details and message are absent', async () => {
    const err = { code: 3 };
    try {
      await callGrpc(throwError(() => err));
    } catch (e: any) {
      const body = e.getResponse() as { message: string };
      expect(body.message).toBe('gRPC service error');
    }
  });

  it('includes grpcCode in the response body', async () => {
    const err = { code: 5, details: 'Not found' };
    try {
      await callGrpc(throwError(() => err));
    } catch (e: any) {
      const body = e.getResponse() as { grpcCode: number };
      expect(body.grpcCode).toBe(5);
    }
  });

  it('normalizes nested plain objects recursively', async () => {
    const response = { user: { id: '1', address: { city: 'GT' } } };
    const result = await callGrpc(of(response));
    expect(result).toEqual({ user: { id: '1', address: { city: 'GT' } } });
  });

  it('normalizes arrays recursively', async () => {
    const response = { items: [{ id: '1' }, { id: '2' }] };
    const result = await callGrpc(of(response));
    expect((result as any).items).toHaveLength(2);
  });

  it('converts Long-like objects to numbers', async () => {
    const longLike = { low: 42, high: 0, unsigned: false, toNumber: () => 42 };
    const response = { count: longLike };
    const result = await callGrpc(of(response)) as any;
    expect(result.count).toBe(42);
  });

  it('passes through primitive values unchanged', async () => {
    const result = await callGrpc(of(42 as any));
    expect(result).toBe(42);
  });

  it('passes through null unchanged', async () => {
    const result = await callGrpc(of(null as any));
    expect(result).toBeNull();
  });
});
