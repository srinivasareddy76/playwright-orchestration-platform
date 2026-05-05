
































import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Project } from './project.entity';
import { User } from './user.entity';

export enum SecretType {
  DATABASE_CREDENTIALS = 'database_credentials',
  API_KEYS = 'api_keys',
  USER_CREDENTIALS = 'user_credentials',
  CERTIFICATES = 'certificates',
  CONFIGURATION = 'configuration',
}

@Entity('secret_references')
export class SecretReference {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'project_id' })
  projectId: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({
    name: 'secret_type',
    type: 'enum',
    enum: SecretType,
  })
  secretType: SecretType;

  @Column({ name: 'aws_secret_arn' })
  awsSecretArn: string;

  @Column({ name: 'aws_secret_key' })
  awsSecretKey: string;

  @Column('text', { array: true, default: [] })
  tags: string[];

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'created_by' })
  createdById: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => Project, (project) => project.secretReferences, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @ManyToOne(() => User, (user) => user.createdSecrets, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  // Methods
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

  isDatabaseCredentials(): boolean {
    return this.secretType === SecretType.DATABASE_CREDENTIALS;
  }

  isApiKeys(): boolean {
    return this.secretType === SecretType.API_KEYS;
  }

  isUserCredentials(): boolean {
    return this.secretType === SecretType.USER_CREDENTIALS;
  }

  isCertificates(): boolean {
    return this.secretType === SecretType.CERTIFICATES;
  }

  isConfiguration(): boolean {
    return this.secretType === SecretType.CONFIGURATION;
  }

  getAwsSecretIdentifier(): string {
    return this.awsSecretArn || this.awsSecretKey;
  }
}
































