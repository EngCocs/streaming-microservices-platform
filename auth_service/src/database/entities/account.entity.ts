import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CredentialAudit } from './credential-audit.entity';
import { Profile } from './profile.entity';
import { Session } from './session.entity';

export enum AccountStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  DELETED = 'DELETED',
}

export enum AccountRole {
  USER = 'user',
  ADMIN = 'admin',
}

@Entity({ name: 'accounts' })
@Index('idx_accounts_oauth_identity', ['oauthProvider', 'oauthId'], {
  unique: true,
  where: 'oauth_provider IS NOT NULL AND oauth_id IS NOT NULL',
})
export class Account {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Index('idx_accounts_email_unique', { unique: true })
  @Column({ type: 'varchar', length: 150 })
  email: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255, nullable: true })
  passwordHash: string | null;

  @Column({ type: 'varchar', length: 30, default: AccountRole.USER })
  role: AccountRole;

  @Column({ type: 'varchar', length: 30, default: AccountStatus.ACTIVE })
  status: AccountStatus;

  @Column({ name: 'email_verified', type: 'boolean', default: false })
  emailVerified: boolean;

  @Column({ name: 'oauth_provider', type: 'varchar', length: 50, nullable: true })
  oauthProvider: string | null;

  @Column({ name: 'oauth_id', type: 'varchar', length: 200, nullable: true })
  oauthId: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @OneToMany(() => Profile, (profile) => profile.account)
  profiles: Profile[];

  @OneToMany(() => Session, (session) => session.account)
  sessions: Session[];

  @OneToMany(() => CredentialAudit, (audit) => audit.account)
  credentialAudits: CredentialAudit[];
}
