
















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
import { TestSuite } from './test-suite.entity';
import { Environment } from './environment.entity';
import { User } from './user.entity';
import { TestResult } from './test-result.entity';

export enum ExecutionStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum ExecutionTrigger {
  MANUAL = 'manual',
  SCHEDULED = 'scheduled',
  CI_CD = 'ci_cd',
  API = 'api',
}

@Entity('test_executions')
export class TestExecution {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'test_suite_id' })
  testSuiteId: string;

  @Column({ name: 'environment_id' })
  environmentId: string;

  @Column({ name: 'started_by' })
  startedById: string;

  @Column()
  name: string;

  @Column({
    type: 'enum',
    enum: ExecutionStatus,
    default: ExecutionStatus.PENDING,
  })
  status: ExecutionStatus;

  @Column({
    name: 'trigger_type',
    type: 'enum',
    enum: ExecutionTrigger,
    default: ExecutionTrigger.MANUAL,
  })
  triggerType: ExecutionTrigger;

  @Column('jsonb', { default: {} })
  configuration: Record<string, any>;

  @Column({ name: 'started_at', nullable: true })
  startedAt: Date;

  @Column({ name: 'completed_at', nullable: true })
  completedAt: Date;

  @Column({ name: 'total_tests', default: 0 })
  totalTests: number;

  @Column({ name: 'passed_tests', default: 0 })
  passedTests: number;

  @Column({ name: 'failed_tests', default: 0 })
  failedTests: number;

  @Column({ name: 'skipped_tests', default: 0 })
  skippedTests: number;

  @Column({ name: 'execution_time_ms', nullable: true })
  executionTimeMs: number;

  @Column({ name: 'error_message', nullable: true })
  errorMessage: string;

  @Column('jsonb', { name: 'execution_logs', default: [] })
  executionLogs: string[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => TestSuite, (testSuite) => testSuite.testExecutions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'test_suite_id' })
  testSuite: TestSuite;

  @ManyToOne(() => Environment, (environment) => environment.testExecutions, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'environment_id' })
  environment: Environment;

  @ManyToOne(() => User, (user) => user.startedExecutions, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'started_by' })
  startedBy: User;

  @OneToMany(() => TestResult, (testResult) => testResult.testExecution)
  testResults: TestResult[];

  // Methods
  getSuccessRate(): number {
    if (this.totalTests === 0) {
      return 0;
    }
    return (this.passedTests / this.totalTests) * 100;
  }

  getFailureRate(): number {
    if (this.totalTests === 0) {
      return 0;
    }
    return (this.failedTests / this.totalTests) * 100;
  }

  getDuration(): number {
    return this.executionTimeMs || 0;
  }

  getDurationInSeconds(): number {
    return Math.round((this.executionTimeMs || 0) / 1000);
  }

  getDurationInMinutes(): number {
    return Math.round((this.executionTimeMs || 0) / 60000);
  }

  isCompleted(): boolean {
    return this.status === ExecutionStatus.COMPLETED;
  }

  isFailed(): boolean {
    return this.status === ExecutionStatus.FAILED;
  }

  isRunning(): boolean {
    return this.status === ExecutionStatus.RUNNING;
  }

  isPending(): boolean {
    return this.status === ExecutionStatus.PENDING;
  }

  isCancelled(): boolean {
    return this.status === ExecutionStatus.CANCELLED;
  }

  addLog(message: string): void {
    if (!this.executionLogs) {
      this.executionLogs = [];
    }
    this.executionLogs.push(`${new Date().toISOString()}: ${message}`);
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

  updateStats(passed: number, failed: number, skipped: number): void {
    this.passedTests = passed;
    this.failedTests = failed;
    this.skippedTests = skipped;
    this.totalTests = passed + failed + skipped;
  }

  markAsStarted(): void {
    this.status = ExecutionStatus.RUNNING;
    this.startedAt = new Date();
  }

  markAsCompleted(): void {
    this.status = ExecutionStatus.COMPLETED;
    this.completedAt = new Date();
    if (this.startedAt) {
      this.executionTimeMs = this.completedAt.getTime() - this.startedAt.getTime();
    }
  }

  markAsFailed(errorMessage?: string): void {
    this.status = ExecutionStatus.FAILED;
    this.completedAt = new Date();
    if (errorMessage) {
      this.errorMessage = errorMessage;
    }
    if (this.startedAt) {
      this.executionTimeMs = this.completedAt.getTime() - this.startedAt.getTime();
    }
  }

  markAsCancelled(): void {
    this.status = ExecutionStatus.CANCELLED;
    this.completedAt = new Date();
    if (this.startedAt) {
      this.executionTimeMs = this.completedAt.getTime() - this.startedAt.getTime();
    }
  }
}
















