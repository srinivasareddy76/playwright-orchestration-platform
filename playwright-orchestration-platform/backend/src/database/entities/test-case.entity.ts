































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
import { User } from './user.entity';
import { JiraStory } from './jira-story.entity';
import { TestStep } from './test-step.entity';
import { GeneratedTest } from './generated-test.entity';
import { TestResult } from './test-result.entity';

export enum TestType {
  HAPPY_PATH = 'happy_path',
  NEGATIVE_PATH = 'negative_path',
  EDGE_CASE = 'edge_case',
}

export enum PriorityType {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum AutomationStatus {
  NOT_AUTOMATED = 'not_automated',
  IN_PROGRESS = 'in_progress',
  AUTOMATED = 'automated',
  MAINTENANCE_REQUIRED = 'maintenance_required',
}

@Entity('test_cases')
export class TestCase {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'test_suite_id' })
  testSuiteId: string;

  @Column({ name: 'jira_story_id', nullable: true })
  jiraStoryId: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({
    name: 'test_type',
    type: 'enum',
    enum: TestType,
    default: TestType.HAPPY_PATH,
  })
  testType: TestType;

  @Column({
    type: 'enum',
    enum: PriorityType,
    default: PriorityType.MEDIUM,
  })
  priority: PriorityType;

  @Column({ name: 'user_story', nullable: true })
  userStory: string;

  @Column({ name: 'acceptance_criteria', nullable: true })
  acceptanceCriteria: string;

  @Column({ name: 'gherkin_scenario', nullable: true })
  gherkinScenario: string;

  @Column({ name: 'manual_steps', nullable: true })
  manualSteps: string;

  @Column({ name: 'expected_result', nullable: true })
  expectedResult: string;

  @Column('jsonb', { name: 'test_data', default: {} })
  testData: Record<string, any>;

  @Column('text', { array: true, default: [] })
  tags: string[];

  @Column({ name: 'is_automated', default: false })
  isAutomated: boolean;

  @Column({
    name: 'automation_status',
    type: 'enum',
    enum: AutomationStatus,
    default: AutomationStatus.NOT_AUTOMATED,
  })
  automationStatus: AutomationStatus;

  @Column({ name: 'created_by' })
  createdById: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => TestSuite, (testSuite) => testSuite.testCases, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'test_suite_id' })
  testSuite: TestSuite;

  @ManyToOne(() => User, (user) => user.createdTestCases, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  @ManyToOne(() => JiraStory, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'jira_story_id' })
  jiraStory: JiraStory;

  @OneToMany(() => TestStep, (testStep) => testStep.testCase)
  testSteps: TestStep[];

  @OneToMany(() => GeneratedTest, (generatedTest) => generatedTest.testCase)
  generatedTests: GeneratedTest[];

  @OneToMany(() => TestResult, (testResult) => testResult.testCase)
  testResults: TestResult[];

  // Methods
  getStepsCount(): number {
    return this.testSteps?.length || 0;
  }

  getGeneratedTestsCount(): number {
    return this.generatedTests?.length || 0;
  }

  getExecutionsCount(): number {
    return this.testResults?.length || 0;
  }

  getLastExecution(): TestResult | undefined {
    return this.testResults?.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0];
  }

  getSuccessRate(): number {
    if (!this.testResults || this.testResults.length === 0) {
      return 0;
    }

    const passedCount = this.testResults.filter(result => result.status === 'passed').length;
    return (passedCount / this.testResults.length) * 100;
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

  getTestData(key: string, defaultValue?: any): any {
    return this.testData?.[key] ?? defaultValue;
  }

  setTestData(key: string, value: any): void {
    if (!this.testData) {
      this.testData = {};
    }
    this.testData[key] = value;
  }

  isHighPriority(): boolean {
    return this.priority === PriorityType.HIGH || this.priority === PriorityType.CRITICAL;
  }

  isCritical(): boolean {
    return this.priority === PriorityType.CRITICAL;
  }

  needsAutomation(): boolean {
    return this.automationStatus === AutomationStatus.NOT_AUTOMATED;
  }

  needsMaintenance(): boolean {
    return this.automationStatus === AutomationStatus.MAINTENANCE_REQUIRED;
  }
}































