


























import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', nullable: true })
  userId: string;

  @Column()
  action: string;

  @Column({ name: 'resource_type' })
  resourceType: string;

  @Column({ name: 'resource_id', nullable: true })
  resourceId: string;

  @Column('jsonb', { name: 'old_values', nullable: true })
  oldValues: Record<string, any>;

  @Column('jsonb', { name: 'new_values', nullable: true })
  newValues: Record<string, any>;

  @Column('inet', { name: 'ip_address', nullable: true })
  ipAddress: string;

  @Column({ name: 'user_agent', nullable: true })
  userAgent: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relationships
  @ManyToOne(() => User, (user) => user.auditLogs, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  // Methods
  getChangedFields(): string[] {
    if (!this.oldValues || !this.newValues) {
      return [];
    }

    const changedFields: string[] = [];
    const allKeys = new Set([
      ...Object.keys(this.oldValues),
      ...Object.keys(this.newValues),
    ]);

    allKeys.forEach((key) => {
      if (this.oldValues[key] !== this.newValues[key]) {
        changedFields.push(key);
      }
    });

    return changedFields;
  }

  isCreate(): boolean {
    return this.action === 'CREATE' || this.action === 'REGISTER';
  }

  isUpdate(): boolean {
    return this.action === 'UPDATE';
  }

  isDelete(): boolean {
    return this.action === 'DELETE';
  }

  isAuthAction(): boolean {
    return ['LOGIN', 'LOGOUT', 'REGISTER', 'CHANGE_PASSWORD'].includes(this.action);
  }
}


























