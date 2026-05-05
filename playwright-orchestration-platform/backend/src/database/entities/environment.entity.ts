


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
import { Application } from './application.entity';
import { TestExecution } from './test-execution.entity';

export enum EnvironmentType {
  DEV = 'dev',
  QA = 'qa',
  UAT = 'uat',
  STAGING = 'staging',
  PRODUCTION = 'production',
}

@Entity('environments')
export class Environment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'application_id' })
  applicationId: string;

  @Column({
    type: 'enum',
    enum: EnvironmentType,
  })
  name: EnvironmentType;

  @Column({ nullable: true })
  url: string;

  @Column({ name: 'database_config_secret', nullable: true })
  databaseConfigSecret: string;

  @Column({ name: 'credentials_secret', nullable: true })
  credentialsSecret: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column('jsonb', { default: {} })
  configuration: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => Application, (application) => application.environments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'application_id' })
  application: Application;

  @OneToMany(() => TestExecution, (testExecution) => testExecution.environment)
  testExecutions: TestExecution[];

  // Methods
  getConfiguration(key: string, defaultValue?: any): any {
    return this.configuration?.[key] ?? defaultValue;
  }

  setConfiguration(key: string, value: any): void {
    if (!this.configuration) {
      this.configuration = {};
    }
    this.configuration[key] = value;
  }

  removeConfiguration(key: string): void {
    if (this.configuration && key in this.configuration) {
      delete this.configuration[key];
    }
  }

  isProduction(): boolean {
    return this.name === EnvironmentType.PRODUCTION;
  }

  isDevelopment(): boolean {
    return this.name === EnvironmentType.DEV;
  }

  getExecutionsCount(): number {
    return this.testExecutions?.length || 0;
  }
}


