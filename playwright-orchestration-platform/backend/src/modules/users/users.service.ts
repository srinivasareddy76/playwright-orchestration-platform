















import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../../database/entities/user.entity';
import { Role, UserRoleType } from '../../database/entities/role.entity';
import { UserRole } from '../../database/entities/user-role.entity';
import { AuditLog } from '../../database/entities/audit-log.entity';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['userRoles', 'userRoles.role', 'userRoles.project'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
      relations: ['userRoles', 'userRoles.role'],
    });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { username },
      relations: ['userRoles', 'userRoles.role'],
    });
  }

  async findAll(page = 1, limit = 10): Promise<{ users: User[]; total: number }> {
    const [users, total] = await this.userRepository.findAndCount({
      relations: ['userRoles', 'userRoles.role'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { users, total };
  }

  async updateProfile(
    userId: string,
    updateData: Partial<Pick<User, 'firstName' | 'lastName' | 'email' | 'username'>>,
  ): Promise<User> {
    const user = await this.findById(userId);

    // Check if email or username is being changed and if they're already taken
    if (updateData.email && updateData.email !== user.email) {
      const existingUser = await this.findByEmail(updateData.email);
      if (existingUser) {
        throw new BadRequestException('Email is already taken');
      }
    }

    if (updateData.username && updateData.username !== user.username) {
      const existingUser = await this.findByUsername(updateData.username);
      if (existingUser) {
        throw new BadRequestException('Username is already taken');
      }
    }

    Object.assign(user, updateData);
    return this.userRepository.save(user);
  }

  async deactivateUser(userId: string, deactivatedBy: string): Promise<void> {
    const user = await this.findById(userId);
    
    if (!user.isActive) {
      throw new BadRequestException('User is already deactivated');
    }

    user.isActive = false;
    await this.userRepository.save(user);

    // Create audit log
    await this.createAuditLog(
      deactivatedBy,
      'DEACTIVATE',
      'user',
      userId,
      { isActive: true },
      { isActive: false },
    );

    this.logger.log(`User ${user.email} deactivated by ${deactivatedBy}`);
  }

  async activateUser(userId: string, activatedBy: string): Promise<void> {
    const user = await this.findById(userId);
    
    if (user.isActive) {
      throw new BadRequestException('User is already active');
    }

    user.isActive = true;
    await this.userRepository.save(user);

    // Create audit log
    await this.createAuditLog(
      activatedBy,
      'ACTIVATE',
      'user',
      userId,
      { isActive: false },
      { isActive: true },
    );

    this.logger.log(`User ${user.email} activated by ${activatedBy}`);
  }

  async assignRole(
    userId: string,
    roleName: UserRoleType,
    projectId: string | null,
    assignedBy: string,
  ): Promise<void> {
    const user = await this.findById(userId);
    const role = await this.roleRepository.findOne({
      where: { name: roleName },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    // Check if user already has this role for this project
    const existingUserRole = await this.userRoleRepository.findOne({
      where: {
        userId,
        roleId: role.id,
        projectId,
      },
    });

    if (existingUserRole) {
      throw new BadRequestException('User already has this role for this project');
    }

    const userRole = this.userRoleRepository.create({
      userId,
      roleId: role.id,
      projectId,
      assignedBy,
    });

    await this.userRoleRepository.save(userRole);

    // Create audit log
    await this.createAuditLog(
      assignedBy,
      'ASSIGN_ROLE',
      'user_role',
      userRole.id,
      null,
      { userId, roleName, projectId },
    );

    this.logger.log(`Role ${roleName} assigned to user ${user.email} by ${assignedBy}`);
  }

  async removeRole(
    userId: string,
    roleName: UserRoleType,
    projectId: string | null,
    removedBy: string,
  ): Promise<void> {
    const user = await this.findById(userId);
    const role = await this.roleRepository.findOne({
      where: { name: roleName },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    const userRole = await this.userRoleRepository.findOne({
      where: {
        userId,
        roleId: role.id,
        projectId,
      },
    });

    if (!userRole) {
      throw new NotFoundException('User does not have this role for this project');
    }

    await this.userRoleRepository.remove(userRole);

    // Create audit log
    await this.createAuditLog(
      removedBy,
      'REMOVE_ROLE',
      'user_role',
      userRole.id,
      { userId, roleName, projectId },
      null,
    );

    this.logger.log(`Role ${roleName} removed from user ${user.email} by ${removedBy}`);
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















