import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';

import { Project } from '../../database/entities/project.entity';
import { Application } from '../../database/entities/application.entity';
import { Environment } from '../../database/entities/environment.entity';
import { UserRole } from '../../database/entities/user-role.entity';
import { AuditLog } from '../../database/entities/audit-log.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Project,
      Application,
      Environment,
      UserRole,
      AuditLog,
    ]),
  ],
  controllers: [ProjectsController],
  providers: [ProjectsService],
  exports: [ProjectsService],
})
export class ProjectsModule {}
