import { status } from '@grpc/grpc-js';
import { RpcException } from '@nestjs/microservices';
import { rpcError, unimplemented } from './rpc-error';

describe('rpcError', () => {
  it('returns an RpcException instance', () => {
    expect(rpcError('SOME_ERROR', 'something failed')).toBeInstanceOf(RpcException);
  });

  it('serializes error and message as JSON in the exception payload', () => {
    const err = rpcError('EMAIL_ALREADY_REGISTERED', 'El correo ya esta registrado');
    const error = err.getError() as { code: number; message: string };
    const parsed = JSON.parse(error.message);
    expect(parsed.error).toBe('EMAIL_ALREADY_REGISTERED');
    expect(parsed.message).toBe('El correo ya esta registrado');
  });

  it('defaults to INVALID_ARGUMENT gRPC code when none is provided', () => {
    const err = rpcError('ANY_ERROR', 'msg');
    const error = err.getError() as { code: number };
    expect(error.code).toBe(status.INVALID_ARGUMENT);
  });

  it('uses the provided gRPC status code', () => {
    const err = rpcError('UNAUTHORIZED', 'no access', status.UNAUTHENTICATED);
    const error = err.getError() as { code: number };
    expect(error.code).toBe(status.UNAUTHENTICATED);
  });

  it('supports ALREADY_EXISTS status', () => {
    const err = rpcError('DUPLICATE', 'duplicate found', status.ALREADY_EXISTS);
    const error = err.getError() as { code: number };
    expect(error.code).toBe(status.ALREADY_EXISTS);
  });

  it('supports NOT_FOUND status', () => {
    const err = rpcError('NOT_FOUND', 'not found', status.NOT_FOUND);
    const error = err.getError() as { code: number };
    expect(error.code).toBe(status.NOT_FOUND);
  });
});

describe('unimplemented', () => {
  it('returns an RpcException with UNIMPLEMENTED code', () => {
    const err = unimplemented('SomeMethod');
    expect(err).toBeInstanceOf(RpcException);
    const error = err.getError() as { code: number };
    expect(error.code).toBe(status.UNIMPLEMENTED);
  });

  it('includes the method name in the message', () => {
    const err = unimplemented('GetUsers');
    const error = err.getError() as { message: string };
    expect(error.message).toContain('GetUsers');
  });
});
