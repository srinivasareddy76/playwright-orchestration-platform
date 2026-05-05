









































import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Application } from './application.entity';
import { JiraConnection } from './jira-connection.entity';
import { TestSuite } from './test-suite.entity';
import { SecretReference } from './secret-reference.entity';
import { UserRole } from './user-role.entity';

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ name: 'owner_id' })
  ownerId: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column('jsonb', { default: {} })
  settings: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => User, (user) => user.ownedProjects, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @OneToMany(() => Application, (application) => application.project)
  applications: Application[];

  @OneToMany(() => JiraConnection, (jiraConnection) => jiraConnection.project)
  jiraConnections: JiraConnection[];

  @OneToMany(() => TestSuite, (testSuite) => testSuite.project)
  testSuites: TestSuite[];

  @OneToMany(() => SecretReference, (secretReference) => secretReference.project)
  secretReferences: SecretReference[];

  @OneToMany(() => UserRole, (userRole) => userRole.project)
  userRoles: UserRole[];

  // Methods
  getActiveMembersCount(): number {
    return this.userRoles?.length || 0;
  }

  getActiveApplicationsCount(): number {
    return this.applications?.filter((app) => app.isActive).length || 0;
  }

  getActiveTestSuitesCount(): number {
    return this.testSuites?.filter((suite) => suite.isActive).length || 0;
  }

  hasJiraIntegration(): boolean {
    return this.jiraConnections?.some((conn) => conn.isActive) || false;
  }

  getSetting(key: string, defaultValue?: any): any {
    return this.settings?.[key] ?? defaultValue;
  }

  setSetting(key: string, value: any): void {
    if (!this.settings) {
      this.settings = {};
    }
    this.settings[key] = value;
  }

  removeSetting(key: string): void {
    if (this.settings && key in this.settings) {
      delete this.settings[key];
    }
  }
}









































