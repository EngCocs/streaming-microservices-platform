import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from '../../database/entities';

@Injectable()
export class AccountRepository {
  constructor(
    @InjectRepository(Account)
    private readonly repository: Repository<Account>,
  ) {}

  findByEmail(email: string): Promise<Account | null> {
    return this.repository.findOne({ where: { email: email.toLowerCase() } });
  }

  findById(id: string): Promise<Account | null> {
    return this.repository.findOne({ where: { id } });
  }

  findByOAuth(provider: string, oauthId: string): Promise<Account | null> {
    return this.repository.findOne({
      where: { oauthProvider: provider, oauthId },
    });
  }
}
