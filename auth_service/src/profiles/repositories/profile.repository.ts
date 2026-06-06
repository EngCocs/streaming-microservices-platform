import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Profile } from '../../database/entities';

@Injectable()
export class ProfileRepository {
  constructor(
    @InjectRepository(Profile)
    private readonly repository: Repository<Profile>,
  ) {}

  listActiveByAccount(accountId: string): Promise<Profile[]> {
    return this.repository.find({
      where: { accountId, deletedAt: IsNull() },
      order: { createdAt: 'ASC' },
    });
  }

  countActiveByAccount(accountId: string): Promise<number> {
    return this.repository.count({ where: { accountId, deletedAt: IsNull() } });
  }
}
