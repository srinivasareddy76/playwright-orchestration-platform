































import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UserRoleType } from '../../../database/entities/role.entity';

export class AssignRoleDto {
  @ApiProperty({
    description: 'Role name to assign',
    enum: UserRoleType,
    example: UserRoleType.QA_ENGINEER,
  })
  @IsEnum(UserRoleType, { message: 'Invalid role name' })
  roleName: UserRoleType;

  @ApiProperty({
    description: 'Project ID for project-specific roles (optional for global roles)',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsOptional()
  @IsUUID('4', { message: 'Project ID must be a valid UUID' })
  projectId?: string;
}































