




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
import { Project } from './project.entity';
import { User } from './user.entity';
import { TestCase } from './test-case.entity';
import { TestExecution } from './test-execution.entity';

export enum SuiteType {
  FUNCTIONAL = 'functional',
  REGRESSION = 'regression',
  SMOKE = 'smoke',
  INTEGRATION = 'integration',
}

@Entity('test_suites')
export class TestSuite {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'project_id' })
  projectId: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({
    name: 'suite_type',
    type: 'enum',
    enum: SuiteType,
    default: SuiteType.FUNCTIONAL,
  })
  suiteType: SuiteType;

  @Column('text', { array: true, default: [] })
  tags: string[];

  @Column('jsonb', { default: {} })
  configuration: Record<string, any>;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'created_by' })
  createdById: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => Project, (project) => project.testSuites, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @ManyToOne(() => User, (user) => user.createdTestSuites, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  @OneToMany(() => TestCase, (testCase) => testCase.testSuite)
  testCases: TestCase[];

  @OneToMany(() => TestExecution, (testExecution) => testExecution.testSuite)
  testExecutions: TestExecution[];

  // Methods
  getTestCasesCount(): number {
    return this.testCases?.length || 0;
  }

  getAutomatedTestCasesCount(): number {
    return this.testCases?.filter((tc) => tc.isAutomated).length || 0;
  }

  getExecutionsCount(): number {
    return this.testExecutions?.length || 0;
  }

  getLastExecution(): TestExecution | undefined {
    return this.testExecutions?.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0];
  }

  hasTag(tag: string): boolean {
    return this.tags?.includes(tag) || false;
  }

  addTag(tag: string): void {
    if (!this.tags) {
      this.tags = [];
    }
    if (!this.tags.includes(tag)) {
      this.tags.push(tag);
    }
  }

  removeTag(tag: string): void {
    if (this.tags) {
      this.tags = this.tags.filter((t) => t !== tag);
    }
  }

  getConfiguration(key: string, defaultValue?: any): any {
    return this.configuration?.[key] ?? defaultValue;
  }

  setConfiguration(key: string, value: any): void {
    if (!this.configuration) {
      this.configuration = {};
    }
    this.configuration[key] = value;
  }
}




