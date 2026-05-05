


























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
import { User } from './user.entity';

export enum GenerationStatus {
  PENDING = 'pending',
  GENERATING = 'generating',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum GenerationType {
  PLAYWRIGHT = 'playwright',
  CYPRESS = 'cypress',
  SELENIUM = 'selenium',
}

@Entity('generated_tests')
export class GeneratedTest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'test_case_id' })
  testCaseId: string;

  @Column({ name: 'generated_by' })
  generatedById: string;

  @Column({
    name: 'generation_type',
    type: 'enum',
    enum: GenerationType,
    default: GenerationType.PLAYWRIGHT,
  })
  generationType: GenerationType;

  @Column({
    type: 'enum',
    enum: GenerationStatus,
    default: GenerationStatus.PENDING,
  })
  status: GenerationStatus;

  @Column('text', { name: 'generated_code', nullable: true })
  generatedCode: string;

  @Column({ name: 'file_path', nullable: true })
  filePath: string;

  @Column('jsonb', { name: 'generation_config', default: {} })
  generationConfig: Record<string, any>;

  @Column({ name: 'error_message', nullable: true })
  errorMessage: string;

  @Column({ name: 'generation_time_ms', nullable: true })
  generationTimeMs: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => TestCase, (testCase) => testCase.generatedTests, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'test_case_id' })
  testCase: TestCase;

  @ManyToOne(() => User, (user) => user.generatedTests, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'generated_by' })
  generatedBy: User;

  // Methods
  isPending(): boolean {
    return this.status === GenerationStatus.PENDING;
  }

  isGenerating(): boolean {
    return this.status === GenerationStatus.GENERATING;
  }

  isCompleted(): boolean {
    return this.status === GenerationStatus.COMPLETED;
  }

  isFailed(): boolean {
    return this.status === GenerationStatus.FAILED;
  }

  hasCode(): boolean {
    return !!this.generatedCode;
  }

  hasFile(): boolean {
    return !!this.filePath;
  }

  getDuration(): number {
    return this.generationTimeMs || 0;
  }

  getDurationInSeconds(): number {
    return Math.round((this.generationTimeMs || 0) / 1000);
  }

  getConfiguration(key: string, defaultValue?: any): any {
    return this.generationConfig?.[key] ?? defaultValue;
  }

  setConfiguration(key: string, value: any): void {
    if (!this.generationConfig) {
      this.generationConfig = {};
    }
    this.generationConfig[key] = value;
  }

  markAsStarted(): void {
    this.status = GenerationStatus.GENERATING;
  }

  markAsCompleted(code: string, filePath?: string, generationTimeMs?: number): void {
    this.status = GenerationStatus.COMPLETED;
    this.generatedCode = code;
    if (filePath) {
      this.filePath = filePath;
    }
    if (generationTimeMs) {
      this.generationTimeMs = generationTimeMs;
    }
  }

  markAsFailed(errorMessage: string, generationTimeMs?: number): void {
    this.status = GenerationStatus.FAILED;
    this.errorMessage = errorMessage;
    if (generationTimeMs) {
      this.generationTimeMs = generationTimeMs;
    }
  }
}


























