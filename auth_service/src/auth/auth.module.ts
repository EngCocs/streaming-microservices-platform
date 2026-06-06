import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account, Profile, Session } from '../database/entities';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AccountRepository } from './repositories/account.repository';
import { SessionRepository } from './repositories/session.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([Account, Profile, Session]),
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'change_me',
      signOptions: {
        expiresIn: (process.env.JWT_EXPIRES_IN ?? '15m') as '15m',
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AccountRepository, SessionRepository],
  exports: [AuthService],
})
export class AuthModule {}
