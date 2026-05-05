











import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { TestCase } from './test-case.entity';

export enum StepType {
  ACTION = 'action',
  ASSERTION = 'assertion',
  SETUP = 'setup',
  TEARDOWN = 'teardown',
}

@Entity('test_steps')
export class TestStep {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'test_case_id' })
  testCaseId: string;

  @Column({ name: 'step_number' })
  stepNumber: number;

  @Column({
    name: 'step_type',
    type: 'enum',
    enum: StepType,
    default: StepType.ACTION,
  })
  stepType: StepType;

  @Column()
  description: string;

  @Column({ name: 'expected_result', nullable: true })
  expectedResult: string;

  @Column('jsonb', { name: 'test_data', default: {} })
  testData: Record<string, any>;

  @Column({ name: 'playwright_code', nullable: true })
  playwrightCode: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => TestCase, (testCase) => testCase.testSteps, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'test_case_id' })
  testCase: TestCase;

  // Methods
  getTestData(key: string, defaultValue?: any): any {
    return this.testData?.[key] ?? defaultValue;
  }

  setTestData(key: string, value: any): void {
    if (!this.testData) {
      this.testData = {};
    }
    this.testData[key] = value;
  }

  isAction(): boolean {
    return this.stepType === StepType.ACTION;
  }

  isAssertion(): boolean {
    return this.stepType === StepType.ASSERTION;
  }

  isSetup(): boolean {
    return this.stepType === StepType.SETUP;
  }

  isTeardown(): boolean {
    return this.stepType === StepType.TEARDOWN;
  }

  hasPlaywrightCode(): boolean {
    return !!this.playwrightCode;
  }
}











