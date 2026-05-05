










import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { User } from '../../database/entities/user.entity';
import { Role, UserRoleType } from '../../database/entities/role.entity';
import { UserRole } from '../../database/entities/user-role.entity';
import { AuditLog } from '../../database/entities/audit-log.entity';

import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

export interface JwtPayload {
  sub: string;
  email: string;
  username: string;
  roles: Array<{
    name: string;
    projectId?: string;
    permissions: string[];
  }>;
  iat?: number;
  exp?: number;
}

export interface AuthResult {
  user: User;
  token: string;
  refreshToken: string;
  expiresIn: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async validateUser(email: string, password: string): Promise<User | null> {
    try {
      const user = await this.userRepository.findOne({
        where: { email },
        relations: ['userRoles', 'userRoles.role'],
      });

      if (!user) {
        return null;
      }

      if (!user.isActive) {
        throw new UnauthorizedException('Account is deactivated');
      }

      const isPasswordValid = await user.validatePassword(password);
      if (!isPasswordValid) {
        return null;
      }

      return user;
    } catch (error) {
      this.logger.error(`Error validating user: ${error.message}`);
      return null;
    }
  }

  async login(loginDto: LoginDto, ipAddress?: string, userAgent?: string): Promise<AuthResult> {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Update last login
    await user.updateLastLogin();
    await this.userRepository.save(user);

    // Create audit log
    await this.createAuditLog(user.id, 'LOGIN', 'auth', user.id, null, null, ipAddress, userAgent);

    // Generate tokens
    const payload = await this.createJwtPayload(user);
    const token = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(
      { sub: user.id, type: 'refresh' },
      {
        secret: this.configService.get('jwt.refreshSecret'),
        expiresIn: this.configService.get('jwt.refreshExpiresIn'),
      },
    );

    this.logger.log(`User ${user.email} logged in successfully`);

    return {
      user,
      token,
      refreshToken,
      expiresIn: this.getTokenExpirationTime(),
    };
  }

  async register(registerDto: RegisterDto, ipAddress?: string, userAgent?: string): Promise<AuthResult> {
    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: [
        { email: registerDto.email },
        { username: registerDto.username },
      ],
    });

    if (existingUser) {
      throw new BadRequestException('User with this email or username already exists');
    }

    // Create new user
    const user = this.userRepository.create({
      email: registerDto.email,
      username: registerDto.username,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      passwordHash: registerDto.password, // Will be hashed by entity
    });

    const savedUser = await this.userRepository.save(user);

    // Assign default role (viewer)
    const viewerRole = await this.roleRepository.findOne({
      where: { name: UserRoleType.VIEWER },
    });

    if (viewerRole) {
      const userRole = this.userRoleRepository.create({
        userId: savedUser.id,
        roleId: viewerRole.id,
        assignedBy: savedUser.id, // Self-assigned during registration
      });
      await this.userRoleRepository.save(userRole);
    }

    // Create audit log
    await this.createAuditLog(savedUser.id, 'REGISTER', 'auth', savedUser.id, null, null, ipAddress, userAgent);

    // Load user with roles for token generation
    const userWithRoles = await this.userRepository.findOne({
      where: { id: savedUser.id },
      relations: ['userRoles', 'userRoles.role'],
    });

    // Generate tokens
    const payload = await this.createJwtPayload(userWithRoles);
    const token = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(
      { sub: userWithRoles.id, type: 'refresh' },
      {
        secret: this.configService.get('jwt.refreshSecret'),
        expiresIn: this.configService.get('jwt.refreshExpiresIn'),
      },
    );

    this.logger.log(`User ${userWithRoles.email} registered successfully`);

    return {
      user: userWithRoles,
      token,
      refreshToken,
      expiresIn: this.getTokenExpirationTime(),
    };
  }

  async refreshToken(refreshTokenDto: RefreshTokenDto): Promise<{ token: string; expiresIn: number }> {
    try {
      const payload = this.jwtService.verify(refreshTokenDto.refreshToken, {
        secret: this.configService.get('jwt.refreshSecret'),
      });

      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const user = await this.userRepository.findOne({
        where: { id: payload.sub },
        relations: ['userRoles', 'userRoles.role'],
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('User not found or inactive');
      }

      const jwtPayload = await this.createJwtPayload(user);
      const token = this.jwtService.sign(jwtPayload);

      return {
        token,
        expiresIn: this.getTokenExpirationTime(),
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const isCurrentPasswordValid = await user.validatePassword(changePasswordDto.currentPassword);
    if (!isCurrentPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    user.passwordHash = changePasswordDto.newPassword; // Will be hashed by entity
    await this.userRepository.save(user);

    // Create audit log
    await this.createAuditLog(userId, 'CHANGE_PASSWORD', 'auth', userId, null, null, ipAddress, userAgent);

    this.logger.log(`User ${user.email} changed password successfully`);
  }

  async logout(userId: string, ipAddress?: string, userAgent?: string): Promise<void> {
    // Create audit log
    await this.createAuditLog(userId, 'LOGOUT', 'auth', userId, null, null, ipAddress, userAgent);

    this.logger.log(`User ${userId} logged out successfully`);
  }

  private async createJwtPayload(user: User): Promise<JwtPayload> {
    const roles = user.userRoles.map((userRole) => ({
      name: userRole.role.name,
      projectId: userRole.projectId,
      permissions: userRole.role.permissions,
    }));

    return {
      sub: user.id,
      email: user.email,
      username: user.username,
      roles,
    };
  }

  private getTokenExpirationTime(): number {
    const expiresIn = this.configService.get('jwt.expiresIn');
    // Convert to seconds (assuming expiresIn is in format like '1h', '30m', etc.)
    if (expiresIn.endsWith('h')) {
      return parseInt(expiresIn) * 3600;
    } else if (expiresIn.endsWith('m')) {
      return parseInt(expiresIn) * 60;
    } else if (expiresIn.endsWith('s')) {
      return parseInt(expiresIn);
    }
    return 3600; // Default 1 hour
  }

  private async createAuditLog(
    userId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    oldValues: any,
    newValues: any,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    try {
      const auditLog = this.auditLogRepository.create({
        userId,
        action,
        resourceType,
        resourceId,
        oldValues,
        newValues,
        ipAddress,
        userAgent,
      });
      await this.auditLogRepository.save(auditLog);
    } catch (error) {
      this.logger.error(`Failed to create audit log: ${error.message}`);
    }
  }
}










