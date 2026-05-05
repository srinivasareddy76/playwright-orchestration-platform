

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
import { Environment } from './environment.entity';

export enum ApplicationType {
  WEB = 'web',
  MOBILE = 'mobile',
  API = 'api',
}

@Entity('applications')
export class Application {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'project_id' })
  projectId: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ name: 'base_url', nullable: true })
  baseUrl: string;

  @Column({
    name: 'application_type',
    type: 'enum',
    enum: ApplicationType,
    default: ApplicationType.WEB,
  })
  applicationType: ApplicationType;

  @Column('jsonb', { name: 'technology_stack', default: {} })
  technologyStack: Record<string, any>;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => Project, (project) => project.applications, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @OneToMany(() => Environment, (environment) => environment.application)
  environments: Environment[];

  // Methods
  getActiveEnvironmentsCount(): number {
    return this.environments?.filter((env) => env.isActive).length || 0;
  }

  getEnvironmentByName(name: string): Environment | undefined {
    return this.environments?.find((env) => env.name === name);
  }

  getTechnologyStack(key: string, defaultValue?: any): any {
    return this.technologyStack?.[key] ?? defaultValue;
  }

  setTechnologyStack(key: string, value: any): void {
    if (!this.technologyStack) {
      this.technologyStack = {};
    }
    this.technologyStack[key] = value;
  }
}

