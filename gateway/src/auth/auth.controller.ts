import { Body, Controller, Delete, Get, Inject, Param, Patch, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { ApiBearerAuth, ApiBody, ApiCookieAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Observable } from 'rxjs';
import { JwtAuthGuard } from '../common/auth.guard';
import { callGrpc } from '../common/grpc';
import { AUTH_CLIENT } from '../grpc/grpc-clients.module';

interface AuthGrpcService {
  register(request: any): Observable<any>;
  login(request: any): Observable<any>;
  logout(request: any): Observable<any>;
  refreshToken(request: any): Observable<any>;
  oAuthLogin?: (request: any) => Observable<any>;
  OAuthLogin?: (request: any) => Observable<any>;
}

interface ProfileGrpcService {
  createProfile(request: any): Observable<any>;
  listProfiles(request: any): Observable<any>;
  updateProfile(request: any): Observable<any>;
  deleteProfile(request: any): Observable<any>;
}

@Controller()
@ApiTags('Auth')
export class AuthController {
  private authService: AuthGrpcService;
  private profileService: ProfileGrpcService;

  constructor(@Inject(AUTH_CLIENT) private readonly authClient: ClientGrpc) {}

  onModuleInit() {
    this.authService = this.authClient.getService<AuthGrpcService>('AuthService');
    this.profileService = this.authClient.getService<ProfileGrpcService>('ProfileService');
  }

  @Post('auth/register')
  @ApiOperation({ summary: 'Registrar cuenta y crear perfil default' })
  @ApiBody({
    schema: {
      example: { name: 'Jhon', email: 'jhon@test.com', password: 'password123' },
    },
  })
  async register(@Body() body: any, @Req() req: any, @Res({ passthrough: true }) res: Response) {
    const result = await callGrpc(this.authService.register({
      ...body,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] ?? '',
    }));
    this.setRefreshCookie(res, result.refreshToken);
    return result;
  }

  @Post('auth/login')
  @ApiOperation({ summary: 'Iniciar sesion' })
  @ApiBody({
    schema: {
      example: { email: 'jhon@test.com', password: 'password123', deviceInfo: 'Chrome Linux' },
    },
  })
  async login(@Body() body: any, @Req() req: any, @Res({ passthrough: true }) res: Response) {
    const result = await callGrpc(this.authService.login({
      ...body,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] ?? '',
      deviceInfo: body.deviceInfo ?? req.headers['user-agent'] ?? '',
    }));
    this.setRefreshCookie(res, result.refreshToken);
    return result;
  }

  @Post('auth/oauth')
  @ApiOperation({ summary: 'Iniciar sesion con OAuth' })
  @ApiBody({
    schema: {
      example: {
        provider: 'google',
        oauthId: 'google-user-id',
        email: 'jhon@test.com',
        name: 'Jhon',
        emailVerified: true,
      },
    },
  })
  async oauth(@Body() body: any, @Req() req: any, @Res({ passthrough: true }) res: Response) {
    const oauthLogin = this.authService.oAuthLogin ?? this.authService.OAuthLogin;
    if (!oauthLogin) {
      throw new Error('OAuthLogin gRPC method is not available');
    }

    const result = await callGrpc<any>(oauthLogin.call(this.authService, {
      ...body,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] ?? '',
    }));
    this.setRefreshCookie(res, result.refreshToken);
    return result;
  }

  @Post('auth/refresh')
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Renovar access token usando refresh token' })
  @ApiBody({
    required: false,
    schema: { example: { refreshToken: 'opcional-si-viene-en-cookie' } },
  })
  async refresh(@Body() body: any, @Req() req: any, @Res({ passthrough: true }) res: Response) {
    const refreshToken = body.refreshToken ?? req.cookies?.[this.cookieName()];
    const result = await callGrpc(this.authService.refreshToken({
      refreshToken,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] ?? '',
    }));
    this.setRefreshCookie(res, result.refreshToken);
    return result;
  }

  @Post('auth/logout')
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Cerrar sesion y revocar refresh token' })
  @ApiBody({
    required: false,
    schema: { example: { refreshToken: 'opcional-si-viene-en-cookie' } },
  })
  async logout(@Body() body: any, @Req() req: any, @Res({ passthrough: true }) res: Response) {
    const refreshToken = body.refreshToken ?? req.cookies?.[this.cookieName()];
    const result = await callGrpc(this.authService.logout({ refreshToken }));
    res.clearCookie(this.cookieName());
    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Get('profiles')
  @ApiTags('Profiles')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Listar perfiles de la cuenta autenticada' })
  listProfiles(@Req() req: any) {
    return callGrpc(this.profileService.listProfiles({ accountId: req.user.accountId }));
  }

  @UseGuards(JwtAuthGuard)
  @Post('profiles')
  @ApiTags('Profiles')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Crear perfil' })
  @ApiBody({ schema: { example: { name: 'Kids', avatarUrl: 'https://example.com/avatar.png' } } })
  createProfile(@Body() body: any, @Req() req: any) {
    return callGrpc(this.profileService.createProfile({ ...body, accountId: req.user.accountId }));
  }

  @UseGuards(JwtAuthGuard)
  @Patch('profiles/:profileId')
  @ApiTags('Profiles')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Actualizar perfil' })
  @ApiParam({ name: 'profileId', example: '1' })
  @ApiBody({ schema: { example: { name: 'Principal', avatarUrl: 'https://example.com/avatar.png' } } })
  updateProfile(@Param('profileId') profileId: string, @Body() body: any, @Req() req: any) {
    return callGrpc(this.profileService.updateProfile({ ...body, accountId: req.user.accountId, profileId }));
  }

  @UseGuards(JwtAuthGuard)
  @Delete('profiles/:profileId')
  @ApiTags('Profiles')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Eliminar perfil' })
  @ApiParam({ name: 'profileId', example: '1' })
  deleteProfile(@Param('profileId') profileId: string, @Req() req: any) {
    return callGrpc(this.profileService.deleteProfile({ accountId: req.user.accountId, profileId }));
  }

  private setRefreshCookie(res: Response, refreshToken?: string) {
    if (!refreshToken) return;
    res.cookie(this.cookieName(), refreshToken, {
      httpOnly: true,
      secure: process.env.COOKIE_SECURE === 'true',
      sameSite: (process.env.COOKIE_SAME_SITE as 'lax' | 'strict' | 'none') ?? 'lax',
      path: '/',
    });
  }

  private cookieName() {
    return process.env.COOKIE_NAME ?? 'refresh_token';
  }
}
