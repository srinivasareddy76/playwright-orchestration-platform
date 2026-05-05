
import { IsString, IsOptional, MinLength, MaxLength, IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateProjectDto {
  @ApiProperty({
    description: 'Project name',
    example: 'E-commerce Platform',
    minLength: 1,
    maxLength: 255,
  })
  @IsString({ message: 'Project name must be a string' })
  @MinLength(1, { message: 'Project name cannot be empty' })
  @MaxLength(255, { message: 'Project name must not exceed 255 characters' })
  name: string;

  @ApiProperty({
    description: 'Project description',
    example: 'Automated testing for the main e-commerce platform',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  description?: string;

  @ApiProperty({
    description: 'Project tags for categorization',
    example: ['web', 'e-commerce', 'critical'],
    required: false,
  })
  @IsOptional()
  @IsArray({ message: 'Tags must be an array' })
  @IsString({ each: true, message: 'Each tag must be a string' })
  tags?: string[];
}

