import { status } from '@grpc/grpc-js';
import { RpcException } from '@nestjs/microservices';

export function rpcError(
  error: string,
  message: string,
  code: status = status.INVALID_ARGUMENT,
): RpcException {
  return new RpcException({
    code,
    message: JSON.stringify({ error, message }),
  });
}

export function unimplemented(method: string): RpcException {
  return new RpcException({
    code: status.UNIMPLEMENTED,
    message: `${method} will be implemented in the next phase`,
  });
}
