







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
import { JiraConnection } from './jira-connection.entity';
import { TestCase } from './test-case.entity';

export enum JiraIssueType {
  STORY = 'Story',
  BUG = 'Bug',
  TASK = 'Task',
  EPIC = 'Epic',
  SUBTASK = 'Sub-task',
}

export enum JiraStatus {
  TODO = 'To Do',
  IN_PROGRESS = 'In Progress',
  DONE = 'Done',
  BLOCKED = 'Blocked',
  REVIEW = 'In Review',
}

@Entity('jira_stories')
export class JiraStory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'jira_connection_id' })
  jiraConnectionId: string;

  @Column({ name: 'jira_key', unique: true })
  jiraKey: string;

  @Column()
  summary: string;

  @Column({ nullable: true })
  description: string;

  @Column({
    name: 'issue_type',
    type: 'enum',
    enum: JiraIssueType,
  })
  issueType: JiraIssueType;

  @Column({
    type: 'enum',
    enum: JiraStatus,
  })
  status: JiraStatus;

  @Column({ nullable: true })
  assignee: string;

  @Column({ nullable: true })
  reporter: string;

  @Column('text', { array: true, default: [] })
  labels: string[];

  @Column('jsonb', { name: 'acceptance_criteria', default: [] })
  acceptanceCriteria: string[];

  @Column({ name: 'story_points', nullable: true })
  storyPoints: number;

  @Column({ name: 'jira_created_at' })
  jiraCreatedAt: Date;

  @Column({ name: 'jira_updated_at' })
  jiraUpdatedAt: Date;

  @CreateDateColumn({ name: 'synced_at' })
  syncedAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => JiraConnection, (jiraConnection) => jiraConnection.jiraStories, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'jira_connection_id' })
  jiraConnection: JiraConnection;

  @OneToMany(() => TestCase, (testCase) => testCase.jiraStory)
  testCases: TestCase[];

  // Methods
  getTestCasesCount(): number {
    return this.testCases?.length || 0;
  }

  getAutomatedTestCasesCount(): number {
    return this.testCases?.filter((tc) => tc.isAutomated).length || 0;
  }

  hasLabel(label: string): boolean {
    return this.labels?.includes(label) || false;
  }

  addLabel(label: string): void {
    if (!this.labels) {
      this.labels = [];
    }
    if (!this.labels.includes(label)) {
      this.labels.push(label);
    }
  }

  removeLabel(label: string): void {
    if (this.labels) {
      this.labels = this.labels.filter((l) => l !== label);
    }
  }

  isCompleted(): boolean {
    return this.status === JiraStatus.DONE;
  }

  isInProgress(): boolean {
    return this.status === JiraStatus.IN_PROGRESS;
  }

  isBlocked(): boolean {
    return this.status === JiraStatus.BLOCKED;
  }

  getJiraUrl(): string {
    return `${this.jiraConnection?.baseUrl}/browse/${this.jiraKey}`;
  }
}







