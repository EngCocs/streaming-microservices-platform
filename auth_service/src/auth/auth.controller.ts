import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { AuthService } from './auth.service';
import { AccountRepository } from './repositories/account.repository';
import type {
  LoginRequest,
  LogoutRequest,
  OAuthLoginRequest,
  RefreshTokenRequest,
  RegisterRequest,
  ValidateTokenRequest,
  UpdateEmailRequest,
  ChangePasswordRequest,
} from './interfaces/auth-grpc.interface';

@Controller()
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly accountRepository: AccountRepository,
  ) {}

  @GrpcMethod('AuthService', 'Register')
  register(request: RegisterRequest) {
    return this.authService.register(request);
  }

  @GrpcMethod('AuthService', 'Login')
  login(request: LoginRequest) {
    return this.authService.login(request);
  }

  @GrpcMethod('AuthService', 'Logout')
  logout(request: LogoutRequest) {
    return this.authService.logout(request);
  }

  @GrpcMethod('AuthService', 'RefreshToken')
  refreshToken(request: RefreshTokenRequest) {
    return this.authService.refreshToken(request);
  }

  @GrpcMethod('AuthService', 'ValidateToken')
  validateToken(request: ValidateTokenRequest) {
    return this.authService.validateToken(request);
  }

  @GrpcMethod('AuthService', 'OAuthLogin')
  oauthLogin(request: OAuthLoginRequest) {
    return this.authService.oauthLogin(request);
  }

  @GrpcMethod('AuthService', 'UpdateEmail')
  updateEmail(request: UpdateEmailRequest) {
    return this.authService.updateEmail(request);
  }

  @GrpcMethod('AuthService', 'ChangePassword')
  changePassword(request: ChangePasswordRequest) {
    return this.authService.changePassword(request);
  }

  @GrpcMethod('AuthService', 'GetAllUsers')
  async getAllUsers(): Promise<{ users: Array<{ email: string }> }> {
    const emails = await this.accountRepository.findAllEmails();
    return { users: emails.map((email) => ({ email })) };
  }
}

