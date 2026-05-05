





















import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { TestExecution } from './test-execution.entity';
import { TestCase } from './test-case.entity';

export enum TestResultStatus {
  PASSED = 'passed',
  FAILED = 'failed',
  SKIPPED = 'skipped',
  BROKEN = 'broken',
}

@Entity('test_results')
export class TestResult {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'test_execution_id' })
  testExecutionId: string;

  @Column({ name: 'test_case_id' })
  testCaseId: string;

  @Column({
    type: 'enum',
    enum: TestResultStatus,
  })
  status: TestResultStatus;

  @Column({ name: 'execution_time_ms', nullable: true })
  executionTimeMs: number;

  @Column({ name: 'error_message', nullable: true })
  errorMessage: string;

  @Column({ name: 'stack_trace', nullable: true })
  stackTrace: string;

  @Column('jsonb', { name: 'screenshots', default: [] })
  screenshots: string[];

  @Column('jsonb', { name: 'videos', default: [] })
  videos: string[];

  @Column('jsonb', { name: 'logs', default: [] })
  logs: string[];

  @Column('jsonb', { name: 'step_results', default: [] })
  stepResults: Array<{
    stepId: string;
    status: TestResultStatus;
    executionTimeMs?: number;
    errorMessage?: string;
    screenshot?: string;
  }>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => TestExecution, (testExecution) => testExecution.testResults, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'test_execution_id' })
  testExecution: TestExecution;

  @ManyToOne(() => TestCase, (testCase) => testCase.testResults, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'test_case_id' })
  testCase: TestCase;

  // Methods
  isPassed(): boolean {
    return this.status === TestResultStatus.PASSED;
  }

  isFailed(): boolean {
    return this.status === TestResultStatus.FAILED;
  }

  isSkipped(): boolean {
    return this.status === TestResultStatus.SKIPPED;
  }

  isBroken(): boolean {
    return this.status === TestResultStatus.BROKEN;
  }

  getDuration(): number {
    return this.executionTimeMs || 0;
  }

  getDurationInSeconds(): number {
    return Math.round((this.executionTimeMs || 0) / 1000);
  }

  hasScreenshots(): boolean {
    return this.screenshots && this.screenshots.length > 0;
  }

  hasVideos(): boolean {
    return this.videos && this.videos.length > 0;
  }

  hasLogs(): boolean {
    return this.logs && this.logs.length > 0;
  }

  addScreenshot(screenshotPath: string): void {
    if (!this.screenshots) {
      this.screenshots = [];
    }
    this.screenshots.push(screenshotPath);
  }

  addVideo(videoPath: string): void {
    if (!this.videos) {
      this.videos = [];
    }
    this.videos.push(videoPath);
  }

  addLog(logMessage: string): void {
    if (!this.logs) {
      this.logs = [];
    }
    this.logs.push(`${new Date().toISOString()}: ${logMessage}`);
  }

  addStepResult(stepResult: {
    stepId: string;
    status: TestResultStatus;
    executionTimeMs?: number;
    errorMessage?: string;
    screenshot?: string;
  }): void {
    if (!this.stepResults) {
      this.stepResults = [];
    }
    this.stepResults.push(stepResult);
  }

  getFailedSteps(): Array<{
    stepId: string;
    status: TestResultStatus;
    executionTimeMs?: number;
    errorMessage?: string;
    screenshot?: string;
  }> {
    return this.stepResults?.filter(step => 
      step.status === TestResultStatus.FAILED || step.status === TestResultStatus.BROKEN
    ) || [];
  }

  getPassedStepsCount(): number {
    return this.stepResults?.filter(step => step.status === TestResultStatus.PASSED).length || 0;
  }

  getFailedStepsCount(): number {
    return this.stepResults?.filter(step => 
      step.status === TestResultStatus.FAILED || step.status === TestResultStatus.BROKEN
    ).length || 0;
  }

  getTotalStepsCount(): number {
    return this.stepResults?.length || 0;
  }
}





















