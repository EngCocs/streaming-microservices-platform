import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { callGrpc } from './grpc';
import { AUTH_CLIENT } from '../grpc/grpc-clients.module';

interface AuthGrpcService {
  validateToken(request: { accessToken: string }): Observable<{
    valid: boolean;
    accountId: string;
    email: string;
    role: string;
    plan: string;
    profileId: string;
    isChildProfile: boolean;
    parentalControlEnabled: boolean;
    maxAllowedRating: string;
    jwtId: string;
    expiresAt: number;
  }>;
}

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const role = request.user?.role;

    if (role !== 'admin') {
      throw new ForbiddenException('Admin role is required');
    }

    return true;
  }
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private authService: AuthGrpcService;

  constructor(@Inject(AUTH_CLIENT) private readonly authClient: ClientGrpc) {}

  onModuleInit() {
    this.authService = this.authClient.getService<AuthGrpcService>('AuthService');
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const header = request.headers.authorization as string | undefined;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;

    if (!token) {
      throw new UnauthorizedException('Missing bearer token');
    }

    const validation = await callGrpc(this.authService.validateToken({ accessToken: token }));
    if (!validation.valid) {
      throw new UnauthorizedException('Invalid token');
    }

    request.user = validation;
    request.accessToken = token;
    return true;
  }
}
