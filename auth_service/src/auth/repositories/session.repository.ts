import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Session } from '../../database/entities';

export interface CreateSessionInput {
  accountId: string;
  jwtId: string;
  refreshTokenHash: string;
  expiresAt: Date;
  deviceInfo?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class SessionRepository {
  constructor(
    @InjectRepository(Session)
    private readonly repository: Repository<Session>,
  ) {}

  findActiveByJwtId(jwtId: string): Promise<Session | null> {
    return this.repository.findOne({
      where: { jwtId, revokedAt: IsNull() },
    });
  }

  create(input: CreateSessionInput): Promise<Session> {
    return this.repository.save(
      this.repository.create({
        accountId: input.accountId,
        jwtId: input.jwtId,
        refreshTokenHash: input.refreshTokenHash,
        expiresAt: input.expiresAt,
        deviceInfo: input.deviceInfo ?? null,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
        revokedAt: null,
      }),
    );
  }

  findActiveByRefreshTokenHash(refreshTokenHash: string): Promise<Session | null> {
    return this.repository.findOne({
      where: { refreshTokenHash, revokedAt: IsNull() },
      relations: { account: true },
    });
  }

  async revoke(session: Session): Promise<Session> {
    session.revokedAt = new Date();
    return this.repository.save(session);
  }
}
