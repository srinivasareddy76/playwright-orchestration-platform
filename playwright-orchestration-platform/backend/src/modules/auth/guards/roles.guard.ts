












































import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../../../common/decorators/roles.decorator';
import { PERMISSIONS_KEY } from '../../../common/decorators/permissions.decorator';
import { User } from '../../../database/entities/user.entity';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles && !requiredPermissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user: User = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Check roles
    if (requiredRoles) {
      const hasRole = this.checkRoles(user, requiredRoles, request.params?.projectId);
      if (!hasRole) {
        throw new ForbiddenException('Insufficient role permissions');
      }
    }

    // Check permissions
    if (requiredPermissions) {
      const hasPermission = this.checkPermissions(user, requiredPermissions, request.params?.projectId);
      if (!hasPermission) {
        throw new ForbiddenException('Insufficient permissions');
      }
    }

    return true;
  }

  private checkRoles(user: User, requiredRoles: string[], projectId?: string): boolean {
    const userRoles = user.userRoles || [];

    // Check if user has admin role (global access)
    const hasAdminRole = userRoles.some(
      (userRole) => userRole.role.name === 'admin' && !userRole.projectId,
    );

    if (hasAdminRole) {
      return true;
    }

    // Check project-specific roles if projectId is provided
    if (projectId) {
      const hasProjectRole = userRoles.some(
        (userRole) =>
          userRole.projectId === projectId &&
          requiredRoles.includes(userRole.role.name),
      );

      if (hasProjectRole) {
        return true;
      }
    }

    // Check global roles
    const hasGlobalRole = userRoles.some(
      (userRole) =>
        !userRole.projectId && requiredRoles.includes(userRole.role.name),
    );

    return hasGlobalRole;
  }

  private checkPermissions(user: User, requiredPermissions: string[], projectId?: string): boolean {
    const userRoles = user.userRoles || [];

    // Check if user has admin role (all permissions)
    const hasAdminRole = userRoles.some(
      (userRole) => userRole.role.name === 'admin' && !userRole.projectId,
    );

    if (hasAdminRole) {
      return true;
    }

    // Collect all permissions from user's roles
    const userPermissions = new Set<string>();

    userRoles.forEach((userRole) => {
      // Include permissions from project-specific roles if projectId matches
      if (projectId && userRole.projectId === projectId) {
        userRole.role.permissions.forEach((permission) => userPermissions.add(permission));
      }
      // Include permissions from global roles
      else if (!userRole.projectId) {
        userRole.role.permissions.forEach((permission) => userPermissions.add(permission));
      }
    });

    // Check if user has wildcard permission
    if (userPermissions.has('*')) {
      return true;
    }

    // Check if user has all required permissions
    return requiredPermissions.every((permission) => {
      // Check exact permission
      if (userPermissions.has(permission)) {
        return true;
      }

      // Check wildcard permissions (e.g., "projects:*" covers "projects:read")
      const [resource, action] = permission.split(':');
      const wildcardPermission = `${resource}:*`;
      
      return userPermissions.has(wildcardPermission);
    });
  }
}












































