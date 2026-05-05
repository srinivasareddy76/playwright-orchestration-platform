
























import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import * as bcrypt from 'bcrypt';
import { UserRole } from './user-role.entity';
import { Project } from './project.entity';
import { TestSuite } from './test-suite.entity';
import { TestCase } from './test-case.entity';
import { TestExecution } from './test-execution.entity';
import { GeneratedTest } from './generated-test.entity';
import { SecretReference } from './secret-reference.entity';
import { AuditLog } from './audit-log.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ unique: true })
  username: string;

  @Column({ name: 'first_name' })
  firstName: string;

  @Column({ name: 'last_name' })
  lastName: string;

  @Column({ name: 'password_hash' })
  @Exclude()
  passwordHash: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'email_verified', default: false })
  emailVerified: boolean;

  @Column({ name: 'last_login_at', nullable: true })
  lastLoginAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @OneToMany(() => UserRole, (userRole) => userRole.user)
  userRoles: UserRole[];

  @OneToMany(() => Project, (project) => project.owner)
  ownedProjects: Project[];

  @OneToMany(() => TestSuite, (testSuite) => testSuite.createdBy)
  createdTestSuites: TestSuite[];

  @OneToMany(() => TestCase, (testCase) => testCase.createdBy)
  createdTestCases: TestCase[];

  @OneToMany(() => TestExecution, (testExecution) => testExecution.startedBy)
  startedExecutions: TestExecution[];

  @OneToMany(() => GeneratedTest, (generatedTest) => generatedTest.generatedBy)
  generatedTests: GeneratedTest[];

  @OneToMany(() => SecretReference, (secretReference) => secretReference.createdBy)
  createdSecrets: SecretReference[];

  @OneToMany(() => AuditLog, (auditLog) => auditLog.user)
  auditLogs: AuditLog[];

  // Virtual properties
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }

  // Methods
  @BeforeInsert()
  @BeforeUpdate()
  async hashPassword(): Promise<void> {
    if (this.passwordHash && !this.passwordHash.startsWith('$2b$')) {
      const saltRounds = 12;
      this.passwordHash = await bcrypt.hash(this.passwordHash, saltRounds);
    }
  }

  async validatePassword(password: string): Promise<boolean> {
    return bcrypt.compare(password, this.passwordHash);
  }

  async updateLastLogin(): Promise<void> {
    this.lastLoginAt = new Date();
  }

  hasRole(roleName: string, projectId?: string): boolean {
    return this.userRoles.some(
      (userRole) =>
        userRole.role.name === roleName &&
        (projectId ? userRole.projectId === projectId : true),
    );
  }

  getRolesForProject(projectId: string): string[] {
    return this.userRoles
      .filter((userRole) => userRole.projectId === projectId)
      .map((userRole) => userRole.role.name);
  }

  getGlobalRoles(): string[] {
    return this.userRoles
      .filter((userRole) => !userRole.projectId)
      .map((userRole) => userRole.role.name);
  }
}

























