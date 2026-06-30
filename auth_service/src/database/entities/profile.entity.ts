import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Account } from './account.entity';

@Entity({ name: 'profiles' })
@Index('idx_profiles_account_id', ['accountId'])
@Index('idx_profiles_account_name_normalized', ['accountId', 'nameNormalized'], {
  unique: true,
  where: 'active = true AND deleted_at IS NULL',
})
export class Profile {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'account_id', type: 'bigint' })
  accountId: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ name: 'name_normalized', type: 'varchar', length: 100 })
  nameNormalized: string;

  @Column({ name: 'avatar_url', type: 'varchar', length: 500, nullable: true })
  avatarUrl: string | null;

  @Column({ name: 'is_default', type: 'boolean', default: false })
  isDefault: boolean;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ name: 'is_child', type: 'boolean', default: false })
  isChild: boolean;

  @Column({ name: 'parental_control_enabled', type: 'boolean', default: false })
  parentalControlEnabled: boolean;

  @Column({ name: 'parental_pin_hash', type: 'varchar', length: 255, nullable: true })
  parentalPinHash: string | null;

  @Column({ name: 'max_allowed_rating', type: 'varchar', length: 20, default: 'ALL' })
  maxAllowedRating: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date | null;

  @ManyToOne(() => Account, (account) => account.profiles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'account_id' })
  account: Account;
}
