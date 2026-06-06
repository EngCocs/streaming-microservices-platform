import { Injectable } from '@nestjs/common';
import { unimplemented } from '../common/rpc-error';
import type {
  LoginRequest,
  LogoutRequest,
  OAuthLoginRequest,
  RefreshTokenRequest,
  RegisterRequest,
  ValidateTokenRequest,
} from './interfaces/auth-grpc.interface';

@Injectable()
export class AuthService {
  register(_request: RegisterRequest): never {
    throw unimplemented('AuthService.Register');
  }

  login(_request: LoginRequest): never {
    throw unimplemented('AuthService.Login');
  }

  logout(_request: LogoutRequest): never {
    throw unimplemented('AuthService.Logout');
  }

  refreshToken(_request: RefreshTokenRequest): never {
    throw unimplemented('AuthService.RefreshToken');
  }

  validateToken(_request: ValidateTokenRequest): never {
    throw unimplemented('AuthService.ValidateToken');
  }

  oauthLogin(_request: OAuthLoginRequest): never {
    throw unimplemented('AuthService.OAuthLogin');
  }
}
