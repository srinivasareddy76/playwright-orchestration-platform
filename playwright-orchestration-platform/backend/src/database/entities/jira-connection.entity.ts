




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
import { JiraStory } from './jira-story.entity';

@Entity('jira_connections')
export class JiraConnection {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'project_id' })
  projectId: string;

  @Column()
  name: string;

  @Column({ name: 'base_url' })
  baseUrl: string;

  @Column()
  username: string;

  @Column({ name: 'api_token_secret' })
  apiTokenSecret: string;

  @Column({ name: 'project_key' })
  projectKey: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column('jsonb', { default: {} })
  configuration: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => Project, (project) => project.jiraConnections, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @OneToMany(() => JiraStory, (jiraStory) => jiraStory.jiraConnection)
  jiraStories: JiraStory[];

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
}




