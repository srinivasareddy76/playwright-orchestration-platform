


import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  ParseUUIDPipe,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

import { ProjectsService } from './projects.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';

import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';

@ApiTags('Projects')
@Controller('projects')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @RequirePermissions('projects:write')
  @ApiOperation({ summary: 'Create a new project' })
  @ApiResponse({ status: 201, description: 'Project created successfully' })
  @ApiResponse({ status: 400, description: 'Project with this name already exists' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 422, description: 'Validation error' })
  async create(@Body() createProjectDto: CreateProjectDto, @Request() req: any) {
    const createdById = req.user.id;
    return this.projectsService.create(createProjectDto, createdById);
  }

  @Get()
  @RequirePermissions('projects:read')
  @ApiOperation({ summary: 'Get all projects accessible to the user' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'Projects retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async findAll(
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 10,
    @Request() req: any,
  ) {
    const userId = req.user.id;
    return this.projectsService.findAll(userId, page, limit);
  }

  @Get(':id')
  @RequirePermissions('projects:read')
  @ApiOperation({ summary: 'Get project by ID' })
  @ApiResponse({ status: 200, description: 'Project retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  @ApiResponse({ status: 403, description: 'Access denied to this project' })
  async findById(@Param('id', ParseUUIDPipe) id: string, @Request() req: any) {
    const userId = req.user.id;
    return this.projectsService.findById(id, userId);
  }

  @Put(':id')
  @RequirePermissions('projects:write')
  @ApiOperation({ summary: 'Update project' })
  @ApiResponse({ status: 200, description: 'Project updated successfully' })
  @ApiResponse({ status: 400, description: 'Project with this name already exists' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  @ApiResponse({ status: 403, description: 'Access denied to this project' })
  @ApiResponse({ status: 422, description: 'Validation error' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateProjectDto: UpdateProjectDto,
    @Request() req: any,
  ) {
    const updatedById = req.user.id;
    return this.projectsService.update(id, updateProjectDto, updatedById);
  }

  @Delete(':id')
  @RequirePermissions('projects:write')
  @ApiOperation({ summary: 'Delete project' })
  @ApiResponse({ status: 200, description: 'Project deleted successfully' })
  @ApiResponse({ status: 400, description: 'Cannot delete project with existing test suites' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  @ApiResponse({ status: 403, description: 'Access denied to this project' })
  async delete(@Param('id', ParseUUIDPipe) id: string, @Request() req: any) {
    const deletedById = req.user.id;
    await this.projectsService.delete(id, deletedById);
    return { message: 'Project deleted successfully' };
  }

  @Get(':id/stats')
  @RequirePermissions('projects:read')
  @ApiOperation({ summary: 'Get project statistics' })
  @ApiResponse({ status: 200, description: 'Project statistics retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  @ApiResponse({ status: 403, description: 'Access denied to this project' })
  async getStats(@Param('id', ParseUUIDPipe) id: string, @Request() req: any) {
    const userId = req.user.id;
    return this.projectsService.getProjectStats(id, userId);
  }
}


