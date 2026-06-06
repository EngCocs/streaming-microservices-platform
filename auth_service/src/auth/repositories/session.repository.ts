import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Session } from '../../database/entities';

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
}
