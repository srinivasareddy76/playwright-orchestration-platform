
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Project } from '../../database/entities/project.entity';
import { Application } from '../../database/entities/application.entity';
import { Environment } from '../../database/entities/environment.entity';
import { UserRole } from '../../database/entities/user-role.entity';
import { AuditLog } from '../../database/entities/audit-log.entity';

import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);

  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(Application)
    private readonly applicationRepository: Repository<Application>,
    @InjectRepository(Environment)
    private readonly environmentRepository: Repository<Environment>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  async create(createProjectDto: CreateProjectDto, createdById: string): Promise<Project> {
    // Check if project with same name already exists
    const existingProject = await this.projectRepository.findOne({
      where: { name: createProjectDto.name },
    });

    if (existingProject) {
      throw new BadRequestException('Project with this name already exists');
    }

    const project = this.projectRepository.create({
      ...createProjectDto,
      ownerId: createdById,
    });

    const savedProject = await this.projectRepository.save(project);

    // Create audit log
    await this.createAuditLog(
      createdById,
      'CREATE',
      'project',
      savedProject.id,
      null,
      savedProject,
    );

    this.logger.log(`Project ${savedProject.name} created by user ${createdById}`);
    return savedProject;
  }

  async findAll(userId: string, page = 1, limit = 10): Promise<{ projects: Project[]; total: number }> {
    // Get projects where user has access
    const userRoles = await this.userRoleRepository.find({
      where: { userId },
      relations: ['project'],
    });

    const projectIds = userRoles.map(ur => ur.projectId).filter(Boolean);

    if (projectIds.length === 0) {
      return { projects: [], total: 0 };
    }

    const [projects, total] = await this.projectRepository.findAndCount({
      where: { id: { $in: projectIds } as any },
      relations: ['applications', 'applications.environments', 'owner'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { projects, total };
  }

  async findById(id: string, userId: string): Promise<Project> {
    // Check if user has access to this project
    await this.checkUserAccess(userId, id);

    const project = await this.projectRepository.findOne({
      where: { id },
      relations: [
        'applications',
        'applications.environments',
        'testSuites',
        'owner',
        'userRoles',
        'userRoles.user',
        'userRoles.role',
      ],
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return project;
  }

  async update(id: string, updateProjectDto: UpdateProjectDto, updatedById: string): Promise<Project> {
    // Check if user has access to this project
    await this.checkUserAccess(updatedById, id);

    const project = await this.projectRepository.findOne({ where: { id } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Check if name is being changed and if new name already exists
    if (updateProjectDto.name && updateProjectDto.name !== project.name) {
      const existingProject = await this.projectRepository.findOne({
        where: { name: updateProjectDto.name },
      });
      if (existingProject) {
        throw new BadRequestException('Project with this name already exists');
      }
    }

    const oldValues = { ...project };
    Object.assign(project, updateProjectDto);
    const updatedProject = await this.projectRepository.save(project);

    // Create audit log
    await this.createAuditLog(
      updatedById,
      'UPDATE',
      'project',
      id,
      oldValues,
      updatedProject,
    );

    this.logger.log(`Project ${updatedProject.name} updated by user ${updatedById}`);
    return updatedProject;
  }

  async delete(id: string, deletedById: string): Promise<void> {
    // Check if user has access to this project
    await this.checkUserAccess(deletedById, id);

    const project = await this.projectRepository.findOne({ where: { id } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Check if project has any test suites or executions
    const hasTestSuites = await this.projectRepository
      .createQueryBuilder('project')
      .leftJoin('project.testSuites', 'testSuite')
      .where('project.id = :id', { id })
      .andWhere('testSuite.id IS NOT NULL')
      .getCount();

    if (hasTestSuites > 0) {
      throw new BadRequestException('Cannot delete project with existing test suites');
    }

    await this.projectRepository.remove(project);

    // Create audit log
    await this.createAuditLog(
      deletedById,
      'DELETE',
      'project',
      id,
      project,
      null,
    );

    this.logger.log(`Project ${project.name} deleted by user ${deletedById}`);
  }

  async getProjectStats(id: string, userId: string): Promise<{
    totalApplications: number;
    totalEnvironments: number;
    totalTestSuites: number;
    totalTestCases: number;
    totalExecutions: number;
    recentExecutions: any[];
  }> {
    // Check if user has access to this project
    await this.checkUserAccess(userId, id);

    const project = await this.projectRepository.findOne({
      where: { id },
      relations: [
        'applications',
        'applications.environments',
        'testSuites',
        'testSuites.testCases',
        'testSuites.testExecutions',
      ],
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const totalApplications = project.applications?.length || 0;
    const totalEnvironments = project.applications?.reduce(
      (sum, app) => sum + (app.environments?.length || 0),
      0,
    ) || 0;
    const totalTestSuites = project.testSuites?.length || 0;
    const totalTestCases = project.testSuites?.reduce(
      (sum, suite) => sum + (suite.testCases?.length || 0),
      0,
    ) || 0;
    const totalExecutions = project.testSuites?.reduce(
      (sum, suite) => sum + (suite.testExecutions?.length || 0),
      0,
    ) || 0;

    // Get recent executions (last 10)
    const recentExecutions = project.testSuites
      ?.flatMap(suite => suite.testExecutions || [])
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10) || [];

    return {
      totalApplications,
      totalEnvironments,
      totalTestSuites,
      totalTestCases,
      totalExecutions,
      recentExecutions,
    };
  }

  private async checkUserAccess(userId: string, projectId: string): Promise<void> {
    const userRole = await this.userRoleRepository.findOne({
      where: { userId, projectId },
    });

    if (!userRole) {
      throw new ForbiddenException('Access denied to this project');
    }
  }

  private async createAuditLog(
    userId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    oldValues: any,
    newValues: any,
  ): Promise<void> {
    try {
      const auditLog = this.auditLogRepository.create({
        userId,
        action,
        resourceType,
        resourceId,
        oldValues,
        newValues,
      });
      await this.auditLogRepository.save(auditLog);
    } catch (error) {
      this.logger.error(`Failed to create audit log: ${error.message}`);
    }
  }
}

