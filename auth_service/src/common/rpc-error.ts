import { status } from '@grpc/grpc-js';
import { RpcException } from '@nestjs/microservices';

export function unimplemented(method: string): RpcException {
  return new RpcException({
    code: status.UNIMPLEMENTED,
    message: `${method} will be implemented in the next phase`,
  });
}
