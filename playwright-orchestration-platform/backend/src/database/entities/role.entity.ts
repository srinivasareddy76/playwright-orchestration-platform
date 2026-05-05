




























import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { UserRole } from './user-role.entity';

export enum UserRoleType {
  ADMIN = 'admin',
  QA_ARCHITECT = 'qa_architect',
  QA_ENGINEER = 'qa_engineer',
  DEVELOPER = 'developer',
  BUSINESS_ANALYST = 'business_analyst',
  VIEWER = 'viewer',
}

@Entity('roles')
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: UserRoleType,
    unique: true,
  })
  name: UserRoleType;

  @Column({ nullable: true })
  description: string;

  @Column('jsonb', { default: [] })
  permissions: string[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @OneToMany(() => UserRole, (userRole) => userRole.role)
  userRoles: UserRole[];

  // Methods
  hasPermission(permission: string): boolean {
    return this.permissions.includes('*') || this.permissions.includes(permission);
  }

  addPermission(permission: string): void {
    if (!this.permissions.includes(permission)) {
      this.permissions.push(permission);
    }
  }

  removePermission(permission: string): void {
    this.permissions = this.permissions.filter((p) => p !== permission);
  }

  static getDefaultPermissions(role: UserRoleType): string[] {
    const permissionMap: Record<UserRoleType, string[]> = {
      [UserRoleType.ADMIN]: ['*'],
      [UserRoleType.QA_ARCHITECT]: [
        'projects:read',
        'projects:write',
        'test_suites:*',
        'test_cases:*',
        'executions:*',
        'reports:*',
        'jira:*',
        'secrets:read',
        'secrets:write',
      ],
      [UserRoleType.QA_ENGINEER]: [
        'projects:read',
        'test_suites:read',
        'test_cases:*',
        'executions:*',
        'reports:read',
        'jira:read',
      ],
      [UserRoleType.DEVELOPER]: [
        'projects:read',
        'test_suites:read',
        'test_cases:read',
        'executions:read',
        'reports:read',
      ],
      [UserRoleType.BUSINESS_ANALYST]: [
        'projects:read',
        'test_suites:read',
        'test_cases:read',
        'reports:read',
        'jira:read',
      ],
      [UserRoleType.VIEWER]: [
        'projects:read',
        'reports:read',
        'executions:read',
      ],
    };

    return permissionMap[role] || [];
  }
}





























